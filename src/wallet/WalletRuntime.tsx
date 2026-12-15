import { useEffect, type ReactNode } from 'react'
import { ConnectModal } from './ConnectModal'
import { disconnectKeplr, silentReconnectKeplr } from './cosmos/keplr'
import { disconnectEvm, silentReconnectEvm } from './evm/evmClient'
import { SolanaProviders } from './solana/SolanaProviders'
import { registerDisconnectHandler } from './store'

export interface WalletRuntimeProps {
  children: ReactNode
}

function WalletLifecycle() {
  useEffect(() => {
    const unregEvm = registerDisconnectHandler('evm', disconnectEvm)
    const unregCosmos = registerDisconnectHandler('cosmos', disconnectKeplr)

    void silentReconnectEvm()
    void silentReconnectKeplr()

    return () => {
      unregEvm()
      unregCosmos()
    }
  }, [])

  return <ConnectModal />
}

export function WalletRuntime({ children }: WalletRuntimeProps) {
  return (
    <SolanaProviders>
      {children}
      <WalletLifecycle />
    </SolanaProviders>
  )
}
