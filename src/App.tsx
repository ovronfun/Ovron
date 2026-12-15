import { lazy, Suspense, type ReactNode } from 'react'
import { BrowserRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { ErrorBoundary } from './components/ErrorBoundary'
import { ToastViewport } from './components/Toast'
import { useDesignUnit } from './lib/useDesignUnit'
import { Landing } from './routes/Landing'
import { useLandingModalStore } from './sections/modalStore'
import { WalletProviders } from './wallet/WalletProviders'

const AppShell = lazy(() => import('./routes/AppShell').then((m) => ({ default: m.AppShell })))
const AppOverview = lazy(() =>
  import('./routes/AppOverview').then((m) => ({ default: m.AppOverview })),
)
const Scan = lazy(() => import('./routes/Scan').then((m) => ({ default: m.Scan })))
const Vault = lazy(() => import('./routes/Vault').then((m) => ({ default: m.Vault })))
const Anchor = lazy(() => import('./routes/Anchor').then((m) => ({ default: m.Anchor })))
const Inspect = lazy(() => import('./routes/Inspect').then((m) => ({ default: m.Inspect })))
const Privacy = lazy(() => import('./routes/Privacy').then((m) => ({ default: m.Privacy })))
const Terms = lazy(() => import('./routes/Terms').then((m) => ({ default: m.Terms })))
const Disclosures = lazy(() =>
  import('./routes/Disclosures').then((m) => ({ default: m.Disclosures })),
)
const NotFound = lazy(() => import('./routes/NotFound').then((m) => ({ default: m.NotFound })))
const SecurityModal = lazy(() =>
  import('./sections/SecurityModal').then((m) => ({ default: m.SecurityModal })),
)

const DevStyleGuide = import.meta.env.DEV
  ? lazy(() => import('./routes/StyleGuide').then((mod) => ({ default: mod.StyleGuide })))
  : null

function LazyInfoModals() {
  const securityOpen = useLandingModalStore((s) => s.securityOpen)
  if (!securityOpen) {
    return null
  }
  return (
    <Suspense fallback={null}>
      <SecurityModal />
    </Suspense>
  )
}

function RouteBoundary({ children }: { children: ReactNode }) {
  const location = useLocation()
  const navigate = useNavigate()
  return (
    <ErrorBoundary resetKey={location.pathname} onGoHome={() => void navigate('/')}>
      {children}
    </ErrorBoundary>
  )
}

function withRouteBoundary(element: ReactNode): ReactNode {
  return <RouteBoundary>{element}</RouteBoundary>
}

export function App() {
  useDesignUnit()

  return (
    <BrowserRouter>
      <WalletProviders>
        <RouteBoundary>
          <Suspense fallback={null}>
            <Routes>
              <Route path="/" element={withRouteBoundary(<Landing />)} />
              <Route path="/app" element={withRouteBoundary(<AppShell />)}>
                <Route index element={withRouteBoundary(<AppOverview />)} />
                <Route path="scan" element={withRouteBoundary(<Scan />)} />
                <Route path="vault" element={withRouteBoundary(<Vault />)} />
                <Route path="anchor" element={withRouteBoundary(<Anchor />)} />
                <Route path="inspect" element={withRouteBoundary(<Inspect />)} />
              </Route>
              <Route path="/privacy" element={withRouteBoundary(<Privacy />)} />
              <Route path="/terms" element={withRouteBoundary(<Terms />)} />
              <Route path="/disclosures" element={withRouteBoundary(<Disclosures />)} />
              {DevStyleGuide ? (
                <Route path="/_styles" element={withRouteBoundary(<DevStyleGuide />)} />
              ) : null}
              <Route path="*" element={withRouteBoundary(<NotFound />)} />
            </Routes>
          </Suspense>
        </RouteBoundary>
        <LazyInfoModals />
        <ToastViewport />
      </WalletProviders>
    </BrowserRouter>
  )
}
