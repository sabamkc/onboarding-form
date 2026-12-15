import { createContext, useContext } from 'react'
import type { OnboardingDraft } from '../domain/draft'

export interface OnboardingContextValue {
  draft: OnboardingDraft
  /** The ID file. It is held in memory only, and is never stored. */
  idDocument: File | null
  /** Merges the patch into the draft, and saves the result. */
  update: (patch: Partial<OnboardingDraft>) => void
  /** Sets the ID file in memory only. */
  setIdDocument: (file: File | null) => void
  /** Clears the draft, the ID file and the stored draft. */
  reset: () => void
}

export const OnboardingContext = createContext<OnboardingContextValue | null>(null)

/**
 * Reads the onboarding state. This lives in its own file, not in the provider's file,
 * so the component file exports only the component.
 */
export function useOnboarding(): OnboardingContextValue {
  const value = useContext(OnboardingContext)
  if (value === null) {
    throw new Error('useOnboarding must be used inside OnboardingProvider')
  }
  return value
}
