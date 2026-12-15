import { describe, expect, it } from 'vitest'
import {
  DEFAULT_DRAFT,
  isContactMethod,
  isLanguage,
  isOnboardingDraft,
  isValidBudget,
} from './draft'

const completeDraft: Record<string, unknown> = {
  fullName: 'Jane Doe',
  email: 'jane@example.com',
  phone: '+44 20 7946 0958',
  dateOfBirth: '1990-05-01',
  contactMethod: 'phone',
  interests: ['design'],
  tools: ['figma'],
  language: 'fr',
  budget: 250,
  notifications: true,
  termsAccepted: true,
}

describe('DEFAULT_DRAFT', () => {
  it('starts with budget 100, notifications off, and everything else empty', () => {
    expect(DEFAULT_DRAFT).toEqual({
      fullName: '',
      email: '',
      phone: '',
      dateOfBirth: '',
      contactMethod: '',
      interests: [],
      tools: [],
      language: '',
      budget: 100,
      notifications: false,
      termsAccepted: false,
    })
  })
})

describe('isOnboardingDraft', () => {
  it('accepts the defaults', () => {
    expect(isOnboardingDraft(DEFAULT_DRAFT)).toBe(true)
  })

  it('accepts a complete draft', () => {
    expect(isOnboardingDraft(completeDraft)).toBe(true)
  })

  it('rejects a draft with a missing field', () => {
    const draft = { ...completeDraft }
    delete draft.termsAccepted
    expect(isOnboardingDraft(draft)).toBe(false)
  })

  it.each([
    { fullName: 42 },
    { email: null },
    { phone: undefined },
    { dateOfBirth: 19900101 },
    { contactMethod: 'sms' },
    { contactMethod: 1 },
    { language: 'it' },
    { interests: 'design' },
    { interests: [1] },
    { tools: ['figma', null] },
    { budget: '100' },
    { budget: 15 },
    { budget: 1010 },
    { notifications: 'yes' },
    { termsAccepted: 1 },
  ])('rejects a draft with a bad value: %j', (change) => {
    expect(isOnboardingDraft({ ...completeDraft, ...change })).toBe(false)
  })

  it.each([null, undefined, 'draft', 42, []])('rejects %j, which is not a draft', (value) => {
    expect(isOnboardingDraft(value)).toBe(false)
  })
})

describe('option guards', () => {
  it('accepts the three contact methods and nothing else', () => {
    expect(isContactMethod('email')).toBe(true)
    expect(isContactMethod('phone')).toBe(true)
    expect(isContactMethod('post')).toBe(true)
    expect(isContactMethod('sms')).toBe(false)
    expect(isContactMethod('')).toBe(false)
  })

  it('accepts the four languages and nothing else', () => {
    expect(isLanguage('en')).toBe(true)
    expect(isLanguage('fr')).toBe(true)
    expect(isLanguage('de')).toBe(true)
    expect(isLanguage('es')).toBe(true)
    expect(isLanguage('it')).toBe(false)
    expect(isLanguage('')).toBe(false)
  })

  it('accepts whole numbers from 0 to 1000 in steps of 10', () => {
    expect(isValidBudget(0)).toBe(true)
    expect(isValidBudget(10)).toBe(true)
    expect(isValidBudget(100)).toBe(true)
    expect(isValidBudget(1000)).toBe(true)
  })

  it('rejects budgets off the step, out of range, or not whole', () => {
    expect(isValidBudget(15)).toBe(false)
    expect(isValidBudget(1010)).toBe(false)
    expect(isValidBudget(-10)).toBe(false)
    expect(isValidBudget(1.5)).toBe(false)
    expect(isValidBudget(Number.NaN)).toBe(false)
  })
})
