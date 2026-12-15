import { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router'
import { Stepper } from '@sabamkc/ui'
import { AboutStep } from './pages/AboutStep'
import { DocumentsStep } from './pages/DocumentsStep'
import { PreferencesStep } from './pages/PreferencesStep'
import { ReviewStep } from './pages/ReviewStep'
import { SuccessPage } from './pages/SuccessPage'
import { OnboardingProvider } from './state/OnboardingProvider'
import {
  DEFAULT_PATH,
  ROUTE_PATHS,
  STEP_ORDER,
  routerBasename,
  type RouteName,
} from './routing/routes'

/** The labels for the four steps, in the order of STEP_ORDER. */
const STEP_LABELS = ['About you', 'Preferences', 'Documents', 'Review']

const PAGE_TITLES: Record<RouteName, string> = {
  about: 'About you',
  preferences: 'Preferences',
  documents: 'Documents',
  review: 'Review your details',
  success: 'Submitted',
}

/** Which route a path belongs to. Anything unknown is the About step, where the app redirects. */
function routeNameFor(pathname: string): RouteName {
  if (pathname === ROUTE_PATHS.preferences) return 'preferences'
  if (pathname === ROUTE_PATHS.documents) return 'documents'
  if (pathname === ROUTE_PATHS.review) return 'review'
  if (pathname === ROUTE_PATHS.success) return 'success'
  return 'about'
}

/** The header, the Stepper and the pages. It reads the location, so it sits inside the router. */
function AppShell() {
  const { pathname } = useLocation()
  const onSuccess = pathname === ROUTE_PATHS.success
  const current = Math.max(
    0,
    STEP_ORDER.findIndex((name) => ROUTE_PATHS[name] === pathname),
  )

  useEffect(() => {
    document.title = `${PAGE_TITLES[routeNameFor(pathname)]} - Customer onboarding`
  }, [pathname])

  return (
    <>
      <header>
        <p>Customer onboarding</p>
      </header>
      <main>
        {!onSuccess && <Stepper steps={STEP_LABELS} current={current} />}
        <Routes>
          <Route path={ROUTE_PATHS.about} element={<AboutStep />} />
          <Route path={ROUTE_PATHS.preferences} element={<PreferencesStep />} />
          <Route path={ROUTE_PATHS.documents} element={<DocumentsStep />} />
          <Route path={ROUTE_PATHS.review} element={<ReviewStep />} />
          <Route path={ROUTE_PATHS.success} element={<SuccessPage />} />
          <Route path="*" element={<Navigate to={DEFAULT_PATH} replace />} />
        </Routes>
      </main>
    </>
  )
}

export function App() {
  return (
    <BrowserRouter basename={routerBasename(import.meta.env.BASE_URL)}>
      <OnboardingProvider>
        <AppShell />
      </OnboardingProvider>
    </BrowserRouter>
  )
}
