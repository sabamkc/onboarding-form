import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Checkbox, ConfirmDialog, ErrorSummary, ReviewSummary, StepActions } from '@sabamkc/ui'
import type { ReviewSection } from '@sabamkc/ui'
import {
  CONTACT_OPTIONS,
  INTEREST_OPTIONS,
  LANGUAGE_OPTIONS,
  TOOL_OPTIONS,
  formatBudget,
  labelFor,
  listOf,
} from '../domain/choices'
import { todayIso } from '../domain/dates'
import type { OnboardingDraft } from '../domain/draft'
import {
  validateBudget,
  validateContactMethod,
  validateDateOfBirth,
  validateEmail,
  validateIdDocument,
  validateLanguage,
  validateName,
  validatePhone,
  validateTerms,
} from '../domain/validation'
import { ROUTE_PATHS } from '../routing/routes'
import { useOnboarding } from '../state/onboardingContext'
import { getSessionStorage, markSubmitted } from '../storage/draftStorage'

interface SummaryError {
  fieldId: string
  message: string
}

/** The first message in a list, or undefined when there are none. */
function firstMessage(messages: (string | undefined)[]): string | undefined {
  return messages.find((message) => message !== undefined)
}

/**
 * One entry for a step with a problem. It names the step, and its link goes to that step's
 * Change link on this page, which is the element with the id `anchor`.
 */
function stepEntry(anchor: string, step: string, message: string | undefined): SummaryError[] {
  return message === undefined
    ? []
    : [{ fieldId: anchor, message: `${step} needs attention: ${message}` }]
}

/**
 * Checks every step, as Submit requires. Each step gets at most one entry, so the summary
 * stays short. The terms entry links to the checkbox itself.
 */
function checkSubmission(
  draft: OnboardingDraft,
  idDocument: File | null,
  today: string,
): SummaryError[] {
  const about = firstMessage([
    validateName(draft.fullName),
    validateEmail(draft.email),
    validatePhone(draft.phone, draft.contactMethod),
    validateDateOfBirth(draft.dateOfBirth, today),
  ])
  const preferences = firstMessage([
    validateContactMethod(draft.contactMethod),
    validateLanguage(draft.language),
    validateBudget(draft.budget),
  ])
  const documents = firstMessage([validateIdDocument(idDocument)])
  const terms = validateTerms(draft.termsAccepted)
  return [
    ...stepEntry('change-about', 'About you', about),
    ...stepEntry('change-preferences', 'Preferences', preferences),
    ...stepEntry('change-documents', 'Documents', documents),
    ...(terms === undefined ? [] : [{ fieldId: 'termsAccepted', message: terms }]),
  ]
}

/** The answers, one section per step, each with its path for the Change link. */
function reviewSections(draft: OnboardingDraft, idDocument: File | null): ReviewSection[] {
  return [
    {
      title: 'About you',
      changeHref: ROUTE_PATHS.about,
      items: [
        { label: 'Full name', value: draft.fullName },
        { label: 'Email', value: draft.email },
        { label: 'Phone', value: draft.phone === '' ? 'Not given' : draft.phone },
        { label: 'Date of birth', value: draft.dateOfBirth },
      ],
    },
    {
      title: 'Preferences',
      changeHref: ROUTE_PATHS.preferences,
      items: [
        {
          label: 'Contact method',
          value: labelFor(CONTACT_OPTIONS, draft.contactMethod) || 'Not chosen',
        },
        { label: 'Interests', value: listOf(INTEREST_OPTIONS, draft.interests) },
        { label: 'Tools', value: listOf(TOOL_OPTIONS, draft.tools) },
        {
          label: 'Preferred language',
          value: labelFor(LANGUAGE_OPTIONS, draft.language) || 'Not chosen',
        },
        { label: 'Monthly budget', value: formatBudget(draft.budget) },
        { label: 'Email notifications', value: draft.notifications ? 'On' : 'Off' },
      ],
    },
    {
      title: 'Documents',
      changeHref: ROUTE_PATHS.documents,
      items: [{ label: 'ID document', value: idDocument ? idDocument.name : 'Not uploaded' }],
    },
  ]
}

/** The last step: the answers, the terms, and Submit, which asks for confirmation first. */
export function ReviewStep() {
  const { draft, idDocument, update, reset } = useOnboarding()
  const navigate = useNavigate()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const [errors, setErrors] = useState<SummaryError[]>([])
  // Changes on every failed Submit, so the summary remounts and takes focus again.
  const [attempt, setAttempt] = useState(0)
  const [dialogOpen, setDialogOpen] = useState(false)

  // Each new step moves focus to its heading.
  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  const termsError = errors.find((error) => error.fieldId === 'termsAccepted')?.message

  function handleSubmit() {
    const found = checkSubmission(draft, idDocument, todayIso())
    if (found.length > 0) {
      setErrors(found)
      setAttempt((count) => count + 1)
      return
    }
    setErrors([])
    setDialogOpen(true)
  }

  function handleConfirm() {
    setDialogOpen(false)
    reset()
    markSubmitted(getSessionStorage())
    // Navigation returns a promise, but nothing needs to wait for it here.
    void navigate(ROUTE_PATHS.success)
  }

  return (
    <section>
      <h1 ref={headingRef} tabIndex={-1}>
        Review your details
      </h1>
      {errors.length > 0 && <ErrorSummary key={attempt} errors={errors} />}
      <ReviewSummary
        sections={reviewSections(draft, idDocument)}
        renderLink={({ href, children }) => (
          <Link to={href} id={`change-${href.slice(1)}`}>
            {children}
          </Link>
        )}
      />
      <Checkbox
        id="termsAccepted"
        label="I agree to the terms and confirm my details are correct"
        checked={draft.termsAccepted}
        onChange={(value) => update({ termsAccepted: value })}
        error={termsError}
      />
      <StepActions
        showBack
        onBack={() => void navigate(ROUTE_PATHS.documents)}
        onNext={handleSubmit}
        nextLabel="Submit"
      />
      <ConfirmDialog
        open={dialogOpen}
        title="Submit your details?"
        message="Nothing will be sent. Your details stay in this browser."
        confirmLabel="Submit"
        cancelLabel="Go back"
        onConfirm={handleConfirm}
        onCancel={() => setDialogOpen(false)}
      />
    </section>
  )
}
