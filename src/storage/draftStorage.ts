import { DEFAULT_DRAFT, isOnboardingDraft, type OnboardingDraft } from '../domain/draft'

/** Where the draft is kept. The version in the name lets a later format ignore old drafts. */
export const DRAFT_KEY = 'onboarding.draft.v1'

/** Set to "1" when the user confirms a submission, so the success page can be shown. */
export const SUBMITTED_KEY = 'onboarding.submitted'

const SUBMITTED_VALUE = '1'

/**
 * The session storage for this tab, or null when the browser blocks it. Some locked-down
 * browsers throw when the property is read, so the read is guarded too.
 */
export function getSessionStorage(): Storage | null {
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

/**
 * Reads the saved draft. Anything unexpected gives the defaults: no storage, a missing key,
 * a read that throws, invalid JSON, or a value of the wrong shape. The result is always a
 * new object, so changing it cannot change the defaults.
 */
export function loadDraft(storage: Storage | null): OnboardingDraft {
  const fallback = structuredClone(DEFAULT_DRAFT)
  if (storage === null) return fallback
  let raw: string | null
  try {
    raw = storage.getItem(DRAFT_KEY)
  } catch {
    return fallback
  }
  if (raw === null) return fallback
  try {
    const parsed: unknown = JSON.parse(raw)
    return isOnboardingDraft(parsed) ? parsed : fallback
  } catch {
    return fallback
  }
}

/** Returns false when there is no storage or the write fails. The form still works in memory. */
export function saveDraft(storage: Storage | null, draft: OnboardingDraft): boolean {
  if (storage === null) return false
  try {
    storage.setItem(DRAFT_KEY, JSON.stringify(draft))
    return true
  } catch {
    return false
  }
}

export function clearDraft(storage: Storage | null): void {
  if (storage === null) return
  try {
    storage.removeItem(DRAFT_KEY)
  } catch {
    // Blocked storage holds nothing to clear.
  }
}

/** Returns false when there is no storage or the write fails. */
export function markSubmitted(storage: Storage | null): boolean {
  if (storage === null) return false
  try {
    storage.setItem(SUBMITTED_KEY, SUBMITTED_VALUE)
    return true
  } catch {
    return false
  }
}

/** False by default, and false when the flag cannot be read. */
export function hasSubmitted(storage: Storage | null): boolean {
  if (storage === null) return false
  try {
    return storage.getItem(SUBMITTED_KEY) === SUBMITTED_VALUE
  } catch {
    return false
  }
}

export function clearSubmitted(storage: Storage | null): void {
  if (storage === null) return
  try {
    storage.removeItem(SUBMITTED_KEY)
  } catch {
    // Blocked storage holds nothing to clear.
  }
}
