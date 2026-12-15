import { describe, expect, it } from 'vitest'
import { parseEnv } from './env'

describe('parseEnv', () => {
  it('returns null for missing optional values without throwing', () => {
    const parsed = parseEnv({})

    expect(parsed.siteUrl).toBeNull()
    expect(parsed.rhRpc).toBeNull()
    expect(parsed.solanaRpc).toBeNull()
    expect(parsed.feeEvmWei).toBeNull()
    expect(parsed.feeCosmos).toBeNull()
  })

  it('parses valid URLs and bigint fees', () => {
    const parsed = parseEnv({
      VITE_SITE_URL: 'https://ovron.app',
      VITE_ETH_RPC: 'https://ethereum-rpc.publicnode.com',
      VITE_FEE_EVM_WEI: '400000000000000',
      VITE_FEE_SOL_LAMPORTS: '5000000',
      VITE_FEE_COSMOS_UATOM: '100000',
    })

    expect(parsed.siteUrl).toBe('https://ovron.app')
    expect(parsed.ethRpc).toBe('https://ethereum-rpc.publicnode.com')
    expect(parsed.feeEvmWei).toBe(400000000000000n)
    expect(parsed.feeSolLamports).toBe(5000000n)
    expect(parsed.feeCosmosUatom).toBe(100000n)
  })

  it('ignores malformed URLs and non-integer fee strings safely', () => {
    const parsed = parseEnv({
      VITE_ETH_RPC: 'not-a-url',
      VITE_BASE_RPC: 'javascript:alert(1)',
      VITE_FEE_EVM_WEI: '12.5',
      VITE_FEE_SOL_LAMPORTS: '-10',
    })

    expect(parsed.ethRpc).toBeNull()
    expect(parsed.baseRpc).toBeNull()
    expect(parsed.feeEvmWei).toBeNull()
    expect(parsed.feeSolLamports).toBeNull()
  })
})
