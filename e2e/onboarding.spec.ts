import { expect, test } from '@playwright/test'
import {
  APP,
  ID_DOCUMENT,
  choosePreferences,
  completeFlowToReview,
  cspViolations,
  fillAboutYou,
  recordCspViolations,
  submitFromReview,
  tabTo,
} from './helpers'

test('completes the whole flow', async ({ page }) => {
  await recordCspViolations(page)

  await completeFlowToReview(page)
  await submitFromReview(page)

  await expect(page).toHaveURL(/\/onboarding-form\/success$/)
  await expect(
    page.getByRole('heading', { level: 1, name: 'Your onboarding is complete' }),
  ).toBeVisible()
  await expect(page.getByText('Nothing was sent anywhere.')).toBeVisible()
  expect(await cspViolations(page)).toEqual([])
})

test('keeps answers after a reload', async ({ page }) => {
  await page.goto(APP)
  await fillAboutYou(page)

  await page.reload()
  await expect(page.getByLabel(/^Full name/)).toHaveValue('Jane Doe')

  await page.getByRole('button', { name: 'Next' }).click()
  await choosePreferences(page)
  await page.getByRole('button', { name: 'Next' }).click()
  await page.locator('#idDocument').setInputFiles(ID_DOCUMENT)
  await expect(page.getByText(ID_DOCUMENT.name)).toBeVisible()

  // The file is not kept across a reload, and the page says so.
  await page.reload()
  await expect(page.getByText('After a page refresh, upload your ID document again.')).toBeVisible()
  await expect(page.getByText(ID_DOCUMENT.name)).toHaveCount(0)
})

test('serves a deep link directly', async ({ page }) => {
  await recordCspViolations(page)

  await page.goto(`${APP}preferences`)

  await expect(page.getByRole('heading', { level: 1, name: 'Preferences' })).toBeVisible()
  expect(await cspViolations(page)).toEqual([])
})

// On macOS, Safari's default is to leave buttons, radios, checkboxes and sliders out of the Tab
// order (Option+Tab reaches them). Playwright's WebKit behaves the same, so Tab alone cannot
// finish this journey there. Chromium and Firefox run it; check Safari by hand with Option+Tab.
test('completes the flow with the keyboard only', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'WebKit leaves buttons and radios out of the Tab order')

  await page.goto(APP)

  // About you: Tab between fields, type the answers, then Enter on Next.
  await tabTo(page, 'full-name')
  await page.keyboard.type('Jane Doe')
  await tabTo(page, 'email')
  await page.keyboard.type('jane@example.com')
  await tabTo(page, 'date-of-birth')
  await page.keyboard.type('05011990')
  await tabTo(page, 'Next')
  await page.keyboard.press('Enter')

  // Preferences: Space checks the radio, typing picks the language, Enter on Next.
  await expect(page.getByRole('heading', { level: 1, name: 'Preferences' })).toBeVisible()
  await tabTo(page, 'contact-method-0')
  await page.keyboard.press('Space')
  await tabTo(page, 'language')
  await page.keyboard.type('English')
  await tabTo(page, 'Next')
  await page.keyboard.press('Enter')

  // Documents: Enter on the file input opens the file chooser.
  await expect(page.getByRole('heading', { level: 1, name: 'Documents' })).toBeVisible()
  await tabTo(page, 'idDocument')
  const chooser = page.waitForEvent('filechooser')
  await page.keyboard.press('Enter')
  await (await chooser).setFiles(ID_DOCUMENT)
  await tabTo(page, 'Next')
  await page.keyboard.press('Enter')

  // Review: Space ticks the terms, then Enter on Submit and Enter on Submit in the dialog.
  await expect(page.getByRole('heading', { level: 1, name: 'Review your details' })).toBeVisible()
  await tabTo(page, 'termsAccepted')
  await page.keyboard.press('Space')
  await tabTo(page, 'Submit')
  await page.keyboard.press('Enter')
  await tabTo(page, 'Submit')
  await page.keyboard.press('Enter')

  await expect(
    page.getByRole('heading', { level: 1, name: 'Your onboarding is complete' }),
  ).toBeVisible()
})
