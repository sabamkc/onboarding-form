import { describe, expect, it } from 'vitest'
import {
  validateBudget,
  validateContactMethod,
  validateDateOfBirth,
  validateEmail,
  validateIdDocument,
  validateLanguage,
  validateName,
  validatePhone,
  validateTerms,
} from './validation'

const TODAY = '2026-12-13'

/** Asserts that the result is an error message beginning with the field's name. */
function expectErrorFor(result: string | undefined, field: string): void {
  expect(result, `expected an error for ${field}`).toBeDefined()
  expect(result).toMatch(new RegExp(`^${field}`))
}

function file(bytes: number, type: string, name = 'document'): File {
  return new File([new Uint8Array(bytes)], name, { type })
}

const MB = 1024 * 1024

describe('validateName', () => {
  it('rejects an empty name', () => {
    expectErrorFor(validateName(''), 'Full name')
  })

  it('rejects a one-letter name', () => {
    expectErrorFor(validateName('A'), 'Full name')
  })

  it('accepts a two-letter name', () => {
    expect(validateName('Al')).toBeUndefined()
  })

  it('rejects 101 characters and accepts 100', () => {
    expectErrorFor(validateName('a'.repeat(101)), 'Full name')
    expect(validateName('a'.repeat(100))).toBeUndefined()
  })

  it('accepts apostrophes and accents', () => {
    expect(validateName("O'Brien")).toBeUndefined()
    expect(validateName('José')).toBeUndefined()
  })

  it('rejects digits', () => {
    expectErrorFor(validateName('Ana 123'), 'Full name')
  })

  it('rejects a name with no letters', () => {
    expectErrorFor(validateName('--'), 'Full name')
  })
})

describe('validateEmail', () => {
  it('rejects an empty email', () => {
    expectErrorFor(validateEmail(''), 'Email')
  })

  it('rejects an email with no dot in the domain', () => {
    expectErrorFor(validateEmail('a@b'), 'Email')
  })

  it('accepts a minimal valid email', () => {
    expect(validateEmail('a@b.co')).toBeUndefined()
  })

  it('rejects an email with a space', () => {
    expectErrorFor(validateEmail('a b@c.de'), 'Email')
  })

  it('rejects an email with two @ signs', () => {
    expectErrorFor(validateEmail('a@@b.co'), 'Email')
  })
})

describe('validatePhone', () => {
  it('is required when the contact method is phone', () => {
    expectErrorFor(validatePhone('', 'phone'), 'Phone')
  })

  it('is optional for other contact methods', () => {
    expect(validatePhone('', 'email')).toBeUndefined()
  })

  it('accepts an international number with 12 digits', () => {
    expect(validatePhone('+44 20 7946 0958', 'phone')).toBeUndefined()
  })

  it('rejects a number with 3 digits', () => {
    expectErrorFor(validatePhone('123', 'phone'), 'Phone')
  })

  it('rejects a number with 16 digits', () => {
    expectErrorFor(validatePhone('1234567890123456', 'phone'), 'Phone')
  })

  it('rejects a plus sign that is not at the start', () => {
    expectErrorFor(validatePhone('44+ 20 7946 0958', 'phone'), 'Phone')
  })
})

describe('validateDateOfBirth', () => {
  it('is required', () => {
    expectErrorFor(validateDateOfBirth('', TODAY), 'Date of birth')
  })

  it('rejects a date that does not exist', () => {
    expectErrorFor(validateDateOfBirth('2008-02-30', TODAY), 'Date of birth')
  })

  it('rejects a date in the future', () => {
    expectErrorFor(validateDateOfBirth('2026-12-14', TODAY), 'Date of birth')
  })

  it('accepts someone turning 18 today and rejects someone turning 18 tomorrow', () => {
    expect(validateDateOfBirth('2008-12-13', TODAY)).toBeUndefined()
    expectErrorFor(validateDateOfBirth('2008-12-14', TODAY), 'Date of birth')
  })

  it('counts a 29 February birthday as 18 on 1 March in a year without 29 February', () => {
    expectErrorFor(validateDateOfBirth('2008-02-29', '2026-02-28'), 'Date of birth')
    expect(validateDateOfBirth('2008-02-29', '2026-03-01')).toBeUndefined()
  })

  it('throws when today is not a date, because that is a bug in the caller', () => {
    expect(() => validateDateOfBirth('2008-12-13', 'not a date')).toThrow(RangeError)
  })
})

describe('validateContactMethod', () => {
  it('is required', () => {
    expectErrorFor(validateContactMethod(''), 'Contact method')
  })

  it('accepts post', () => {
    expect(validateContactMethod('post')).toBeUndefined()
  })

  it('rejects an option that is not offered', () => {
    expectErrorFor(validateContactMethod('sms'), 'Contact method')
  })
})

describe('validateLanguage', () => {
  it('is required', () => {
    expectErrorFor(validateLanguage(''), 'Language')
  })

  it('accepts French', () => {
    expect(validateLanguage('fr')).toBeUndefined()
  })

  it('rejects a language that is not offered', () => {
    expectErrorFor(validateLanguage('it'), 'Language')
  })
})

describe('validateBudget', () => {
  it('accepts the ends of the range and the default', () => {
    expect(validateBudget(0)).toBeUndefined()
    expect(validateBudget(100)).toBeUndefined()
    expect(validateBudget(1000)).toBeUndefined()
  })

  it('rejects a value above the range', () => {
    expectErrorFor(validateBudget(1010), 'Budget')
  })

  it('rejects a value that is not a step of 10', () => {
    expectErrorFor(validateBudget(15), 'Budget')
  })

  it('rejects a negative value', () => {
    expectErrorFor(validateBudget(-10), 'Budget')
  })

  it('rejects a value that is not a whole number', () => {
    expectErrorFor(validateBudget(Number.NaN), 'Budget')
  })
})

describe('validateIdDocument', () => {
  it('is required', () => {
    expectErrorFor(validateIdDocument(null), 'ID document')
  })

  it('accepts a PDF', () => {
    expect(validateIdDocument(file(10, 'application/pdf'))).toBeUndefined()
  })

  it('accepts a JPEG and a PNG', () => {
    expect(validateIdDocument(file(10, 'image/jpeg'))).toBeUndefined()
    expect(validateIdDocument(file(10, 'image/png'))).toBeUndefined()
  })

  it('rejects a GIF', () => {
    expectErrorFor(validateIdDocument(file(10, 'image/gif')), 'ID document')
  })

  it('accepts exactly 5 MB and rejects one byte more', () => {
    expect(validateIdDocument(file(5 * MB, 'application/pdf'))).toBeUndefined()
    expectErrorFor(validateIdDocument(file(5 * MB + 1, 'application/pdf')), 'ID document')
  })
})

describe('validateTerms', () => {
  it('rejects unchecked terms', () => {
    expectErrorFor(validateTerms(false), 'Terms')
  })

  it('accepts checked terms', () => {
    expect(validateTerms(true)).toBeUndefined()
  })
})

describe('review focus', () => {
  it('accepts apostrophes, accents, spaces and a plus sign', () => {
    expect(validateName("O'Brien")).toBeUndefined()
    expect(validateName('José Ana')).toBeUndefined()
    expect(validatePhone('+44 20 7946 0958', 'phone')).toBeUndefined()
  })
})
