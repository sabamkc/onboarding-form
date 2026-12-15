import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_DRAFT, type OnboardingDraft } from '../domain/draft'
import {
  DRAFT_KEY,
  SUBMITTED_KEY,
  clearDraft,
  clearSubmitted,
  getSessionStorage,
  hasSubmitted,
  loadDraft,
  markSubmitted,
  saveDraft,
} from './draftStorage'

const draft: OnboardingDraft = { ...DEFAULT_DRAFT, fullName: 'Jane Doe', interests: ['design'] }

/** A storage that refuses every call, as a locked-down browser does. */
function blockedStorage(): Storage {
  const refuse = (): never => {
    throw new DOMException('Storage is blocked', 'SecurityError')
  }
  return {
    length: 0,
    clear: refuse,
    getItem: refuse,
    key: () => null,
    removeItem: refuse,
    setItem: refuse,
  }
}

beforeEach(() => {
  window.sessionStorage.clear()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('storage keys', () => {
  it('uses the versioned draft key and the submitted flag key', () => {
    expect(DRAFT_KEY).toBe('onboarding.draft.v1')
    expect(SUBMITTED_KEY).toBe('onboarding.submitted')
  })
})

describe('getSessionStorage', () => {
  it('returns the browser session storage', () => {
    expect(getSessionStorage()).toBe(window.sessionStorage)
  })

  it('returns null when reading session storage throws', () => {
    vi.spyOn(window, 'sessionStorage', 'get').mockImplementation(() => {
      throw new DOMException('Storage is blocked', 'SecurityError')
    })
    expect(getSessionStorage()).toBeNull()
  })
})

describe('loadDraft', () => {
  it('returns the defaults when the key is missing', () => {
    expect(loadDraft(window.sessionStorage)).toEqual(DEFAULT_DRAFT)
  })

  it('returns the defaults when there is no storage', () => {
    expect(loadDraft(null)).toEqual(DEFAULT_DRAFT)
  })

  it('returns the defaults when reading storage throws', () => {
    expect(loadDraft(blockedStorage())).toEqual(DEFAULT_DRAFT)
  })

  it('ignores corrupted JSON', () => {
    window.sessionStorage.setItem(DRAFT_KEY, '{not json')
    expect(() => loadDraft(window.sessionStorage)).not.toThrow()
    expect(loadDraft(window.sessionStorage)).toEqual(DEFAULT_DRAFT)
  })

  it('ignores valid JSON with the wrong shape', () => {
    window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ fullName: 'Jane' }))
    expect(loadDraft(window.sessionStorage)).toEqual(DEFAULT_DRAFT)
  })

  it('round trips a saved draft', () => {
    expect(saveDraft(window.sessionStorage, draft)).toBe(true)
    expect(loadDraft(window.sessionStorage)).toEqual(draft)
  })

  it('returns a copy, so changing it leaves the defaults alone', () => {
    const loaded = loadDraft(null)
    loaded.interests.push('marketing')
    expect(DEFAULT_DRAFT.interests).toEqual([])
    expect(loadDraft(null).interests).toEqual([])
  })
})

describe('saveDraft', () => {
  it('returns false when there is no storage', () => {
    expect(saveDraft(null, draft)).toBe(false)
  })

  it('returns false and does not throw when writing fails', () => {
    expect(saveDraft(blockedStorage(), draft)).toBe(false)
  })

  it('returns true when the draft is saved', () => {
    expect(saveDraft(window.sessionStorage, draft)).toBe(true)
    expect(window.sessionStorage.getItem(DRAFT_KEY)).not.toBeNull()
  })
})

describe('clearDraft', () => {
  it('removes the stored draft', () => {
    saveDraft(window.sessionStorage, draft)
    clearDraft(window.sessionStorage)
    expect(window.sessionStorage.getItem(DRAFT_KEY)).toBeNull()
  })

  it('does nothing without storage, and does not throw when storage is blocked', () => {
    expect(() => clearDraft(null)).not.toThrow()
    expect(() => clearDraft(blockedStorage())).not.toThrow()
  })
})

describe('submitted flag', () => {
  it('is false by default', () => {
    expect(hasSubmitted(window.sessionStorage)).toBe(false)
  })

  it('is true after markSubmitted, and is stored as "1"', () => {
    expect(markSubmitted(window.sessionStorage)).toBe(true)
    expect(hasSubmitted(window.sessionStorage)).toBe(true)
    expect(window.sessionStorage.getItem(SUBMITTED_KEY)).toBe('1')
  })

  it('is false for any value other than "1"', () => {
    window.sessionStorage.setItem(SUBMITTED_KEY, 'yes')
    expect(hasSubmitted(window.sessionStorage)).toBe(false)
  })

  it('clearSubmitted removes the flag', () => {
    markSubmitted(window.sessionStorage)
    clearSubmitted(window.sessionStorage)
    expect(hasSubmitted(window.sessionStorage)).toBe(false)
  })

  it('works when storage throws, and without storage', () => {
    expect(markSubmitted(blockedStorage())).toBe(false)
    expect(hasSubmitted(blockedStorage())).toBe(false)
    expect(() => clearSubmitted(blockedStorage())).not.toThrow()
    expect(markSubmitted(null)).toBe(false)
    expect(hasSubmitted(null)).toBe(false)
    expect(() => clearSubmitted(null)).not.toThrow()
  })
})
