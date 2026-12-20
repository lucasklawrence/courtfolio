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
