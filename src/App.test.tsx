import { render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { App } from './App'
import { markSubmitted } from './storage/draftStorage'

/** Moves the browser to a path before the app renders, as a user arriving there would. */
function goTo(path: string): void {
  window.history.pushState({}, '', path)
}

beforeEach(() => {
  window.sessionStorage.clear()
  goTo('/about')
})

describe('App', () => {
  it('renders the Stepper with four steps on /about', () => {
    render(<App />)

    const progress = screen.getByRole('navigation', { name: 'Progress' })
    const steps = within(progress)
      .getAllByRole('listitem')
      .map((item) => item.textContent)
    expect(steps).toEqual(['About you', 'Preferences', 'Documents', 'Review'])
  })

  it('marks the step for the page that is showing', () => {
    goTo('/preferences')

    render(<App />)

    expect(screen.getByRole('listitem', { current: 'step' })).toHaveTextContent('Preferences')
  })

  it('hides the Stepper on /success when the flag is set', () => {
    markSubmitted(window.sessionStorage)
    goTo('/success')

    render(<App />)

    expect(screen.queryByRole('navigation', { name: 'Progress' })).not.toBeInTheDocument()
  })

  it('an unknown path renders the About step', () => {
    goTo('/no-such-page')

    render(<App />)

    expect(screen.getByRole('heading', { level: 1, name: 'About you' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/about')
  })

  it.each([
    ['/about', 'About you - Customer onboarding'],
    ['/preferences', 'Preferences - Customer onboarding'],
    ['/documents', 'Documents - Customer onboarding'],
    ['/review', 'Review your details - Customer onboarding'],
    ['/success', 'Submitted - Customer onboarding'],
  ])('sets the document title for %s', (path, title) => {
    // Without the submitted flag, /success redirects, so the flag is set for every path.
    markSubmitted(window.sessionStorage)
    goTo(path)

    render(<App />)

    expect(document.title).toBe(title)
  })
})
