import { expect, test, type Locator, type Page } from '@playwright/test'

/**
 * Pins phone sizing: form text large enough that iOS doesn't zoom, controls large
 * enough to tap, and a Locker Room title that fits on screen. A desktop test pins
 * that none of it leaks up past the phone layout.
 *
 * Runs in `mobile-webkit` and `training-facility-enabled`, branching on the
 * viewport. `?preview=demo` supplies data where the route supports it, since the
 * e2e job has no Supabase credentials. Routes that need credentials to draw their
 * controls can't be measured here.
 *
 * Nothing inside an SVG scene is measured, because a scene scales its contents.
 * A test pins that the sizing rules leave those controls alone. Links inside a line
 * of text aren't measured either, since they have to stay inline to read as text.
 */

/** Routes with controls that render without credentials, and what to wait for on each. */
const ROUTES: readonly { path: string; ready: (page: Page) => Locator }[] = [
  ...['/locker-room', '/banners', '/projects'].map(path => ({
    path,
    ready: (page: Page) => page.getByRole('heading', { level: 1 }),
  })),
  {
    path: '/training-facility/gym/overview?preview=demo',
    ready: page => page.getByLabel('Start date'),
  },
  {
    path: '/training-facility/weight-room/history?preview=demo',
    ready: page => page.getByTestId('heatmap-span-toggle'),
  },
  {
    path: '/training-facility/weight-room/workouts?preview=demo',
    ready: page => page.getByTestId('workout-history'),
  },
]

/** Below Tailwind's `lg`, where touch sizing applies. */
const LG_BREAKPOINT = 1024
/** Minimum touch area on a phone, in CSS pixels. */
const MIN_TARGET = 44
/** Smallest text that doesn't make iOS zoom when a field takes focus. */
const MIN_FIELD_TEXT = 16
/** The routes render slowly on a cold dev server. */
const LOAD_TIMEOUT = 60_000

test.describe.configure({ timeout: 3 * LOAD_TIMEOUT })

/** One control's measurements, also used as the failure message. */
interface MeasuredControl {
  control: string
  isField: boolean
  height: number
  width: number
  fontSize: number
}

/** Every visible control on the page that isn't exempt from the target size. */
async function measureControls(page: Page): Promise<MeasuredControl[]> {
  return page.evaluate(() => {
    const selector = 'a, button, input, select, textarea, summary'
    return [...document.querySelectorAll<HTMLElement>(selector)]
      .filter(el => {
        const box = el.getBoundingClientRect()
        const style = getComputedStyle(el)
        if (box.width <= 1 || box.height <= 1 || style.visibility === 'hidden') return false
        return el.closest('svg') === null && style.display !== 'inline'
      })
      .map(el => {
        const box = el.getBoundingClientRect()
        return {
          control: `${el.tagName} ${el.getAttribute('aria-label') ?? el.textContent ?? ''}`.trim(),
          isField: el.matches('input, select, textarea'),
          height: Math.round(box.height),
          width: Math.round(box.width),
          fontSize: parseFloat(getComputedStyle(el).fontSize),
        }
      })
  })
}

test.describe('touch sizing', () => {
  for (const { path, ready } of ROUTES) {
    test(`controls on ${path} are large enough on a phone`, async ({ page }) => {
      test.skip((page.viewportSize()?.width ?? 0) >= LG_BREAKPOINT, 'Phone layout only')
      await page.goto(path, { timeout: LOAD_TIMEOUT })
      await expect(ready(page)).toBeVisible({ timeout: LOAD_TIMEOUT })

      const controls = await measureControls(page)
      expect(controls.length).toBeGreaterThan(0)

      expect(controls.filter(c => c.height < MIN_TARGET || c.width < MIN_TARGET)).toEqual([])
      expect(controls.filter(c => c.isField && c.fontSize < MIN_FIELD_TEXT)).toEqual([])
    })
  }

  test('the sizing rules leave controls in an SVG scene alone', async ({ page }) => {
    test.skip((page.viewportSize()?.width ?? 0) >= LG_BREAKPOINT, 'Phone layout only')
    await page.goto('/locker-room', { timeout: LOAD_TIMEOUT })

    // Isolate the SVG exception from the room art. Lockers now use native buttons.
    await page.evaluate(() => {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      const zone = document.createElementNS(svg.namespaceURI, 'foreignObject')
      const button = document.createElement('button')
      button.textContent = 'SVG control'
      zone.append(button)
      svg.append(zone)
      document.body.append(svg)
    })
    const link = page.locator('foreignObject button').filter({ hasText: 'SVG control' })
    // Many zones are too short for a 44px control, and `foreignObject` clips overflow.
    const minHeight = await link.evaluate(el => getComputedStyle(el).minHeight)
    expect(['auto', '0px']).toContain(minHeight)
  })

  test('the date filter keeps its density on desktop', async ({ page }) => {
    test.skip((page.viewportSize()?.width ?? 0) < LG_BREAKPOINT, 'Desktop layout only')
    await page.goto('/training-facility/gym/overview?preview=demo', { timeout: LOAD_TIMEOUT })

    const start = page.getByLabel('Start date')
    await expect(start).toBeVisible({ timeout: LOAD_TIMEOUT })
    expect(await start.evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBe(12)

    const preset = await page.getByRole('radio', { name: '1M' }).boundingBox()
    expect(preset?.height).toBeLessThan(MIN_TARGET)
  })
})

test.describe('Locker Room title', () => {
  test('is fully on screen at 320px', async ({ page }) => {
    test.skip((page.viewportSize()?.width ?? 0) >= LG_BREAKPOINT, 'Phone layout only')
    await page.setViewportSize({ width: 320, height: 640 })
    await page.goto('/locker-room', { timeout: LOAD_TIMEOUT })

    const title = page.getByRole('heading', { name: /locker room - select an item/i })
    await expect(title).toHaveCount(1)
    await expect(title.locator('span')).toBeVisible({ timeout: LOAD_TIMEOUT })

    const range = await title.evaluate(el => {
      const measure = document.createRange()
      measure.selectNodeContents(el)
      const box = measure.getBoundingClientRect()
      return { left: box.left, right: box.right, viewport: window.innerWidth }
    })
    expect(range.left).toBeGreaterThanOrEqual(0)
    expect(range.right).toBeLessThanOrEqual(range.viewport)
  })

  test('stays on screen after the scene is scrolled sideways', async ({ page }) => {
    test.skip((page.viewportSize()?.width ?? 0) >= LG_BREAKPOINT, 'Phone layout only')
    await page.setViewportSize({ width: 320, height: 640 })
    await page.goto('/locker-room', { timeout: LOAD_TIMEOUT })

    const title = page.getByRole('heading', { name: /locker room - select an item/i })
    await expect(title.locator('span')).toBeVisible({ timeout: LOAD_TIMEOUT })

    const rail = page.getByRole('group', { name: 'Lockers', exact: true })
    const initial = await title.boundingBox()
    await expect(page.getByRole('button', { name: 'Dad Jersey' })).toBeInViewport()
    await rail.evaluate(el => {
      el.scrollLeft = 0
    })
    await expect(page.getByRole('button', { name: 'Hoops Placard' })).toBeInViewport()
    await expect(title).toBeInViewport()
    expect((await title.boundingBox())?.x).toBe(initial?.x)
  })

  test('shows the title and all five open lockers together on desktop', async ({ page }) => {
    test.skip((page.viewportSize()?.width ?? 0) < LG_BREAKPOINT, 'Desktop layout only')
    await page.goto('/locker-room', { timeout: LOAD_TIMEOUT })

    const title = page.getByRole('heading', { name: /locker room - select an item/i })
    await expect(title).toHaveCount(1)
    await expect(title).toBeInViewport()
    const bays = page.getByRole('group', { name: 'Lockers', exact: true }).getByRole('region')
    await expect(bays).toHaveCount(5)
    for (const bay of await bays.all()) await expect(bay).toBeInViewport({ ratio: 0.99 })
  })
})
