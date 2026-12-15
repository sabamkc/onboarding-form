import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import {
  Alert,
  Button,
  CheckboxGroup,
  ErrorSummary,
  MultiSelect,
  RadioGroup,
  RangeSlider,
  Select,
  StepActions,
  Switch,
} from '@sabamkc/ui'
import {
  CONTACT_OPTIONS,
  INTEREST_OPTIONS,
  LANGUAGE_OPTIONS,
  TOOL_OPTIONS,
  formatBudget,
} from '../domain/choices'
import { isContactMethod, isLanguage, type OnboardingDraft } from '../domain/draft'
import {
  validateBudget,
  validateContactMethod,
  validateLanguage,
  validatePhone,
} from '../domain/validation'
import { ROUTE_PATHS } from '../routing/routes'
import { useOnboarding } from '../state/onboardingContext'

interface FieldError {
  fieldId: string
  message: string
}

/**
 * The phone message when the contact method is phone. An empty phone is sent back to the
 * About you step to be filled in. A phone that is entered but invalid gets its format message.
 */
function phoneProblemFor(phone: string): string | undefined {
  if (phone.trim() === '') return 'Add your phone number on the About you step'
  return validatePhone(phone, 'phone')
}

/** Checks this step. Phone is needed only when the contact method is phone. */
function checkPreferences(draft: OnboardingDraft): {
  fields: FieldError[]
  phoneProblem: string | undefined
} {
  const checks: [string, string | undefined][] = [
    ['contact-method-0', validateContactMethod(draft.contactMethod)],
    ['language', validateLanguage(draft.language)],
    ['budget', validateBudget(draft.budget)],
  ]
  return {
    fields: checks.flatMap(([fieldId, message]) =>
      message === undefined ? [] : [{ fieldId, message }],
    ),
    phoneProblem: draft.contactMethod === 'phone' ? phoneProblemFor(draft.phone) : undefined,
  }
}

/**
 * The phone problem, with a button back to the About you step. It is not in the error
 * summary, because the summary links to fields on this page, and the phone is on another.
 * When it is the only problem, it takes focus, so screen reader users hear it at once.
 */
function PhoneProblem({
  message,
  focusOnMount,
  onGoToAbout,
}: {
  message: string
  focusOnMount: boolean
  onGoToAbout: () => void
}) {
  const wrapperRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (focusOnMount) wrapperRef.current?.focus()
  }, [focusOnMount])

  return (
    <div ref={wrapperRef} tabIndex={-1}>
      <Alert variant="error" title="Phone number needed">
        {message}{' '}
        <Button variant="secondary" onClick={onGoToAbout}>
          Go to About you
        </Button>
      </Alert>
    </div>
  )
}

/** The second step: how to contact the user, their interests, tools, language, budget and notifications. */
export function PreferencesStep() {
  const { draft, update } = useOnboarding()
  const navigate = useNavigate()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const [errors, setErrors] = useState<FieldError[]>([])
  const [phoneProblem, setPhoneProblem] = useState<string | undefined>(undefined)
  // Changes on every failed Next, so the summary and the phone problem remount and take focus.
  const [attempt, setAttempt] = useState(0)

  // Each new step moves focus to its heading.
  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  function fieldError(fieldId: string): string | undefined {
    return errors.find((error) => error.fieldId === fieldId)?.message
  }

  function handleNext() {
    const result = checkPreferences(draft)
    if (result.fields.length > 0 || result.phoneProblem !== undefined) {
      setErrors(result.fields)
      setPhoneProblem(result.phoneProblem)
      setAttempt((count) => count + 1)
      return
    }
    setErrors([])
    setPhoneProblem(undefined)
    // Navigation returns a promise, but nothing needs to wait for it here.
    void navigate(ROUTE_PATHS.documents)
  }

  return (
    <section>
      <h1 ref={headingRef} tabIndex={-1}>
        Preferences
      </h1>
      {errors.length > 0 && <ErrorSummary key={attempt} errors={errors} />}
      {phoneProblem !== undefined && (
        <PhoneProblem
          key={attempt}
          message={phoneProblem}
          focusOnMount={errors.length === 0}
          onGoToAbout={() => void navigate(ROUTE_PATHS.about)}
        />
      )}
      <RadioGroup
        name="contact-method"
        legend="How should we contact you?"
        options={CONTACT_OPTIONS}
        value={draft.contactMethod === '' ? null : draft.contactMethod}
        onChange={(value) => {
          if (isContactMethod(value)) update({ contactMethod: value })
        }}
        required
        error={fieldError('contact-method-0')}
      />
      <CheckboxGroup
        name="interests"
        legend="Interests"
        options={INTEREST_OPTIONS}
        value={draft.interests}
        onChange={(value) => update({ interests: value })}
      />
      <MultiSelect
        id="tools"
        label="Tools you use"
        options={TOOL_OPTIONS}
        value={draft.tools}
        onChange={(value) => update({ tools: value })}
      />
      <Select
        id="language"
        label="Preferred language"
        options={LANGUAGE_OPTIONS}
        value={draft.language}
        placeholder="Choose a language"
        onChange={(value) => {
          if (isLanguage(value)) update({ language: value })
        }}
        required
        error={fieldError('language')}
      />
      <RangeSlider
        id="budget"
        label="Monthly budget"
        min={0}
        max={1000}
        step={10}
        value={draft.budget}
        format={formatBudget}
        onChange={(value) => update({ budget: value })}
        error={fieldError('budget')}
      />
      <Switch
        id="notifications"
        label="Email notifications"
        checked={draft.notifications}
        onChange={(value) => update({ notifications: value })}
      />
      <StepActions
        showBack
        onBack={() => void navigate(ROUTE_PATHS.about)}
        onNext={handleNext}
        nextLabel="Next"
      />
    </section>
  )
}
