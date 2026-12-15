import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { Alert, DateField, EmailField, ErrorSummary, StepActions, TextField } from '@sabamkc/ui'
import {
  validateDateOfBirth,
  validateEmail,
  validateName,
  validatePhone,
} from '../domain/validation'
import type { OnboardingDraft } from '../domain/draft'
import { ROUTE_PATHS } from '../routing/routes'
import { useOnboarding } from '../state/onboardingContext'

interface FieldError {
  fieldId: string
  message: string
}

/** Today's date as YYYY-MM-DD, in the user's time zone. */
function todayIso(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

/**
 * Checks this step's fields. Phone is checked for format only: whether it is required
 * depends on the contact method, which the Preferences step chooses.
 */
function checkAboutStep(draft: OnboardingDraft, today: string): FieldError[] {
  const checks: [string, string | undefined][] = [
    ['full-name', validateName(draft.fullName)],
    ['email', validateEmail(draft.email)],
    ['phone', validatePhone(draft.phone, '')],
    ['date-of-birth', validateDateOfBirth(draft.dateOfBirth, today)],
  ]
  return checks.flatMap(([fieldId, message]) =>
    message === undefined ? [] : [{ fieldId, message }],
  )
}

/** The first step: name, email, phone and date of birth. */
export function AboutStep() {
  const { draft, update } = useOnboarding()
  const navigate = useNavigate()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const [errors, setErrors] = useState<FieldError[]>([])
  // Changes on every failed Next, so the error summary remounts and takes focus again.
  const [attempt, setAttempt] = useState(0)
  const today = todayIso()

  // Each new step moves focus to its heading.
  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  function fieldError(fieldId: string): string | undefined {
    return errors.find((error) => error.fieldId === fieldId)?.message
  }

  function handleNext() {
    const found = checkAboutStep(draft, todayIso())
    if (found.length > 0) {
      setErrors(found)
      setAttempt((count) => count + 1)
      return
    }
    setErrors([])
    // Navigation returns a promise, but nothing needs to wait for it here.
    void navigate(ROUTE_PATHS.preferences)
  }

  return (
    <section>
      <h1 ref={headingRef} tabIndex={-1}>
        About you
      </h1>
      <Alert variant="info" title="Your answers stay in this browser">
        They are kept until you submit or close this tab. Nothing is sent to us.
      </Alert>
      {errors.length > 0 && <ErrorSummary key={attempt} errors={errors} />}
      <TextField
        id="full-name"
        label="Full name"
        value={draft.fullName}
        onChange={(value) => update({ fullName: value })}
        autoComplete="name"
        required
        error={fieldError('full-name')}
      />
      <EmailField
        id="email"
        label="Email"
        value={draft.email}
        onChange={(value) => update({ email: value })}
        autoComplete="email"
        required
        error={fieldError('email')}
      />
      <TextField
        id="phone"
        label="Phone"
        type="tel"
        value={draft.phone}
        onChange={(value) => update({ phone: value })}
        autoComplete="tel"
        hint="Include the country code, for example +44 20 7946 0958"
        error={fieldError('phone')}
      />
      <DateField
        id="date-of-birth"
        label="Date of birth"
        value={draft.dateOfBirth}
        onChange={(value) => update({ dateOfBirth: value })}
        max={today}
        hint="You must be 18 or older to continue."
        required
        error={fieldError('date-of-birth')}
      />
      <StepActions showBack={false} onBack={() => undefined} onNext={handleNext} nextLabel="Next" />
    </section>
  )
}
