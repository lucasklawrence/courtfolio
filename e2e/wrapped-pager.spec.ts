import { expect, test } from '@playwright/test'

import { ADMIN_BASE_URL, signInAsE2eAdmin, waitForHydration } from './helpers/admin'

/**
 * The Wrapped story pager on a phone (#529).
 *
 * Runs in `mobile-webkit` against the admin server: the e2e admin stub plus
 * the in-memory Supabase fake, whose `wrapped_years` row is the synthetic
 * fixture. Only reads.
 */

test.use({ baseURL: ADMIN_BASE_URL })
test.describe.configure({ timeout: 120_000 })

const PAGE = '/wrapped/2026'
const PAGER = '[data-testid="wrapped-pager"]'

test('a signed-out visit is sent to the login, set to come back', async ({ page }) => {
  await page.goto(PAGE)
  await expect(page).toHaveURL(/\/admin\/login\?next=%2Fwrapped%2F2026$/)
  await expect(page.getByRole('button', { name: 'Send magic link' })).toBeVisible()
  await expect(page.getByRole('main')).toHaveCount(1)
})

test.describe('signed in', () => {
  test.beforeEach(async ({ context }) => {
    await signInAsE2eAdmin(context)
  })

  test('pages from the intro through to the outro', async ({ page }) => {
    const response = await page.goto(PAGE)
    expect(response?.status()).toBe(200)
    await waitForHydration(page, PAGER)

    const slide = page.getByTestId('wrapped-slide')
    // Skin-agnostic: every skin draws the year on its intro, each in its own words.
    await expect(slide).toHaveAttribute('data-slide-kind', 'intro')
    await expect(slide).toContainText('2026')

    const next = page.getByRole('button', { name: 'Next slide' })
    const kinds = new Set<string>()
    for (let i = 0; i < 80; i++) {
      const kind = await slide.getAttribute('data-slide-kind')
      kinds.add(kind ?? '')
      if (kind === 'outro') break
      await next.click()
      await expect(slide).toHaveAttribute('data-slide-index', String(i + 1))
    }
    await expect(slide).toHaveAttribute('data-slide-kind', 'outro')
    await expect(next).toHaveAttribute('aria-disabled', 'true')
    // A tap past the end is a no-op, not a crash or a wrap-around.
    // (`force`: Playwright won't click an aria-disabled control otherwise.)
    await next.click({ force: true })
    await expect(slide).toHaveAttribute('data-slide-kind', 'outro')
    // The fixture exercises most of the slide model on the way through.
    for (const kind of ['chapter', 'big-number', 'ranking', 'map', 'timeline', 'series']) {
      expect(kinds, `no ${kind} slide on the way to the outro`).toContain(kind)
    }

    await page.getByRole('button', { name: 'Previous slide' }).click()
    await expect(slide).not.toHaveAttribute('data-slide-kind', 'outro')
  })

  test('opens at a deep-linked slide', async ({ page }) => {
    await page.goto(`${PAGE}#slide-3`)
    await waitForHydration(page, PAGER)
    await expect(page.getByTestId('wrapped-slide')).toHaveAttribute('data-slide-index', '2')
  })

  test('swiping left moves on', async ({ page }) => {
    await page.goto(PAGE)
    await waitForHydration(page, PAGER)
    const slide = page.getByTestId('wrapped-slide')
    await page.mouse.move(300, 400)
    await page.mouse.down()
    await page.mouse.move(80, 410, { steps: 5 })
    await page.mouse.up()
    await expect(slide).toHaveAttribute('data-slide-index', '1')

    // The swipe ended off the button it started on, so no click consumed its
    // flag; a keyboard press must still count.
    await page.getByRole('button', { name: 'Next slide' }).focus()
    await page.keyboard.press('Enter')
    await expect(slide).toHaveAttribute('data-slide-index', '2')
  })

  // A real tap, so Playwright fails if anything a skin draws covers the tap
  // zone (it checks the button is what receives the click).
  for (const skin of ['court', 'keynote', 'openworld']) {
    test(`taps move through the ${skin} skin`, async ({ page }) => {
      await page.goto(`${PAGE}?skin=${skin}`)
      await waitForHydration(page, PAGER)
      const slide = page.getByTestId('wrapped-slide')
      for (let i = 1; i <= 3; i++) {
        await page.getByRole('button', { name: 'Next slide' }).click()
        await expect(slide).toHaveAttribute('data-slide-index', String(i))
      }
      await page.getByRole('button', { name: 'Previous slide' }).click()
      await expect(slide).toHaveAttribute('data-slide-index', '2')
    })
  }

  test('a year with no file is a 404', async ({ page }) => {
    const response = await page.goto('/wrapped/2025')
    expect(response?.status()).toBe(404)
  })
})
