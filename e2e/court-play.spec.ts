import { expect, test, type Locator } from '@playwright/test'
import { waitForHydration } from './helpers/admin'

async function feet(actor: Locator) {
  return actor.evaluate(el => {
    const box = el.getBoundingClientRect()
    return { x: Math.round(box.left + box.width / 2), y: Math.round(box.bottom) }
  })
}

test('Zoë crosses the desk, naps on the other chair and returns without blocking the links', async ({
  page,
}) => {
  await page.goto('/contact')
  const cat = page.getByRole('button', { name: 'Pet Zoë', exact: true })
  const lastLink = page.getByRole('button', { name: 'Scouting Report', exact: true })
  await expect(cat.locator('svg')).toHaveAttribute('data-paused', 'false')
  const left = await feet(cat)
  await expect(cat).toBeInViewport()
  const above = await lastLink.boundingBox()
  if (!above) throw Error('Missing office links')
  await expect(cat).toHaveAttribute('data-spot', 'window')
  await page.getByRole('button', { name: 'Pause Zoë’s walk' }).click()
  await expect(cat.locator('svg')).toHaveAttribute('data-paused', 'true')
  await page.getByRole('button', { name: 'Resume Zoë’s walk' }).click()
  // Let the real browser play both arcs and measure the resulting paw positions.
  await expect(cat).toHaveAttribute('data-spot', 'desk', { timeout: 9000 })
  await expect(cat).toHaveAttribute('data-action', 'sit')
  const center = await feet(cat)
  expect(center.y).toBeLessThan(left.y)
  expect(center.x).toBeGreaterThan(left.x)
  expect((await cat.boundingBox())!.y).toBeGreaterThan(above.y + above.height)
  await expect(cat).toHaveAttribute('data-action', 'sleep', { timeout: 12000 })
  const right = await feet(cat)
  expect(right.y).toBe(left.y)
  expect(right.x).toBeGreaterThan(center.x)
  await expect(cat).toBeInViewport({ ratio: 0.99 })
  await cat.click()
  await expect(cat.locator('svg')).toHaveAttribute('data-pose', 'pet')
  await expect(cat.locator('svg')).toHaveAttribute('data-pose', 'sleep')
  await expect(cat).toHaveAttribute('data-spot', 'window', { timeout: 12000 })
  await expect(cat).toHaveAttribute('data-action', 'sit')
  expect(await feet(cat)).toEqual(left)
})

test('Front Office respects reduced motion and keeps its links and report accessible', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/contact')
  const cat = page.getByRole('button', { name: 'Pet Zoë', exact: true })
  await expect(cat.locator('svg')).toHaveAttribute('data-paused', 'true')
  expect(await cat.evaluate(el => el.getAnimations().length)).toBe(0)
  await expect(page.getByRole('link', { name: /@gmail/ })).toHaveAttribute(
    'href',
    'mailto:lucasklawrence@gmail.com'
  )
  await expect(page.getByRole('link', { name: /linkedin/i })).toHaveAttribute(
    'href',
    'https://linkedin.com/in/lucasklawrence'
  )
  const report = page.getByRole('button', { name: 'Scouting Report', exact: true })
  await waitForHydration(page, '[data-spot]')
  await report.click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(report).toBeFocused()
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(cat.locator('svg')).toHaveAttribute('data-paused', 'false')
  await expect.poll(() => cat.evaluate(el => el.getAnimations().length)).toBe(1)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(() => cat.evaluate(el => el.getAnimations().length)).toBe(0)
})

test('the office furniture and controls fit small phones in both orientations', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'Phone layout')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/contact')
  await page.evaluate(() => document.fonts.ready)
  for (const [width, height] of [
    [320, 480],
    [390, 664],
    [660, 375],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height })
    for (const control of [
      page.getByRole('button', { name: 'Pet Zoë' }),
      page.getByRole('link', { name: /home court/i }),
      page.getByRole('link', { name: /resume/i }),
      page.getByRole('navigation', { name: 'Other rooms' }),
    ])
      await expect(control).toBeInViewport({ ratio: 0.99 })
    const overflow = await page.evaluate(() => ({
      x: document.documentElement.scrollWidth - window.innerWidth,
      y: document.documentElement.scrollHeight - window.innerHeight,
    }))
    expect(overflow.x).toBeLessThanOrEqual(1)
    expect(overflow.y).toBeLessThanOrEqual(1)
  }
})

test('all 18 pennants are reachable and the selected banner follows the controls', async ({
  page,
}) => {
  await page.goto('/banners')
  const caption = page.getByRole('status')
  await expect(caption).toContainText('DCSA Summer League')
  await page.getByRole('button', { name: 'Next banner' }).click()
  await expect(caption).toContainText('KBL Season 5')
  await page.keyboard.press('a')
  await expect(caption).toContainText('DCSA Summer League')
  await page.keyboard.press('ArrowDown')
  await expect(caption).toContainText('Promoted to Senior Software Engineer')
  await page.getByRole('button', { name: 'Pause animations' }).click()
  await expect(page.getByRole('button', { name: 'Pet Zoë' }).locator('svg')).toHaveAttribute(
    'data-paused',
    'true'
  )
  const titles = new Set()
  for (const collection of ['Basketball', 'Tech', 'Personal', 'Fantasy']) {
    await page.getByRole('button', { name: collection, exact: true }).click()
    const group = page.getByRole('group', { name: collection + ' banners' })
    for (const flag of await group.getByRole('button').all()) {
      await flag.click()
      await expect(flag).toHaveAttribute('aria-pressed', 'true')
      const title = (await flag.getAttribute('aria-label'))!.slice(5)
      await expect(caption).toContainText(title)
      titles.add(title)
    }
  }
  expect(titles.size).toBe(18)
})

test('walk the lockers, inspect an item, and wake Zoë in her cubby', async ({ page }) => {
  await page.goto('/locker-room')
  const caption = page.getByRole('status')
  const rail = page.getByRole('group', { name: 'Lockers', exact: true })
  await expect(rail.getByRole('button')).toHaveCount(25)
  await expect(caption).toContainText('Dad Jersey')
  await page.getByRole('button', { name: 'Next locker' }).click()
  const patent = page.getByRole('button', { name: 'Patent', exact: true })
  await expect(patent).toBeInViewport({ ratio: 0.98 })
  await patent.click()
  await expect(caption).toContainText('2024')
  await page.keyboard.press('ArrowUp')
  await expect(caption).toContainText('Laptop')
  await page.keyboard.press('a')
  await expect(caption).toContainText('Wild Card')
  const nap = rail.getByRole('button', { name: 'Zoe', exact: true })
  await expect(nap).toBeInViewport({ ratio: 0.98 })
  await nap.click()
  await expect(nap.locator('svg')).toHaveAttribute('data-pose', 'pet')
  await expect(nap.locator('svg')).toHaveAttribute('data-pose', 'sleep')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(nap.locator('svg')).toHaveAttribute('data-paused', 'true')
  await page.keyboard.press('d')
  await page.keyboard.press('d')
  await expect(rail.getByRole('button', { name: 'Snap Jersey', exact: true })).toBeInViewport({
    ratio: 0.98,
  })
  await page.keyboard.press('d')
  await expect(caption).toContainText('Hoops')
  await expect(rail.getByRole('button', { name: 'Game Ball' })).toHaveCount(0)
  for (const name of ['Higher Division Trophy', 'Gold Trophy']) {
    const cup = rail.getByRole('button', { name, exact: true })
    await expect(cup).toBeInViewport({ ratio: 0.98 })
    await cup.click()
    await expect(caption).toContainText(name)
    await expect(rail.locator('[data-pose="trophy"]')).toBeVisible()
  }
})

test('a short phone keeps the locker controls still as the selection changes', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'Phone layout only')
  await page.setViewportSize({ width: 390, height: 664 })
  await page.goto('/locker-room')
  await page.evaluate(() => document.fonts.ready)
  const next = page.getByRole('button', { name: 'Next locker' })
  await expect(next).toBeInViewport({ ratio: 1 })
  const start = await feet(next)
  await next.tap()
  await expect(page.getByRole('status')).toContainText('Canoga')
  await page.getByRole('button', { name: 'Patent', exact: true }).tap()
  await expect(page.getByRole('status')).toContainText('Patent')
  expect(await feet(next)).toEqual(start)
  await next.tap()
  await expect(page.getByRole('status')).toContainText('Snap')
  expect(await feet(next)).toEqual(start)
})

test('room companions respond to interaction and settle again', async ({ page }) => {
  for (const route of ['/projects', '/banners', '/contact']) {
    await page.goto(route)
    const cat = page.getByRole('button', { name: 'Pet Zoë', exact: true })
    const pose = cat.locator('[data-pose]')
    await expect(pose).toHaveAttribute('data-pose', 'sit')
    await cat.click()
    await expect(pose).toHaveAttribute('data-pose', 'pet')
    await expect(pose).toHaveAttribute('data-pose', 'sit')
  }
  await page.goto('/locker-room')
  const nap = page.getByRole('button', { name: 'Zoe', exact: true })
  await expect(nap.locator('[data-pose]')).toHaveAttribute('data-pose', 'sleep')
  await nap.click()
  await expect(page.getByText('Mascot and co-pilot through the late nights.')).toBeVisible()
})
