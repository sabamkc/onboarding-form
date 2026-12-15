import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { useEffect } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_DRAFT, type OnboardingDraft } from '../domain/draft'
import { OnboardingProvider } from '../state/OnboardingProvider'
import { useOnboarding } from '../state/onboardingContext'
import { DRAFT_KEY, SUBMITTED_KEY, saveDraft } from '../storage/draftStorage'
import { ReviewStep } from './ReviewStep'

/** A draft in which every step passes, so a test can change one thing at a time. */
const COMPLETE: Partial<OnboardingDraft> = {
  fullName: 'Jane Doe',
  email: 'jane@example.com',
  dateOfBirth: '1990-05-01',
  contactMethod: 'email',
  interests: ['design'],
  tools: ['figma'],
  language: 'en',
  budget: 250,
  notifications: true,
  termsAccepted: true,
}

function pdf(): File {
  return new File(['%PDF-1.4'], 'passport.pdf', { type: 'application/pdf' })
}

/** Gives the provider the ID file, as the Documents step would have. */
function SeedFile({ file }: { file: File }) {
  const { setIdDocument } = useOnboarding()
  useEffect(() => {
    setIdDocument(file)
  }, [file, setIdDocument])
  return null
}

/**
 * Renders the review step with the draft saved to session storage first. The ID file is
 * given to the provider unless withFile is false.
 */
function renderReview(draft: Partial<OnboardingDraft> = COMPLETE, withFile = true) {
  saveDraft(window.sessionStorage, { ...DEFAULT_DRAFT, ...draft })
  return render(
    <OnboardingProvider>
      {withFile && <SeedFile file={pdf()} />}
      <MemoryRouter initialEntries={['/review']}>
        <Routes>
          <Route path="/review" element={<ReviewStep />} />
          <Route path="/about" element={<p>About page</p>} />
          <Route path="/preferences" element={<p>Preferences page</p>} />
          <Route path="/documents" element={<p>Documents page</p>} />
          <Route path="/success" element={<p>Success page</p>} />
        </Routes>
      </MemoryRouter>
    </OnboardingProvider>,
  )
}

beforeEach(() => {
  window.sessionStorage.clear()
})

afterEach(() => {
  window.sessionStorage.clear()
})

describe('ReviewStep', () => {
  it('moves focus to the heading when the step opens', () => {
    renderReview()

    expect(screen.getByRole('heading', { level: 1, name: 'Review your details' })).toHaveFocus()
  })

  it('shows the answers from every step', () => {
    renderReview()

    expect(screen.getByText('Jane Doe')).toBeInTheDocument()
    expect(screen.getByText('Design')).toBeInTheDocument()
    expect(screen.getByText('$250')).toBeInTheDocument()
    expect(screen.getByText('passport.pdf')).toBeInTheDocument()
  })

  it('shows a Change link for each section, pointing at its path', () => {
    renderReview()

    expect(screen.getByRole('link', { name: /Change About you/ })).toHaveAttribute('href', '/about')
    expect(screen.getByRole('link', { name: /Change Preferences/ })).toHaveAttribute(
      'href',
      '/preferences',
    )
    expect(screen.getByRole('link', { name: /Change Documents/ })).toHaveAttribute(
      'href',
      '/documents',
    )
  })

  it('Change links navigate inside the app', async () => {
    const user = userEvent.setup()
    renderReview()

    await user.click(screen.getByRole('link', { name: /Change Preferences/ }))

    expect(screen.getByText('Preferences page')).toBeInTheDocument()
  })

  it('unchecked terms show an error on Submit', async () => {
    const user = userEvent.setup()
    renderReview({ ...COMPLETE, termsAccepted: false })

    await user.click(screen.getByRole('button', { name: 'Submit' }))

    expect(screen.getByRole('checkbox', { name: /I agree/ })).toHaveAccessibleDescription(
      /Terms must be accepted/,
    )
  })

  it('Submit opens the confirmation dialog', async () => {
    const user = userEvent.setup()
    renderReview()

    await user.click(screen.getByRole('button', { name: 'Submit' }))

    const dialog = screen.getByRole('dialog', { name: 'Submit your details?' })
    expect(dialog).toHaveTextContent('Nothing will be sent. Your details stay in this browser.')
  })

  it('Go back keeps the user on the review page', async () => {
    const user = userEvent.setup()
    renderReview()
    await user.click(screen.getByRole('button', { name: 'Submit' }))

    await user.click(screen.getByRole('button', { name: 'Go back' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 1, name: 'Review your details' }),
    ).toBeInTheDocument()
  })

  it('Submit confirms, clears the draft, sets the submitted flag and opens /success', async () => {
    const user = userEvent.setup()
    renderReview()
    await user.click(screen.getByRole('button', { name: 'Submit' }))

    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Submit' }))

    expect(screen.getByText('Success page')).toBeInTheDocument()
    expect(window.sessionStorage.getItem(SUBMITTED_KEY)).toBe('1')
    expect(window.sessionStorage.getItem(DRAFT_KEY)).toBeNull()
  })

  it('a section with a problem blocks Submit and links to its Change link', async () => {
    const user = userEvent.setup()
    renderReview({ ...COMPLETE, fullName: '' })

    await user.click(screen.getByRole('button', { name: 'Submit' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await user.click(
      screen.getByRole('link', { name: 'About you needs attention: Full name is required.' }),
    )
    expect(screen.getByRole('link', { name: /Change About you/ })).toHaveFocus()
  })

  it('a missing ID document blocks Submit', async () => {
    const user = userEvent.setup()
    renderReview(COMPLETE, false)

    await user.click(screen.getByRole('button', { name: 'Submit' }))

    expect(
      screen.getByRole('link', { name: 'Documents needs attention: ID document is required.' }),
    ).toBeInTheDocument()
  })

  it('phone is required when the contact method is phone', async () => {
    const user = userEvent.setup()
    renderReview({ ...COMPLETE, contactMethod: 'phone', phone: '' })

    await user.click(screen.getByRole('button', { name: 'Submit' }))

    expect(
      screen.getByRole('link', {
        name: 'About you needs attention: Phone is required when contact method is phone.',
      }),
    ).toBeInTheDocument()
  })

  it('moves focus to the error summary after a failed Submit', async () => {
    const user = userEvent.setup()
    renderReview({ ...COMPLETE, termsAccepted: false })

    await user.click(screen.getByRole('button', { name: 'Submit' }))

    expect(screen.getByRole('region', { name: 'There is a problem' })).toHaveFocus()
  })

  it('shows the phone number when one was given', () => {
    renderReview({ ...COMPLETE, phone: '+44 20 7946 0958' })

    expect(screen.getByText('+44 20 7946 0958')).toBeInTheDocument()
  })

  it('ticking the terms lets Submit open the dialog', async () => {
    const user = userEvent.setup()
    renderReview({ ...COMPLETE, termsAccepted: false })

    await user.click(screen.getByRole('checkbox', { name: /I agree/ }))
    await user.click(screen.getByRole('button', { name: 'Submit' }))

    expect(screen.getByRole('dialog', { name: 'Submit your details?' })).toBeInTheDocument()
  })

  it('Back returns to Documents', async () => {
    const user = userEvent.setup()
    renderReview()

    await user.click(screen.getByRole('button', { name: 'Back' }))

    expect(screen.getByText('Documents page')).toBeInTheDocument()
  })

  it('has no accessibility violations', async () => {
    const { container } = renderReview()

    const results = await axe.run(container, {
      rules: { 'color-contrast': { enabled: false } },
    })
    expect(results.violations).toEqual([])
  })
})
