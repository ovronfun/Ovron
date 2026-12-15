export type Ecosystem = 'evm' | 'solana' | 'cosmos'

export type ConnectionStatus = 'idle' | 'connecting' | 'connected' | 'error'

export interface EcosystemWalletState {
  status: ConnectionStatus
  address?: string
  chainId?: number
  walletName?: string
  walletIcon?: string
  error?: string
}

export const STORAGE_KEYS = {
  evm: 'ovron.evm',
  solana: 'ovron.sol',
  cosmos: 'ovron.cosmos',
} as const
