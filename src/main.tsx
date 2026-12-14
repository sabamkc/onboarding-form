import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

const root = document.getElementById('root')
if (!root) {
  throw new Error('The #root element is missing from index.html')
}

// Placeholder until the app shell is built in Task 6.
createRoot(root).render(
  <StrictMode>
    <p>Onboarding form</p>
  </StrictMode>,
)
