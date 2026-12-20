import { expect, test } from '@playwright/test'

import { waitForHydration } from './helpers/admin'
import { bypassHomeIntro } from './helpers/intro'

/**
 * Runs against the server configured to mirror the **shipping** flag state
 * (#345): Gym and Weight Room live, lobby and Combine dark. Before the flag
 * split this project ran with everything on, which tested a combination that
 * no environment actually uses — so a broken cross-area link looked fine here
 * and 404'd in production.
 *
 * The lobby / Combine assertions moved to `training-facility-disabled.spec.ts`,
 * which owns the dark-route coverage.
 */
test.describe('training facility — gym and weight room published', () => {
  test.beforeEach(async ({ page }) => {
    await bypassHomeIntro(page)
  })

  test('renders the tracking hub with a station per live area', async ({ page }) => {
    await page.goto('/training-facility/tracking')

    await expect(page.getByRole('heading', { name: /everything i train, logged/i })).toBeVisible()
    await expect(page.getByRole('link', { name: /trophy room/i })).toHaveAttribute(
      'href',
      '/training-facility/weight-room/achievements'
    )
    await expect(page.getByRole('link', { name: /orangetheory/i })).toHaveAttribute(
      'href',
      '/training-facility/gym/otf'
    )
  })

  test('the practice log updates both rings and discards all sets on close', async ({ page }) => {
    const writes: string[] = []
    page.on('request', request => {
      if (request.url().includes('/api/') && request.method() !== 'GET') writes.push(request.url())
    })
    await page.goto('/training-facility/tracking')
    await waitForHydration(page, 'a[data-selected=true]')
    await page.locator('a[data-art=history]').focus()
    await page.keyboard.press('ArrowRight')
    await expect(page.locator('a[data-selected=true]')).toHaveAccessibleName('OrangeTheory')
    // Starting on a link must move the selector without dragging or following the URL.
    const station = await page.locator('a[data-art=history]').boundingBox()
    if (!station) throw new Error('The Grind has no hit area')
    const y = station.y + station.height / 2
    await page.mouse.move(station.x + station.width * 0.8, y)
    await expect(page.locator('a[data-selected=true]')).toHaveAccessibleName('The Grind')
    await page.mouse.down()
    await page.mouse.move(station.x + station.width * 0.2, y, { steps: 6 })
    await page.mouse.up()
    await expect(page.locator('a[data-selected=true]')).toHaveAccessibleName('OrangeTheory')
    await expect(page).toHaveURL(/\/training-facility\/tracking$/)
    const open = page.getByRole('button', { name: 'Try a set' })
    await open.click()
    const demo = page.getByRole('dialog', { name: 'Try a set' })
    await demo.getByTestId('quick-log-pushups-10').click()
    await expect(demo.getByText('10 / 25', { exact: true })).toBeVisible()
    await demo.getByRole('button', { name: 'Pull-ups', exact: true }).click()
    await demo.getByTestId('quick-log-pullups-10').click()
    await expect(demo.getByRole('status')).toContainText('Goal reached')
    await demo.getByRole('button', { name: 'Undo' }).click()
    await expect(demo.getByText('0 / 10', { exact: true })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(open).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(demo.getByText('0 / 25', { exact: true })).toBeVisible()
    await demo.getByRole('button', { name: 'Close practice log' }).click()
    await expect(open).toBeFocused()
    await page.getByRole('button', { name: 'Info', exact: true }).click()
    await expect(page.getByRole('dialog', { name: 'Under the hood' })).toBeVisible()
    await page.keyboard.press('Escape')
    expect(writes).toEqual([])
  })

  test('renders the gym scene without a door into the dark combine', async ({ page }) => {
    await page.goto('/training-facility/gym')
    await expect(page.getByRole('heading', { name: /^the gym$/i })).toBeVisible()
    await expect(page.getByRole('group', { name: /^the gym/i })).toBeVisible()
    await expect(page.getByRole('link', { name: /home court/i })).toHaveAttribute('href', '/')
    await expect(page.getByRole('link', { name: /^← tracking$/i })).toHaveAttribute(
      'href',
      '/training-facility/tracking'
    )
    // This catches the SVG door and the HTML station link, even when visually hidden.
    await expect(page.locator('a[href^="/training-facility/combine"]')).toHaveCount(0)

    await page.setViewportSize({ width: 320, height: 568 })
    await page.goto('/training-facility/gym?preview=demo')
    const stations = page.getByRole('navigation', { name: 'Gym stations' })
    await expect(stations.getByRole('link')).toHaveCount(6)
    for (const [name, path] of [
      ['Overview', 'overview?preview=demo'],
      ['Track', 'track?preview=demo'],
      ['Treadmill', 'treadmill?preview=demo'],
      ['Stairs', 'stair?preview=demo'],
      ['OrangeTheory', 'otf'],
      ['Zones', 'zones'],
    ]) {
      const station = stations.getByRole('link', { name, exact: true })
      await expect(station).toHaveAttribute('href', `/training-facility/gym/${path}`)
      if (path.includes('?preview=demo')) {
        await expect(page.locator(`svg a[href="/training-facility/gym/${path}"]`)).toHaveCount(1)
      }
      await station.click({ trial: true })
      expect((await station.boundingBox())?.height).toBeGreaterThanOrEqual(44)
    }
  })

  test('renders the weight room Today View when reached directly', async ({ page }) => {
    await page.goto('/training-facility/weight-room')
    await expect(page.getByRole('heading', { name: /^today$/i })).toBeAttached()
    // Sub-nav presence (#82) — assertions on individual pills proved
    // flaky on CI even with href-only checks (the Today client
    // island's hydration intermittently detaches the surrounding
    // <nav>'s descendants from the DOM right when Playwright queries).
    // The nav element being visible is enough at the e2e level; pill
    // wiring is covered exhaustively in `WeightRoomSubNav.test.tsx`.
    const subNav = page.getByRole('navigation', { name: 'Weight Room sections' })
    await expect(subNav).toBeVisible()
  })

  test('renders the OrangeTheory dashboard server-side', async ({ page }) => {
    await page.goto('/training-facility/gym/otf')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })

  test('sub-pages link back to the tracking hub, not the dark lobby', async ({ page }) => {
    await page.goto('/training-facility/weight-room/achievements')
    const back = page.getByRole('link', { name: /^← tracking$/i })
    await expect(back).toBeVisible()
    await expect(back).toHaveAttribute('href', '/training-facility/tracking')
  })

  test('the projects binder offers the tracking card', async ({ page }) => {
    await page.goto('/projects')
    await expect(
      page.getByRole('button', { name: /open training facility details/i })
    ).toBeVisible()
  })
})
