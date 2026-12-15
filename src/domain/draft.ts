// The onboarding draft: what the form keeps, its defaults, and the checks for a draft read
// back from storage. A stored draft is untrusted, because anyone can edit it in the
// browser's developer tools, so every field is checked.

export type ContactMethod = 'email' | 'phone' | 'post'
export type Language = 'en' | 'fr' | 'de' | 'es'

/** The budget slider's range and step, in US dollars. */
export const BUDGET_MIN = 0
export const BUDGET_MAX = 1000
export const BUDGET_STEP = 10
export const BUDGET_DEFAULT = 100

export interface OnboardingDraft {
  fullName: string
  email: string
  phone: string
  dateOfBirth: string
  contactMethod: '' | ContactMethod
  interests: string[]
  tools: string[]
  language: '' | Language
  budget: number
  notifications: boolean
  termsAccepted: boolean
}

export const DEFAULT_DRAFT: OnboardingDraft = {
  fullName: '',
  email: '',
  phone: '',
  dateOfBirth: '',
  contactMethod: '',
  interests: [],
  tools: [],
  language: '',
  budget: BUDGET_DEFAULT,
  notifications: false,
  termsAccepted: false,
}

const CONTACT_METHODS: readonly ContactMethod[] = ['email', 'phone', 'post']
const LANGUAGES: readonly Language[] = ['en', 'fr', 'de', 'es']

export function isContactMethod(value: string): value is ContactMethod {
  return CONTACT_METHODS.some((method) => method === value)
}

export function isLanguage(value: string): value is Language {
  return LANGUAGES.some((language) => language === value)
}

/** A whole number from BUDGET_MIN to BUDGET_MAX, in steps of BUDGET_STEP. */
export function isValidBudget(value: number): boolean {
  return (
    Number.isInteger(value) &&
    value >= BUDGET_MIN &&
    value <= BUDGET_MAX &&
    value % BUDGET_STEP === 0
  )
}

/** Narrows an unknown object to one that has the key. */
function hasKey<K extends string>(value: object, key: K): value is Record<K, unknown> {
  return key in value
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

/** Checks that a value has every field of a draft, with the right type and allowed values. */
export function isOnboardingDraft(value: unknown): value is OnboardingDraft {
  if (typeof value !== 'object' || value === null) return false
  return (
    hasKey(value, 'fullName') &&
    typeof value.fullName === 'string' &&
    hasKey(value, 'email') &&
    typeof value.email === 'string' &&
    hasKey(value, 'phone') &&
    typeof value.phone === 'string' &&
    hasKey(value, 'dateOfBirth') &&
    typeof value.dateOfBirth === 'string' &&
    hasKey(value, 'contactMethod') &&
    (value.contactMethod === '' ||
      (typeof value.contactMethod === 'string' && isContactMethod(value.contactMethod))) &&
    hasKey(value, 'interests') &&
    isStringArray(value.interests) &&
    hasKey(value, 'tools') &&
    isStringArray(value.tools) &&
    hasKey(value, 'language') &&
    (value.language === '' || (typeof value.language === 'string' && isLanguage(value.language))) &&
    hasKey(value, 'budget') &&
    typeof value.budget === 'number' &&
    isValidBudget(value.budget) &&
    hasKey(value, 'notifications') &&
    typeof value.notifications === 'boolean' &&
    hasKey(value, 'termsAccepted') &&
    typeof value.termsAccepted === 'boolean'
  )
}
