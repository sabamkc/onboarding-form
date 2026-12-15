/** Field name -> message. A missing or undefined entry means the field is valid. */
export type FieldErrors = Partial<Record<string, string>>

/** The largest ID document the form accepts: 5 MB. */
export const MAX_ID_BYTES = 5 * 1024 * 1024

const CONTACT_METHODS: readonly string[] = ['email', 'phone', 'post']
const LANGUAGES: readonly string[] = ['en', 'fr', 'de', 'es']
const ID_TYPES: readonly string[] = ['application/pdf', 'image/jpeg', 'image/png']

/** Letters, marks (for accents written as separate characters), spaces, apostrophes and hyphens. */
const NAME_CHARACTERS = /^[\p{L}\p{M}' ’-]+$/u
const LETTER = /\p{L}/u
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
/** An optional leading +, then digits, spaces, hyphens and parentheses. */
const PHONE_CHARACTERS = /^\+?[\d\s()-]+$/
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/

interface CalendarDate {
  year: number
  month: number
  day: number
}

/** Parses YYYY-MM-DD. Returns undefined for a malformed or non-existent date, such as 2026-02-30. */
function parseIsoDate(value: string): CalendarDate | undefined {
  const match = ISO_DATE.exec(value)
  if (!match) return undefined
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  // Date.UTC rolls an impossible date over to the next month, so the round trip catches it.
  const date = new Date(Date.UTC(year, month - 1, day))
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return undefined
  }
  return { year, month, day }
}

function utcTime(date: CalendarDate): number {
  return Date.UTC(date.year, date.month - 1, date.day)
}

/** The time at which someone born on this date turns 18. */
function eighteenthBirthday(dob: CalendarDate): number {
  const year = dob.year + 18
  // A 29 February birthday falls on 1 March in the 18th year. That year is never a leap
  // year: a leap day needs a year divisible by 4, and adding 18 leaves a remainder of 2.
  if (dob.month === 2 && dob.day === 29) {
    return Date.UTC(year, 2, 1)
  }
  return Date.UTC(year, dob.month - 1, dob.day)
}

/** Returns a message naming the full name field, or undefined when the name is valid. */
export function validateName(value: string): string | undefined {
  const name = value.trim()
  if (name === '') return 'Full name is required.'
  const length = [...name].length
  if (length < 2 || length > 100) return 'Full name must be 2 to 100 characters.'
  if (!NAME_CHARACTERS.test(name)) {
    return 'Full name can only contain letters, spaces, apostrophes and hyphens.'
  }
  if (!LETTER.test(name)) return 'Full name must include at least one letter.'
  return undefined
}

/** Returns a message naming the email field, or undefined when the email looks valid. */
export function validateEmail(value: string): string | undefined {
  const email = value.trim()
  if (email === '') return 'Email is required.'
  if (!EMAIL.test(email)) return 'Email must look like name@example.com, with no spaces.'
  return undefined
}

/**
 * Phone is required only when the contact method is phone. When a phone is entered,
 * its format is checked whatever the contact method is.
 */
export function validatePhone(value: string, contactMethod: string): string | undefined {
  const phone = value.trim()
  if (phone === '') {
    return contactMethod === 'phone' ? 'Phone is required when contact method is phone.' : undefined
  }
  if (!PHONE_CHARACTERS.test(phone)) {
    return 'Phone can only contain digits, spaces, hyphens, parentheses and a leading +.'
  }
  const digits = phone.replace(/\D/g, '').length
  if (digits < 7 || digits > 15) return 'Phone must have 7 to 15 digits.'
  return undefined
}

/**
 * Both dates are YYYY-MM-DD. They are compared as calendar dates, so the boundary
 * cases are exact. A caller that passes a malformed today gets a RangeError, because
 * that is a bug in the app and not a mistake the user made.
 */
export function validateDateOfBirth(value: string, today: string): string | undefined {
  if (value === '') return 'Date of birth is required.'
  const dob = parseIsoDate(value)
  if (!dob) return 'Date of birth must be a real date.'
  const now = parseIsoDate(today)
  if (!now) throw new RangeError(`today must be a YYYY-MM-DD date, got "${today}"`)
  if (utcTime(dob) > utcTime(now)) return 'Date of birth cannot be in the future.'
  if (utcTime(now) < eighteenthBirthday(dob)) {
    return 'Date of birth must mean you are 18 or older.'
  }
  return undefined
}

export function validateContactMethod(value: string): string | undefined {
  if (value === '') return 'Contact method is required.'
  return CONTACT_METHODS.includes(value)
    ? undefined
    : 'Contact method must be email, phone or post.'
}

export function validateLanguage(value: string): string | undefined {
  if (value === '') return 'Language is required.'
  return LANGUAGES.includes(value)
    ? undefined
    : 'Language must be English, French, German or Spanish.'
}

/** A whole number from 0 to 1000 in steps of 10. */
export function validateBudget(value: number): string | undefined {
  const valid = Number.isInteger(value) && value >= 0 && value <= 1000 && value % 10 === 0
  return valid ? undefined : 'Budget must be a whole number from 0 to 1000, in steps of 10.'
}

/**
 * Checks the file's type and size in the browser. The file is never uploaded, and the
 * rules are checked here only so the user gets feedback before they submit.
 */
export function validateIdDocument(file: File | null): string | undefined {
  if (file === null) return 'ID document is required.'
  if (!ID_TYPES.includes(file.type)) return 'ID document must be a PDF, JPEG or PNG file.'
  if (file.size > MAX_ID_BYTES) return 'ID document must be 5 MB or smaller.'
  return undefined
}

export function validateTerms(accepted: boolean): string | undefined {
  return accepted ? undefined : 'Terms must be accepted before you submit.'
}
