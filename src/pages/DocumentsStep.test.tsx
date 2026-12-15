import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { OnboardingProvider } from '../state/OnboardingProvider'
import { DocumentsStep } from './DocumentsStep'

const MB = 1024 * 1024

function pdf(bytes = 1024): File {
  return new File([new Uint8Array(bytes)], 'passport.pdf', { type: 'application/pdf' })
}

/**
 * Renders the step with memory history. The ID file is held in memory only, as in the app.
 * `applyAccept: false` lets a test hand the step a file the input's filter would normally
 * refuse, because a browser's file dialog can still do that.
 */
function renderDocuments(applyAccept = true) {
  const user = userEvent.setup({ applyAccept })
  render(
    <OnboardingProvider storage={null}>
      <MemoryRouter initialEntries={['/documents']}>
        <Routes>
          <Route path="/documents" element={<DocumentsStep />} />
          <Route path="/preferences" element={<p>Preferences page</p>} />
          <Route path="/review" element={<p>Review page</p>} />
        </Routes>
      </MemoryRouter>
    </OnboardingProvider>,
  )
  return user
}

describe('DocumentsStep', () => {
  it('moves focus to the step heading when the step opens', () => {
    renderDocuments()

    expect(screen.getByRole('heading', { level: 1, name: 'Documents' })).toHaveFocus()
  })

  it('shows the refresh notice when no file is loaded', () => {
    renderDocuments()

    expect(screen.getByRole('status')).toHaveTextContent(
      'After a page refresh, upload your ID document again.',
    )
  })

  it('hides the refresh notice once a file is loaded', async () => {
    const user = renderDocuments()

    await user.upload(screen.getByLabelText(/ID document/), pdf())

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('requires a file on Next', async () => {
    const user = renderDocuments()

    await user.click(screen.getByRole('button', { name: 'Next' }))

    expect(screen.getByRole('link', { name: 'ID document is required.' })).toBeInTheDocument()
  })

  it('rejects a GIF on Next', async () => {
    const user = renderDocuments(false)
    await user.upload(
      screen.getByLabelText(/ID document/),
      new File(['GIF89a'], 'scan.gif', { type: 'image/gif' }),
    )

    await user.click(screen.getByRole('button', { name: 'Next' }))

    expect(
      screen.getByRole('link', { name: 'ID document must be a PDF, JPEG or PNG file.' }),
    ).toBeInTheDocument()
  })

  it('rejects a file over 5 MB on Next', async () => {
    const user = renderDocuments()
    await user.upload(screen.getByLabelText(/ID document/), pdf(5 * MB + 1))

    await user.click(screen.getByRole('button', { name: 'Next' }))

    expect(
      screen.getByRole('link', { name: 'ID document must be 5 MB or smaller.' }),
    ).toBeInTheDocument()
  })

  it('moves focus to the error summary after a failed Next', async () => {
    const user = renderDocuments()

    await user.click(screen.getByRole('button', { name: 'Next' }))

    expect(screen.getByRole('region', { name: 'There is a problem' })).toHaveFocus()
  })

  it('accepts a PDF and moves to /review', async () => {
    const user = renderDocuments()
    await user.upload(screen.getByLabelText(/ID document/), pdf())

    await user.click(screen.getByRole('button', { name: 'Next' }))

    expect(screen.getByText('Review page')).toBeInTheDocument()
  })

  it('Remove file clears the file', async () => {
    const user = renderDocuments()
    await user.upload(screen.getByLabelText(/ID document/), pdf())
    expect(screen.getByText('passport.pdf')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Remove file' }))

    expect(screen.queryByText('passport.pdf')).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toBeInTheDocument()
  })

  it('Back returns to /preferences', async () => {
    const user = renderDocuments()

    await user.click(screen.getByRole('button', { name: 'Back' }))

    expect(screen.getByText('Preferences page')).toBeInTheDocument()
  })

  it('has no accessibility violations', async () => {
    const { container } = render(
      <OnboardingProvider storage={null}>
        <MemoryRouter initialEntries={['/documents']}>
          <Routes>
            <Route path="/documents" element={<DocumentsStep />} />
          </Routes>
        </MemoryRouter>
      </OnboardingProvider>,
    )

    const results = await axe.run(container, {
      rules: { 'color-contrast': { enabled: false } },
    })
    expect(results.violations).toEqual([])
  })
})
