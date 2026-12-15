import { getAddress, isAddress, parseAbi, zeroAddress, type Address, type Hex } from 'viem'
import { getEvmPublicClient } from './chains'

const EIP1967_IMPL_SLOT =
  '0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc' as const
const EIP1967_ADMIN_SLOT =
  '0xb53127684a568b3173ae13b9f8a6016e243e63b6e8ee1178d6a717850b5d6103' as const
const EIP1967_BEACON_SLOT =
  '0xa3f0ad74e5423aebfd80d3ef4346578335a9a72aeaee59ff6cb3582b35133d50' as const

const INSPECTOR_ABI = parseAbi([
  'function owner() view returns (address)',
  'function admin() view returns (address)',
  'function getOwners() view returns (address[])',
  'function getThreshold() view returns (uint256)',
  'function supportsInterface(bytes4 interfaceId) view returns (bool)',
])

const ACCESS_CONTROL_INTERFACE_ID = '0x7965db0b' as Hex

export type InspectorNodeKind = 'target' | 'eoa-exposed' | 'eoa-safe' | 'safe' | 'contract'

export interface InspectorNode {
  id: string
  address: string
  label: string
  role: string
  kind: InspectorNodeKind
  column: number
  exposed: boolean
  nonce?: number
  threshold?: string
}

export interface InspectorEdge {
  id: string
  from: string
  to: string
  label: string
}

export interface ContractInspectionResult {
  address: string
  chainId: number
  nodes: InspectorNode[]
  edges: InspectorEdge[]
  exposedKeys: number
  totalKeys: number
  implementation: string | null
  adminSlot: string | null
  beacon: string | null
  accessControl: boolean
}

function parseSlotAddress(slotHex: Hex | undefined): string | null {
  if (!slotHex || slotHex.length < 42) {
    return null
  }
  const candidate = `0x${slotHex.slice(-40)}`
  if (!isAddress(candidate)) {
    return null
  }
  const checksummed = getAddress(candidate)
  return checksummed === zeroAddress ? null : checksummed
}

async function safeRead<T>(fn: () => Promise<T>): Promise<T | null> {
  try {
    return await fn()
  } catch {
    return null
  }
}

export async function inspectContract(
  rawAddress: string,
  chainId: number,
): Promise<ContractInspectionResult> {
  if (!isAddress(rawAddress)) {
    throw new Error('Enter a valid EVM contract address.')
  }
  const targetAddress = getAddress(rawAddress) as Address
  const maybeClient = getEvmPublicClient(chainId)
  if (!maybeClient) {
    throw new Error('RPC endpoint is not configured for this network.')
  }
  const client = maybeClient

  const targetCode = await client.getCode({ address: targetAddress })
  if (!targetCode || targetCode === '0x') {
    throw new Error('This is a wallet, not a contract. Use the Scanner.')
  }

  const nodes = new Map<string, InspectorNode>()
  const edges: InspectorEdge[] = []
  const edgeKeys = new Set<string>()
  const visitedContracts = new Set<string>()

  const addEdge = (from: string, to: string, label: string) => {
    const key = `${from}->${to}:${label}`
    if (edgeKeys.has(key)) {
      return
    }
    edgeKeys.add(key)
    edges.push({ id: key, from, to, label })
  }

  const [implRaw, adminRaw, beaconRaw, accessControlRaw] = await Promise.all([
    safeRead(() => client.getStorageAt({ address: targetAddress, slot: EIP1967_IMPL_SLOT })),
    safeRead(() => client.getStorageAt({ address: targetAddress, slot: EIP1967_ADMIN_SLOT })),
    safeRead(() => client.getStorageAt({ address: targetAddress, slot: EIP1967_BEACON_SLOT })),
    safeRead(() =>
      client.readContract({
        address: targetAddress,
        abi: INSPECTOR_ABI,
        functionName: 'supportsInterface',
        args: [ACCESS_CONTROL_INTERFACE_ID],
      }),
    ),
  ])

  const implementation = parseSlotAddress(implRaw ?? undefined)
  const adminSlot = parseSlotAddress(adminRaw ?? undefined)
  const beacon = parseSlotAddress(beaconRaw ?? undefined)
  const accessControl = accessControlRaw === true

  nodes.set(targetAddress, {
    id: targetAddress,
    address: targetAddress,
    label: implementation ? 'Proxy Contract' : 'Target Contract',
    role: implementation ? 'EIP-1967 Proxy' : accessControl ? 'AccessControl' : 'Contract',
    kind: 'target',
    column: 0,
    exposed: false,
  })

  async function classifyController(
    addrStr: string,
    parentId: string,
    edgeLabel: string,
    depth: number,
  ): Promise<void> {
    const addr = getAddress(addrStr) as Address
    if (addr === zeroAddress) {
      return
    }

    const [code, nonce] = await Promise.all([
      safeRead(() => client.getCode({ address: addr })),
      safeRead(() => client.getTransactionCount({ address: addr })),
    ])

    const isContract = Boolean(code && code !== '0x')
    if (!isContract) {
      const exposed = (nonce ?? 0) > 0
      nodes.set(addr, {
        id: addr,
        address: addr,
        label: exposed ? 'Exposed EOA' : 'Unexposed EOA',
        role: edgeLabel,
        kind: exposed ? 'eoa-exposed' : 'eoa-safe',
        column: Math.min(depth, 3),
        exposed,
        nonce: nonce ?? 0,
      })
      addEdge(parentId, addr, edgeLabel)
      return
    }

    if (visitedContracts.has(addr) || depth > 2) {
      if (!nodes.has(addr)) {
        nodes.set(addr, {
          id: addr,
          address: addr,
          label: 'Contract',
          role: edgeLabel,
          kind: 'contract',
          column: Math.min(depth, 3),
          exposed: false,
        })
      }
      addEdge(parentId, addr, edgeLabel)
      return
    }
    visitedContracts.add(addr)

    const [safeOwners, safeThreshold, ownerAddr, adminAddr] = await Promise.all([
      safeRead(() =>
        client.readContract({ address: addr, abi: INSPECTOR_ABI, functionName: 'getOwners' }),
      ),
      safeRead(() =>
        client.readContract({ address: addr, abi: INSPECTOR_ABI, functionName: 'getThreshold' }),
      ),
      safeRead(() =>
        client.readContract({ address: addr, abi: INSPECTOR_ABI, functionName: 'owner' }),
      ),
      safeRead(() =>
        client.readContract({ address: addr, abi: INSPECTOR_ABI, functionName: 'admin' }),
      ),
    ])

    const isSafe = Array.isArray(safeOwners) && safeOwners.length > 0
    nodes.set(addr, {
      id: addr,
      address: addr,
      label: isSafe ? 'Safe Multisig' : 'Controller Contract',
      role: edgeLabel,
      kind: isSafe ? 'safe' : 'contract',
      column: Math.min(depth, 3),
      exposed: false,
      threshold:
        isSafe && safeThreshold !== null
          ? `${safeThreshold.toString()} / ${safeOwners.length}`
          : undefined,
    })
    addEdge(parentId, addr, edgeLabel)

    if (depth >= 2) {
      if (isSafe) {
        await Promise.all(
          safeOwners.map((signer) => classifyController(signer, addr, 'Safe owner', 3)),
        )
      }
      return
    }

    const nextCalls: Array<Promise<void>> = []
    if (isSafe) {
      for (const signer of safeOwners) {
        nextCalls.push(classifyController(signer, addr, 'Safe owner', depth + 1))
      }
    }
    if (ownerAddr) {
      nextCalls.push(classifyController(ownerAddr, addr, 'owner()', depth + 1))
    }
    if (adminAddr && adminAddr !== ownerAddr) {
      nextCalls.push(classifyController(adminAddr, addr, 'admin()', depth + 1))
    }
    await Promise.all(nextCalls)
  }

  const [directOwners, directThreshold, directOwner, directAdmin] = await Promise.all([
    safeRead(() =>
      client.readContract({
        address: targetAddress,
        abi: INSPECTOR_ABI,
        functionName: 'getOwners',
      }),
    ),
    safeRead(() =>
      client.readContract({
        address: targetAddress,
        abi: INSPECTOR_ABI,
        functionName: 'getThreshold',
      }),
    ),
    safeRead(() =>
      client.readContract({ address: targetAddress, abi: INSPECTOR_ABI, functionName: 'owner' }),
    ),
    safeRead(() =>
      client.readContract({ address: targetAddress, abi: INSPECTOR_ABI, functionName: 'admin' }),
    ),
  ])

  visitedContracts.add(targetAddress)
  const topTasks: Array<Promise<void>> = []

  if (Array.isArray(directOwners) && directOwners.length > 0) {
    const existing = nodes.get(targetAddress)
    if (existing) {
      existing.label = 'Safe Multisig'
      existing.kind = 'safe'
      existing.threshold =
        directThreshold !== null
          ? `${directThreshold.toString()} / ${directOwners.length}`
          : undefined
    }
    for (const signer of directOwners) {
      topTasks.push(classifyController(signer, targetAddress, 'Safe owner', 1))
    }
  }

  if (adminSlot) {
    topTasks.push(classifyController(adminSlot, targetAddress, 'EIP-1967 admin', 1))
  }
  if (beacon) {
    topTasks.push(classifyController(beacon, targetAddress, 'EIP-1967 beacon', 1))
  }
  if (directOwner) {
    topTasks.push(classifyController(directOwner, targetAddress, 'owner()', 1))
  }
  if (directAdmin && directAdmin !== directOwner && directAdmin !== adminSlot) {
    topTasks.push(classifyController(directAdmin, targetAddress, 'admin()', 1))
  }

  await Promise.all(topTasks)

  const nodeList = Array.from(nodes.values())
  const eoaNodes = nodeList.filter((n) => n.kind === 'eoa-exposed' || n.kind === 'eoa-safe')
  const exposedKeys = eoaNodes.filter((n) => n.exposed).length

  return {
    address: targetAddress,
    chainId,
    nodes: nodeList,
    edges,
    exposedKeys,
    totalKeys: eoaNodes.length,
    implementation,
    adminSlot,
    beacon,
    accessControl,
  }
}
