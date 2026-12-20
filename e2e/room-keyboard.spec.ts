import { expect, test } from '@playwright/test'
import { waitForHydration } from './helpers/admin'

test('arrow keys move focus with the pennant even when the collection changes', async ({
  page,
}) => {
  await page.goto('/banners')
  await waitForHydration(page, '[data-room="rafters"] button[aria-pressed]')
  const first = page.getByRole('button', { name: /DCSA Summer League/ })
  const next = page.getByRole('button', { name: /KBL Season 5/ })
  await first.focus()
  await page.keyboard.press('ArrowRight')
  await expect(next).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(next).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('ArrowDown')
  const promoted = page.getByRole('button', { name: /Promoted to Senior Software Engineer/ })
  await expect(promoted).toBeFocused()
  await expect(promoted).toHaveAttribute('aria-pressed', 'true')
})

test('Lucas stands under the outer pennants on a short rail', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 780 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/banners')
  await waitForHydration(page, '[data-room="rafters"] button[aria-pressed]')
  await page.getByRole('button', { name: 'Fantasy', exact: true }).click()
  const flags = page.getByRole('group', { name: 'Fantasy banners' }).getByRole('button')
  for (const flag of [flags.first(), flags.last()]) {
    await flag.click()
    await expect(flag).toHaveAttribute('aria-pressed', 'true')
    const pennant = await flag.boundingBox()
    const player = await page.locator('[data-pose="trophy"]').boundingBox()
    if (!pennant || !player) throw new Error('Expected the selected pennant and player')
    const feet = player.x + player.width / 2
    expect(feet).toBeGreaterThan(pennant.x)
    expect(feet).toBeLessThan(pennant.x + pennant.width)
  }
})

test('room shortcuts leave navigation links alone and still work from the caption', async ({
  page,
}) => {
  await page.goto('/banners')
  await waitForHydration(page, '[data-room="rafters"] button[aria-pressed]')
  const caption = page.getByRole('status')
  await page.getByRole('link', { name: /Home Court/i }).focus()
  await page.keyboard.press('ArrowRight')
  await page.getByRole('link', { name: /Locker Room/i }).focus()
  await page.keyboard.press('s')
  await expect(caption).toContainText('DCSA Summer League')
  const next = page.getByRole('button', { name: 'Next banner' })
  await next.focus()
  await page.keyboard.press('d')
  await expect(caption).toContainText('KBL Season 5')
  await expect(next).toBeFocused()
})
