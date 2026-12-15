import { expect, type Page } from '@playwright/test'

/** The app's path on the deployed site, and in the preview server. */
export const APP = '/onboarding-form/'

/** A small file for the ID step. The app checks its type and size, not its contents. */
export const ID_DOCUMENT = {
  name: 'passport.pdf',
  mimeType: 'application/pdf',
  buffer: Buffer.from('%PDF-1.4 test document'),
}

declare global {
  interface Window {
    cspViolations?: string[]
  }
}

/** Records every Content Security Policy violation on the page. Call it before the first goto. */
export async function recordCspViolations(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.cspViolations = []
    document.addEventListener('securitypolicyviolation', (event) => {
      window.cspViolations?.push(`${event.violatedDirective} blocked ${event.blockedURI}`)
    })
  })
}

export async function cspViolations(page: Page): Promise<string[]> {
  return page.evaluate(() => window.cspViolations ?? [])
}

/** The id of the focused element, or its text when it has no id. */
async function focusedName(page: Page): Promise<string> {
  return page.evaluate(() => {
    const element = document.activeElement
    if (element === null) return ''
    if (element.id !== '') return element.id
    return element.textContent?.trim() ?? ''
  })
}

/** Presses Tab until the element with this id, or this text, has focus. */
export async function tabTo(page: Page, name: string): Promise<void> {
  for (let press = 0; press < 60; press++) {
    if ((await focusedName(page)) === name) return
    await page.keyboard.press('Tab')
  }
  throw new Error(`Focus did not reach "${name}" after 60 Tab presses`)
}

// Required fields get " (required)" added to their accessible name, so the labels match by prefix.
export async function fillAboutYou(page: Page): Promise<void> {
  await page.getByLabel(/^Full name/).fill('Jane Doe')
  await page.getByLabel(/^Email/).fill('jane@example.com')
  await page.getByLabel(/^Date of birth/).fill('1990-05-01')
}

export async function choosePreferences(page: Page): Promise<void> {
  await page.getByRole('radio', { name: 'Email', exact: true }).check()
  await page.getByLabel(/^Preferred language/).selectOption('en')
}

/** Fills the flow from a fresh start up to the Review step. */
export async function completeFlowToReview(page: Page): Promise<void> {
  await page.goto(APP)
  await fillAboutYou(page)
  await page.getByRole('button', { name: 'Next' }).click()
  await choosePreferences(page)
  await page.getByRole('button', { name: 'Next' }).click()
  await page.locator('#idDocument').setInputFiles(ID_DOCUMENT)
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Review your details' })).toBeVisible()
}

/** Ticks the terms, then confirms the submission in the dialog. */
export async function submitFromReview(page: Page): Promise<void> {
  await page.getByRole('checkbox', { name: /I agree/ }).check()
  await page.getByRole('button', { name: 'Submit', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Submit', exact: true }).click()
}
