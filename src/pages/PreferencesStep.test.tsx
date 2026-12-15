import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_DRAFT, type OnboardingDraft } from '../domain/draft'
import { saveDraft } from '../storage/draftStorage'
import { OnboardingProvider } from '../state/OnboardingProvider'
import { PreferencesStep } from './PreferencesStep'

/**
 * Renders the step with a router that uses memory history. A draft can be given, and it
 * is saved to session storage first, as if the user had filled in the earlier steps.
 */
function renderPreferences(draft?: Partial<OnboardingDraft>) {
  if (draft) saveDraft(window.sessionStorage, { ...DEFAULT_DRAFT, ...draft })
  return render(
    <OnboardingProvider storage={window.sessionStorage}>
      <MemoryRouter initialEntries={['/preferences']}>
        <Routes>
          <Route path="/preferences" element={<PreferencesStep />} />
          <Route path="/about" element={<p>About page</p>} />
          <Route path="/documents" element={<p>Documents page</p>} />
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

describe('PreferencesStep', () => {
  it('moves focus to the step heading when the step opens', () => {
    renderPreferences()

    expect(screen.getByRole('heading', { level: 1, name: 'Preferences' })).toHaveFocus()
  })

  it('requires a contact method', async () => {
    const user = userEvent.setup()
    renderPreferences()

    await user.click(screen.getByRole('button', { name: 'Next' }))

    expect(
      screen.getByRole('group', { name: /How should we contact you/ }),
    ).toHaveAccessibleDescription(/Contact method is required\./)
  })

  it('requires a language', async () => {
    const user = userEvent.setup()
    renderPreferences()

    await user.click(screen.getByRole('button', { name: 'Next' }))

    expect(
      screen.getByRole('combobox', { name: /Preferred language/ }),
    ).toHaveAccessibleDescription(/Language is required\./)
  })

  it('phone is required when the contact method is phone, with the error pointing back to About you', async () => {
    const user = userEvent.setup()
    renderPreferences({ contactMethod: 'phone', language: 'en' })

    await user.click(screen.getByRole('button', { name: 'Next' }))

    expect(screen.getByText('Add your phone number on the About you step')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Go to About you' }))
    expect(screen.getByText('About page')).toBeInTheDocument()
  })

  it('shows the phone format error when the phone entered is invalid', async () => {
    const user = userEvent.setup()
    renderPreferences({ contactMethod: 'phone', language: 'en', phone: '123' })

    await user.click(screen.getByRole('button', { name: 'Next' }))

    expect(screen.getByRole('alert')).toHaveTextContent('Phone must have 7 to 15 digits.')
  })

  it('budget starts at 100 and shows the USD label', () => {
    renderPreferences()

    expect(screen.getByText('$100')).toBeInTheDocument()
  })

  it('a valid step navigates to /documents', async () => {
    const user = userEvent.setup()
    renderPreferences()
    await user.click(screen.getByRole('radio', { name: 'Email' }))
    await user.selectOptions(screen.getByRole('combobox', { name: /Preferred language/ }), 'fr')

    await user.click(screen.getByRole('button', { name: 'Next' }))

    expect(screen.getByText('Documents page')).toBeInTheDocument()
  })

  it('moves focus to the error summary after a failed Next', async () => {
    const user = userEvent.setup()
    renderPreferences()

    await user.click(screen.getByRole('button', { name: 'Next' }))

    expect(screen.getByRole('region', { name: 'There is a problem' })).toHaveFocus()
  })

  it('moves focus to the phone problem when it is the only problem', async () => {
    const user = userEvent.setup()
    renderPreferences({ contactMethod: 'phone', language: 'en' })

    await user.click(screen.getByRole('button', { name: 'Next' }))

    expect(screen.getByRole('alert').parentElement).toHaveFocus()
  })

  it('clicking the contact method error focuses the first option', async () => {
    const user = userEvent.setup()
    renderPreferences()
    await user.click(screen.getByRole('button', { name: 'Next' }))

    await user.click(screen.getByRole('link', { name: 'Contact method is required.' }))

    expect(screen.getByRole('radio', { name: 'Email' })).toHaveFocus()
  })

  it('Back returns to About you', async () => {
    const user = userEvent.setup()
    renderPreferences()

    await user.click(screen.getByRole('button', { name: 'Back' }))

    expect(screen.getByText('About page')).toBeInTheDocument()
  })

  it('keeps the choices the user makes', async () => {
    const user = userEvent.setup()
    renderPreferences()

    await user.click(screen.getByRole('checkbox', { name: 'Design' }))
    await user.selectOptions(screen.getByRole('listbox', { name: /Tools you use/ }), 'figma')
    await user.click(screen.getByRole('switch', { name: 'Email notifications' }))
    fireEvent.change(screen.getByRole('slider'), { target: { value: '250' } })

    expect(screen.getByRole('checkbox', { name: 'Design' })).toBeChecked()
    expect(screen.getByRole('listbox', { name: /Tools you use/ })).toHaveValue(['figma'])
    expect(screen.getByRole('switch', { name: 'Email notifications' })).toBeChecked()
    expect(screen.getByText('$250')).toBeInTheDocument()
  })

  it('has no accessibility violations', async () => {
    const { container } = renderPreferences()

    const results = await axe.run(container, {
      rules: { 'color-contrast': { enabled: false } },
    })
    expect(results.violations).toEqual([])
  })
})
