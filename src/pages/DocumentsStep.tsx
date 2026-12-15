import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { Alert, ErrorSummary, FileUpload, StepActions } from '@sabamkc/ui'
import { validateIdDocument } from '../domain/validation'
import { ROUTE_PATHS } from '../routing/routes'
import { useOnboarding } from '../state/onboardingContext'

/** The third step: the ID document. The file stays on this device and is never uploaded. */
export function DocumentsStep() {
  const { idDocument, setIdDocument } = useOnboarding()
  const navigate = useNavigate()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const [fileError, setFileError] = useState<string | undefined>(undefined)
  // Changes on every failed Next, so the summary remounts and takes focus again.
  const [attempt, setAttempt] = useState(0)

  // Each new step moves focus to its heading.
  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  function handleNext() {
    const message = validateIdDocument(idDocument)
    if (message !== undefined) {
      setFileError(message)
      setAttempt((count) => count + 1)
      return
    }
    setFileError(undefined)
    // Navigation returns a promise, but nothing needs to wait for it here.
    void navigate(ROUTE_PATHS.review)
  }

  return (
    <section>
      <h1 ref={headingRef} tabIndex={-1}>
        Documents
      </h1>
      {fileError !== undefined && (
        <ErrorSummary key={attempt} errors={[{ fieldId: 'idDocument', message: fileError }]} />
      )}
      {idDocument === null && (
        <Alert variant="info">After a page refresh, upload your ID document again.</Alert>
      )}
      <FileUpload
        id="idDocument"
        label="ID document"
        accept=".pdf,.jpg,.jpeg,.png"
        file={idDocument}
        onChange={setIdDocument}
        hint="PDF, JPEG or PNG, up to 5 MB. Your file stays on this device and is not uploaded."
        required
        error={fileError}
      />
      <StepActions
        showBack
        onBack={() => void navigate(ROUTE_PATHS.preferences)}
        onNext={handleNext}
        nextLabel="Next"
      />
    </section>
  )
}
