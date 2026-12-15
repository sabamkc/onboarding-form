import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { App } from './App'
import { markSubmitted } from './storage/draftStorage'

/** Moves the browser to a path before the app renders, as a user arriving there would. */
function goTo(path: string): void {
  window.history.pushState({}, '', path)
}

interface PageCase {
  path: string
  heading: string
  /** The success page only shows when the submitted flag is set in this tab. */
  submitted: boolean
}

const PAGES: PageCase[] = [
  { path: '/about', heading: 'About you', submitted: false },
  { path: '/preferences', heading: 'Preferences', submitted: false },
  { path: '/documents', heading: 'Documents', submitted: false },
  { path: '/review', heading: 'Review your details', submitted: false },
  { path: '/success', heading: 'Your onboarding is complete', submitted: true },
]

/** The id of a field, or the text of a button, so a test can name what has focus. */
function nameOf(element: Element | null): string {
  if (element === null) return ''
  if (element.id !== '') return element.id
  return element.textContent?.trim() ?? ''
}

beforeEach(() => {
  window.sessionStorage.clear()
  // The real page declares its language in index.html, which the test page does not load.
  document.documentElement.lang = 'en'
})

afterEach(() => {
  window.sessionStorage.clear()
  document.documentElement.removeAttribute('lang')
})

describe('accessibility of every page', () => {
  it.each(PAGES)('$path has no axe violations', async ({ path, heading, submitted }) => {
    if (submitted) markSubmitted(window.sessionStorage)
    goTo(path)
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: heading })).toBeInTheDocument()

    // Colour contrast is left out: jsdom cannot compute it. Task 13 checks it in a browser.
    const results = await axe.run(document, {
      rules: { 'color-contrast': { enabled: false } },
    })
    expect(results.violations).toEqual([])
  })
})

describe('keyboard on /about', () => {
  it('Tab moves through the fields in visual order, then to Next', async () => {
    const user = userEvent.setup()
    goTo('/about')
    render(<App />)

    const visited: string[] = []
    for (let press = 0; press < 5; press++) {
      await user.tab()
      visited.push(nameOf(document.activeElement))
    }

    expect(visited).toEqual(['full-name', 'email', 'phone', 'date-of-birth', 'Next'])
  })
})
