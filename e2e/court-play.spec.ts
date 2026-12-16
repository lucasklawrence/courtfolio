import { expect, test, type Locator, type Page } from '@playwright/test'
import { bypassHomeIntro, gotoHomeCourt } from './helpers/intro'

const floor = (page: Page) => page.getByRole('group', { name: 'Playable basketball court' })
const lucas = (page: Page) => page.getByTestId('lucas').locator('[data-pose]')
const zoe = (page: Page) => page.getByTestId('zoe').locator('[data-pose]')

async function feet(actor: Locator) {
  return actor.evaluate(el => {
    const box = el.getBoundingClientRect()
    return { x: Math.round(box.left + box.width / 2), y: Math.round(box.bottom) }
  })
}

test('the tunnel runs into playable space and the next visit goes straight there', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Step Onto the Court' }).click()
  await expect(page.getByRole('button', { name: /Skip/i })).toBeVisible()
  await expect(floor(page)).toHaveAttribute('data-arriving', 'false')
  await expect(lucas(page)).toBeInViewport({ ratio: 0.98 })
  await expect(zoe(page)).toBeInViewport({ ratio: 0.98 })
  await page.reload()
  await expect(floor(page)).toBeVisible()
  const start = page.getByRole('button', { name: 'Step Onto the Court' })
  await expect(start).toHaveCount(0)
  await page.getByRole('button', { name: 'Menu', exact: true }).click()
  await page.getByRole('button', { name: 'Replay tunnel intro' }).click()
  await expect(start).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(floor(page)).toHaveAttribute('data-arriving', 'false')
})

test('reduced motion skips the camera, and the tour is optional and skippable', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.getByRole('button', { name: 'Step Onto the Court' }).click()
  await expect(floor(page)).toHaveAttribute('data-arriving', 'false')
  await page.getByRole('button', { name: 'Tour', exact: true }).click()
  await page.getByRole('button', { name: 'Next →', exact: true }).click()
  await expect(page.locator('#view-rafters')).toHaveAttribute('data-near', 'true')
  await page.getByRole('button', { name: 'Skip' }).click()
  await expect(page.getByRole('button', { name: 'Moves' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Skip' })).toHaveCount(0)
})

test.describe('free roam', () => {
  test.beforeEach(async ({ page }) => {
    await bypassHomeIntro(page)
    await gotoHomeCourt(page)
    await expect(lucas(page)).toBeInViewport({ ratio: 0.98 })
    await expect(zoe(page)).toBeInViewport({ ratio: 0.98 })
  })

  test('walking and following use the real floor, then an explicit action opens the room', async ({
    page,
  }) => {
    const court = floor(page)
    const box = await court.boundingBox()
    if (!box) throw Error('Missing floor')
    const start = await feet(lucas(page))
    const cat = await feet(zoe(page))
    await court.focus()
    await page.keyboard.down('a')
    await expect.poll(async () => (await feet(lucas(page))).x).toBeLessThan(start.x - 25)
    await expect.poll(async () => (await feet(zoe(page))).x).toBeLessThan(cat.x - 12)
    await expect(page.getByRole('button', { name: /Open Front Office/ })).toBeVisible()
    await page.keyboard.up('a')
    await expect(page).toHaveURL(/\/$/)
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/contact$/)
    await page.goBack()
    await expect(court).toBeFocused()
    const back = await feet(lucas(page))
    await page.keyboard.press('ArrowRight')
    await expect.poll(async () => (await feet(lucas(page))).x).toBeGreaterThan(back.x)
  })

  test('changing motion preference during a walk cancels the target and keeps controls usable', async ({
    page,
  }) => {
    const court = floor(page)
    const box = await court.boundingBox()
    if (!box) throw Error('Missing floor')
    await court.click({ position: { x: box.width * 0.55, y: box.height * 0.12 } })
    const marker = page.getByTestId('walk-target')
    await expect(marker).toBeVisible()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(marker).toHaveCount(0)
    await expect(lucas(page)).toHaveAttribute('data-pose', 'idle')
    await court.click({ position: { x: box.width * 0.41, y: box.height * 0.29 } })
    await expect
      .poll(async () => (await feet(lucas(page))).x)
      .toBeCloseTo(Math.round(box.x + box.width * 0.41), -1)
    await expect(marker).toHaveCount(0)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    // MatchMedia delivers a change event asynchronously after the browser updates.
    await expect(zoe(page)).toHaveAttribute('data-paused', 'false')
    await expect(court).toBeFocused()
    await page.keyboard.press('Space')
    await expect(lucas(page)).toHaveAttribute('data-pose', 'spin')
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

  test('a floor tap is accurate, stops at its target, and modal focus returns to play', async ({
    page,
    isMobile,
  }) => {
    const court = floor(page)
    const box = await court.boundingBox()
    if (!box) throw Error('Missing floor')
    const x = Math.round(box.x + box.width * 0.45)
    const y = Math.round(box.y + box.height * 0.31)
    if (isMobile) await page.touchscreen.tap(x, y)
    else await page.mouse.click(x, y)
    await expect
      .poll(async () =>
        Math.hypot((await feet(lucas(page))).x - x, (await feet(lucas(page))).y - y)
      )
      .toBeLessThan(3)
    await page.getByRole('button', { name: 'Moves' }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: 'Code' }).click()
    await expect(lucas(page)).toHaveAttribute('data-pose', 'work')
    await expect(zoe(page)).toHaveAttribute('data-pose', 'sleep')
    await expect(court).toBeFocused()
    await page.keyboard.press('Space')
    await expect(lucas(page)).toHaveAttribute('data-pose', 'spin')
    await page.keyboard.press('Enter')
    await expect(zoe(page)).toHaveAttribute('data-pose', 'pet')
  })

  test('pausing idle motion leaves keyboard movement and regular Tab navigation working', async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'Menu', exact: true }).click()
    await page.getByRole('button', { name: 'Pause idle animations' }).click()
    await page.getByRole('button', { name: 'Close and return to court' }).click()
    await expect(floor(page)).toBeFocused()
    const point = await feet(lucas(page))
    await page.keyboard.press('ArrowUp')
    await expect.poll(async () => (await feet(lucas(page))).y).toBeLessThan(point.y)
    await page.keyboard.press('Tab')
    await expect(floor(page)).not.toBeFocused()
    const stopped = await feet(lucas(page))
    await page.keyboard.press('ArrowRight')
    expect(await feet(lucas(page))).toEqual(stopped)
  })

  test('the touch pad supports a tap, a sustained press and cancellation', async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, 'Touch layout')
    const start = await feet(lucas(page))
    const up = page.getByRole('button', { name: 'Move up', exact: true })
    await up.tap()
    await expect.poll(async () => (await feet(lucas(page))).y).toBeLessThan(start.y)
    const right = page.getByRole('button', { name: 'Move right', exact: true })
    await right.hover()
    await page.mouse.down()
    await expect.poll(async () => (await feet(lucas(page))).x).toBeGreaterThan(start.x + 20)
    await right.dispatchEvent('pointercancel', {
      pointerId: 1,
      isPrimary: true,
      pointerType: 'mouse',
    })
    await expect(lucas(page)).not.toHaveAttribute('data-pose', 'walk')
    await page.mouse.up()
    await page.setViewportSize({ width: 320, height: 480 })
    const signs = await floor(page)
      .getByRole('button')
      .evaluateAll(buttons => buttons.map(button => button.getBoundingClientRect().toJSON()))
    for (const [index, a] of signs.entries()) {
      for (const b of signs.slice(index + 1)) {
        const gap = Math.max(b.left - a.right, a.left - b.right, b.top - a.bottom, a.top - b.bottom)
        expect(gap, 'Court buttons must have distinct hit areas').toBeGreaterThanOrEqual(0)
      }
    }
    await page.setViewportSize({ width: 844, height: 390 })
    await expect(lucas(page)).toBeInViewport({ ratio: 0.98 })
    await expect(zoe(page)).toBeInViewport({ ratio: 0.98 })
  })
})
