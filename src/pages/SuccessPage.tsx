import { useEffect, useRef } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { Button, SuccessPanel } from '@sabamkc/ui'
import { ROUTE_PATHS } from '../routing/routes'
import { clearSubmitted, getSessionStorage, hasSubmitted } from '../storage/draftStorage'

/**
 * The page after a confirmed submission. It is reachable only right after a submit in this
 * tab, so without the submitted flag it sends the user back to the start. It shows no answers.
 */
export function SuccessPage() {
  const navigate = useNavigate()
  const sectionRef = useRef<HTMLElement>(null)
  const submitted = hasSubmitted(getSessionStorage())

  // SuccessPanel does not forward a ref or take a tabIndex, so the section takes focus instead.
  useEffect(() => {
    if (submitted) sectionRef.current?.focus()
  }, [submitted])

  if (!submitted) return <Navigate to={ROUTE_PATHS.about} replace />

  function handleStartAgain() {
    clearSubmitted(getSessionStorage())
    // Navigation returns a promise, but nothing needs to wait for it here.
    void navigate(ROUTE_PATHS.about)
  }

  return (
    <section ref={sectionRef} tabIndex={-1}>
      <SuccessPanel title="Your onboarding is complete">
        <p>
          Nothing was sent anywhere. Your details were kept only in this browser, and they have now
          been cleared.
        </p>
        <Button variant="primary" onClick={handleStartAgain}>
          Start again
        </Button>
      </SuccessPanel>
    </section>
  )
}
