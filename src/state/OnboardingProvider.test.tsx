import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_DRAFT } from '../domain/draft'
import { DRAFT_KEY, loadDraft, saveDraft } from '../storage/draftStorage'
import { OnboardingProvider } from './OnboardingProvider'
import { useOnboarding } from './onboardingContext'

/** A small screen that uses the provider and offers buttons for each action. */
function Harness() {
  const { draft, idDocument, update, setIdDocument, reset } = useOnboarding()
  return (
    <>
      <p>Name: {draft.fullName}</p>
      <p>Email: {draft.email}</p>
      <p>File: {idDocument ? idDocument.name : 'none'}</p>
      <button type="button" onClick={() => update({ fullName: 'Jane Doe' })}>
        Save name
      </button>
      <button type="button" onClick={() => update({ email: 'jane@example.com' })}>
        Save email
      </button>
      <button
        type="button"
        onClick={() => update({ fullName: undefined, email: 'ada@example.com' })}
      >
        Save email only
      </button>
      <button
        type="button"
        onClick={() => setIdDocument(new File(['%PDF'], 'id.pdf', { type: 'application/pdf' }))}
      >
        Add file
      </button>
      <button type="button" onClick={() => reset()}>
        Reset
      </button>
    </>
  )
}

beforeEach(() => {
  window.sessionStorage.clear()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('OnboardingProvider', () => {
  it('loads a saved draft on start', () => {
    saveDraft(window.sessionStorage, { ...DEFAULT_DRAFT, fullName: 'Ada Lovelace' })

    render(
      <OnboardingProvider storage={window.sessionStorage}>
        <Harness />
      </OnboardingProvider>,
    )

    expect(screen.getByText('Name: Ada Lovelace')).toBeInTheDocument()
  })

  it('update saves the merged draft', async () => {
    const user = userEvent.setup()
    render(
      <OnboardingProvider storage={window.sessionStorage}>
        <Harness />
      </OnboardingProvider>,
    )

    await user.click(screen.getByRole('button', { name: 'Save name' }))
    await user.click(screen.getByRole('button', { name: 'Save email' }))

    expect(loadDraft(window.sessionStorage)).toMatchObject({
      fullName: 'Jane Doe',
      email: 'jane@example.com',
    })
  })

  it('a patch with undefined values keeps the existing fields', async () => {
    const user = userEvent.setup()
    render(
      <OnboardingProvider storage={window.sessionStorage}>
        <Harness />
      </OnboardingProvider>,
    )

    await user.click(screen.getByRole('button', { name: 'Save name' }))
    await user.click(screen.getByRole('button', { name: 'Save email only' }))

    expect(screen.getByText('Name: Jane Doe')).toBeInTheDocument()
    expect(loadDraft(window.sessionStorage)).toMatchObject({
      fullName: 'Jane Doe',
      email: 'ada@example.com',
    })
  })

  it('setIdDocument does not write to storage', async () => {
    const user = userEvent.setup()
    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    render(
      <OnboardingProvider storage={window.sessionStorage}>
        <Harness />
      </OnboardingProvider>,
    )

    await user.click(screen.getByRole('button', { name: 'Add file' }))

    expect(screen.getByText('File: id.pdf')).toBeInTheDocument()
    expect(setItem).not.toHaveBeenCalled()
    expect(window.sessionStorage.length).toBe(0)
  })

  it('reset clears state and storage', async () => {
    const user = userEvent.setup()
    render(
      <OnboardingProvider storage={window.sessionStorage}>
        <Harness />
      </OnboardingProvider>,
    )
    await user.click(screen.getByRole('button', { name: 'Save name' }))
    await user.click(screen.getByRole('button', { name: 'Add file' }))

    await user.click(screen.getByRole('button', { name: 'Reset' }))

    expect(screen.queryByText('Name: Jane Doe')).not.toBeInTheDocument()
    expect(screen.getByText('File: none')).toBeInTheDocument()
    expect(window.sessionStorage.getItem(DRAFT_KEY)).toBeNull()
  })

  it('keeps working in memory when there is no storage', async () => {
    const user = userEvent.setup()
    render(
      <OnboardingProvider storage={null}>
        <Harness />
      </OnboardingProvider>,
    )

    await user.click(screen.getByRole('button', { name: 'Save name' }))

    expect(screen.getByText('Name: Jane Doe')).toBeInTheDocument()
  })

  it('uses session storage when no storage is passed', async () => {
    const user = userEvent.setup()
    render(
      <OnboardingProvider>
        <Harness />
      </OnboardingProvider>,
    )

    await user.click(screen.getByRole('button', { name: 'Save name' }))

    expect(loadDraft(window.sessionStorage).fullName).toBe('Jane Doe')
  })
})

describe('useOnboarding', () => {
  it('throws when used outside the provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    expect(() => render(<Harness />)).toThrow(
      'useOnboarding must be used inside OnboardingProvider',
    )
  })
})
