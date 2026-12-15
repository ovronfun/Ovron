import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { env } from './config/env'
import { registerGlobalErrorHandlers } from './lib/globalErrors'
import { log } from './lib/log'
import './styles/global.css'

registerGlobalErrorHandlers()
log.debug('Environment loaded', { siteUrl: env.siteUrl })

const rootElement = document.getElementById('root')
if (!rootElement) {
  throw new Error('Root element #root not found')
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
