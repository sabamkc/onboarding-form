/** The path for each page. Success is not a step, so it is not in STEP_ORDER. */
export const ROUTE_PATHS = {
  about: '/about',
  preferences: '/preferences',
  documents: '/documents',
  review: '/review',
  success: '/success',
} as const

export type RouteName = keyof typeof ROUTE_PATHS

/** Unknown paths go here. */
export const DEFAULT_PATH = ROUTE_PATHS.about

/** The four steps, in the order the user goes through them. */
export const STEP_ORDER: RouteName[] = ['about', 'preferences', 'documents', 'review']

/**
 * The router's basename is the Vite base path without its trailing slash.
 * '/onboarding-form/' becomes '/onboarding-form', and '/' becomes ''.
 */
export function routerBasename(baseUrl: string): string {
  return baseUrl.replace(/\/$/, '')
}
