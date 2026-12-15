import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { APP, completeFlowToReview, fillAboutYou, submitFromReview } from './helpers'

interface PageCase {
  heading: string
  reach: (page: Page) => Promise<void>
}

const PAGES: PageCase[] = [
  {
    heading: 'About you',
    reach: async (page) => {
      await page.goto(APP)
    },
  },
  {
    heading: 'Preferences',
    reach: async (page) => {
      await page.goto(APP)
      await fillAboutYou(page)
      await page.getByRole('button', { name: 'Next' }).click()
    },
  },
  {
    heading: 'Documents',
    reach: async (page) => {
      await page.goto(`${APP}documents`)
    },
  },
  {
    heading: 'Review your details',
    reach: async (page) => {
      await completeFlowToReview(page)
    },
  },
  {
    heading: 'Your onboarding is complete',
    reach: async (page) => {
      await completeFlowToReview(page)
      await submitFromReview(page)
    },
  },
]

for (const { heading, reach } of PAGES) {
  test(`${heading} has no axe violations, with colour contrast checked`, async ({ page }) => {
    await reach(page)
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()

    const results = await new AxeBuilder({ page }).analyze()

    expect(results.violations).toEqual([])
  })
}
