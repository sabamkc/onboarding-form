import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { MemoryRouter, Route, Routes, useNavigationType } from 'react-router'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_DRAFT } from '../domain/draft'
import { SUBMITTED_KEY, markSubmitted, saveDraft } from '../storage/draftStorage'
import { SuccessPage } from './SuccessPage'

/**
 * Stands in for the About step. It shows how the user arrived there, so a test can tell
 * a replace (the redirect) from a push (the Start again button).
 */
function AboutPage() {
  const navigationType = useNavigationType()
  return <p>{`About page, arrived by ${navigationType}`}</p>
}

function renderAt(path = '/success') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/success" element={<SuccessPage />} />
        <Route path="/about" element={<AboutPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  window.sessionStorage.clear()
})

afterEach(() => {
  window.sessionStorage.clear()
})

describe('SuccessPage', () => {
  it('redirects to /about with a replace when nothing was submitted in this tab', () => {
    renderAt()

    expect(screen.getByText('About page, arrived by REPLACE')).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Your onboarding is complete' }),
    ).not.toBeInTheDocument()
  })

  it('the title is a level 1 heading', () => {
    markSubmitted(window.sessionStorage)

    renderAt()

    expect(
      screen.getByRole('heading', { level: 1, name: 'Your onboarding is complete' }),
    ).toBeInTheDocument()
  })

  it('moves focus to the page when it opens', () => {
    markSubmitted(window.sessionStorage)

    const { container } = renderAt()

    expect(container.querySelector('section')).toHaveFocus()
  })

  it('says that nothing was sent', () => {
    markSubmitted(window.sessionStorage)

    renderAt()

    expect(
      screen.getByText(
        'Nothing was sent anywhere. Your details were kept only in this browser, and they have now been cleared.',
      ),
    ).toBeInTheDocument()
  })

  it('shows no saved answers', () => {
    markSubmitted(window.sessionStorage)
    saveDraft(window.sessionStorage, {
      ...DEFAULT_DRAFT,
      fullName: 'Jane Doe',
      email: 'jane@example.com',
    })

    const { container } = renderAt()

    expect(container).not.toHaveTextContent('Jane Doe')
    expect(container).not.toHaveTextContent('jane@example.com')
  })

  it('Start again clears the flag and goes to /about', async () => {
    const user = userEvent.setup()
    markSubmitted(window.sessionStorage)
    renderAt()

    await user.click(screen.getByRole('button', { name: 'Start again' }))

    expect(screen.getByText('About page, arrived by PUSH')).toBeInTheDocument()
    expect(window.sessionStorage.getItem(SUBMITTED_KEY)).toBeNull()
  })

  it('has no accessibility violations', async () => {
    markSubmitted(window.sessionStorage)
    const { container } = renderAt()

    const results = await axe.run(container, {
      rules: { 'color-contrast': { enabled: false } },
    })
    expect(results.violations).toEqual([])
  })
})
