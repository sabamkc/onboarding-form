import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { OnboardingProvider } from '../state/OnboardingProvider'
import { AboutStep } from './AboutStep'

/**
 * Renders the step inside a router with memory history, so each test controls its route.
 * The draft is kept in memory only.
 */
function renderAboutStep() {
  return render(
    <OnboardingProvider storage={null}>
      <MemoryRouter initialEntries={['/about']}>
        <Routes>
          <Route path="/about" element={<AboutStep />} />
          <Route path="/preferences" element={<p>Preferences page</p>} />
        </Routes>
      </MemoryRouter>
    </OnboardingProvider>,
  )
}

describe('AboutStep', () => {
  it('shows the privacy notice', () => {
    renderAboutStep()

    const notice = screen.getByRole('status')
    expect(notice).toHaveTextContent('Your answers stay in this browser')
    expect(notice).toHaveTextContent('until you submit or close this tab')
    expect(notice).toHaveTextContent('Nothing is sent to us')
  })

  it('moves focus to the step heading when the step opens', () => {
    renderAboutStep()

    expect(screen.getByRole('heading', { level: 1, name: 'About you' })).toHaveFocus()
  })

  it('shows the name error after pressing Next with an empty name', async () => {
    const user = userEvent.setup()
    renderAboutStep()

    await user.click(screen.getByRole('button', { name: 'Next' }))

    expect(screen.getByRole('textbox', { name: /Full name/ })).toHaveAccessibleDescription(
      'Full name is required.',
    )
  })

  it('moves focus to the error summary after a failed Next', async () => {
    const user = userEvent.setup()
    renderAboutStep()

    await user.click(screen.getByRole('button', { name: 'Next' }))

    expect(screen.getByRole('region', { name: 'There is a problem' })).toHaveFocus()
  })

  it('moves focus to the error summary again on each failed Next', async () => {
    const user = userEvent.setup()
    renderAboutStep()
    await user.click(screen.getByRole('button', { name: 'Next' }))
    screen.getByRole('textbox', { name: /Full name/ }).focus()

    await user.click(screen.getByRole('button', { name: 'Next' }))

    expect(screen.getByRole('region', { name: 'There is a problem' })).toHaveFocus()
  })

  it('a valid step navigates to /preferences', async () => {
    const user = userEvent.setup()
    renderAboutStep()
    await user.type(screen.getByRole('textbox', { name: /Full name/ }), 'Jane Doe')
    await user.type(screen.getByRole('textbox', { name: /Email/ }), 'jane@example.com')
    fireEvent.change(screen.getByLabelText(/Date of birth/), { target: { value: '1990-05-01' } })

    await user.click(screen.getByRole('button', { name: 'Next' }))

    expect(screen.getByText('Preferences page')).toBeInTheDocument()
  })

  it('clicking an error in the summary focuses the field and keeps the route', async () => {
    const user = userEvent.setup()
    renderAboutStep()
    await user.click(screen.getByRole('button', { name: 'Next' }))

    await user.click(screen.getByRole('link', { name: 'Full name is required.' }))

    expect(screen.getByRole('textbox', { name: /Full name/ })).toHaveFocus()
    expect(screen.getByRole('heading', { level: 1, name: 'About you' })).toBeInTheDocument()
  })

  it('shows the phone format error', async () => {
    const user = userEvent.setup()
    renderAboutStep()
    await user.type(screen.getByRole('textbox', { name: /Phone/ }), '123')

    await user.click(screen.getByRole('button', { name: 'Next' }))

    expect(screen.getByRole('textbox', { name: /Phone/ })).toHaveAccessibleDescription(
      /Phone must have 7 to 15 digits\./,
    )
  })

  it('shows the email format error', async () => {
    const user = userEvent.setup()
    renderAboutStep()
    await user.type(screen.getByRole('textbox', { name: /Email/ }), 'not-an-email')

    await user.click(screen.getByRole('button', { name: 'Next' }))

    expect(screen.getByRole('textbox', { name: /Email/ })).toHaveAccessibleDescription(
      /Email must look like name@example\.com/,
    )
  })

  it('shows the date of birth error for a future date', async () => {
    const user = userEvent.setup()
    renderAboutStep()
    fireEvent.change(screen.getByLabelText(/Date of birth/), { target: { value: '2999-01-01' } })

    await user.click(screen.getByRole('button', { name: 'Next' }))

    expect(screen.getByLabelText(/Date of birth/)).toHaveAccessibleDescription(
      /Date of birth cannot be in the future\./,
    )
  })

  it('has no accessibility violations', async () => {
    const { container } = renderAboutStep()

    const results = await axe.run(container, {
      rules: { 'color-contrast': { enabled: false } },
    })
    expect(results.violations).toEqual([])
  })
})
