import { describe, expect, it } from 'vitest'
import { DEFAULT_PATH, ROUTE_PATHS, STEP_ORDER, routerBasename } from './routes'

describe('routes', () => {
  it('routerBasename removes the trailing slash', () => {
    expect(routerBasename('/onboarding-form/')).toBe('/onboarding-form')
  })

  it('routerBasename returns an empty string for the root', () => {
    expect(routerBasename('/')).toBe('')
  })

  it('STEP_ORDER lists the four steps in order', () => {
    expect(STEP_ORDER).toEqual(['about', 'preferences', 'documents', 'review'])
  })

  it('maps each route to its path, and About is the default', () => {
    expect(ROUTE_PATHS).toEqual({
      about: '/about',
      preferences: '/preferences',
      documents: '/documents',
      review: '/review',
      success: '/success',
    })
    expect(DEFAULT_PATH).toBe('/about')
  })
})
