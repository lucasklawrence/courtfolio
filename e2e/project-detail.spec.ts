import { expect, test } from '@playwright/test'

/**
 * The project binder's shared-element morph: clicking a card opens a detail
 * overlay (linked to the card by a Framer Motion `layoutId`), which can be
 * dismissed by Escape, the close button, or a backdrop click. These specs
 * assert the open/close interaction, not the visual morph itself.
 */
test.describe('project detail overlay', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/projects')
    await expect(page.getByTestId('projects-title')).toBeVisible()
  })

  test('opens the detail overlay when a card is clicked', async ({ page }) => {
    await page.getByRole('button', { name: /open courtfolio details/i }).click()

    const detail = page.getByTestId('project-detail')
    await expect(detail).toBeVisible()
    await expect(detail.getByRole('heading', { name: 'Courtfolio' })).toBeVisible()
    await expect(detail.getByRole('link', { name: /view project/i })).toBeVisible()
  })

  test("internal-href project's detail link opens in the same tab", async ({ page }) => {
    // Courtfolio's href is "/", so the panel link must NOT force a new tab.
    await page.getByRole('button', { name: /open courtfolio details/i }).click()
    const link = page.getByTestId('project-detail').getByRole('link', { name: /view project/i })
    await expect(link).toHaveAttribute('href', '/')
    expect(await link.getAttribute('target')).toBeNull()
  })

  test('closes on Escape', async ({ page }) => {
    await page.getByRole('button', { name: /open courtfolio details/i }).click()
    await expect(page.getByTestId('project-detail')).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(page.getByTestId('project-detail')).toHaveCount(0)
  })

  test('closes on the close button', async ({ page }) => {
    await page.getByRole('button', { name: /open courtfolio details/i }).click()
    await expect(page.getByTestId('project-detail')).toBeVisible()

    await page.getByRole('button', { name: /close project details/i }).click()
    await expect(page.getByTestId('project-detail')).toHaveCount(0)
  })

  test('is keyboard operable and restores focus to the card on close', async ({ page }) => {
    const card = page.getByRole('button', { name: /open courtfolio details/i })

    // The card's open target is a real (stretched) button; Enter activates it.
    await card.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('project-detail')).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(page.getByTestId('project-detail')).toHaveCount(0)
    // Focus returns to the triggering card, not the document body.
    await expect(card).toBeFocused()
  })
})

/**
 * Each project with an EXTERNAL href keeps a real `<a>` on its gallery card —
 * crawlable and middle/ctrl-clickable — distinct from the card's open-detail
 * button. Internal-href projects (e.g. Courtfolio → "/") do not get one.
 */
test.describe('project gallery outbound links', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/projects')
    await expect(page.getByTestId('projects-title')).toBeVisible()
  })

  test('renders a crawlable external link on cards with an external href', async ({ page }) => {
    const link = page.getByRole('link', { name: /view bars of the day project/i })
    await expect(link).toHaveAttribute('href', 'https://barsoftheday.com')
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(link).toHaveAttribute('rel', /noopener/)
  })

  test('omits the outbound link for internal-href projects', async ({ page }) => {
    // Courtfolio's href is "/", so no outbound anchor — only its open-detail button.
    await expect(page.getByRole('link', { name: /view courtfolio project/i })).toHaveCount(0)
  })
})

/**
 * While the detail dialog is open, the gallery grid behind the backdrop is
 * marked `inert` so keyboard/AT users can't reach the obscured cards.
 */
test.describe('project detail overlay — background inertness', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/projects')
    await expect(page.getByTestId('projects-title')).toBeVisible()
  })

  test('toggles inert on the gallery grid with the dialog', async ({ page }) => {
    const gallery = page.getByTestId('gallery-content')
    expect(await gallery.getAttribute('inert')).toBeNull()

    await page.getByRole('button', { name: /open courtfolio details/i }).click()
    await expect(page.getByTestId('project-detail')).toBeVisible()
    expect(await gallery.getAttribute('inert')).toBe('')

    await page.keyboard.press('Escape')
    await expect(page.getByTestId('project-detail')).toHaveCount(0)
    expect(await gallery.getAttribute('inert')).toBeNull()
  })
})

test.describe('binder navigation', () => {
  test('arrows wrap the index and Enter opens the current report', async ({ page }) => {
    await page.goto('/projects')
    const first = page.getByRole('button', { name: 'Open Courtfolio details' })
    const last = page.getByRole('button', { name: 'Open Fantasy Football AI details' })
    await first.focus()
    await page.keyboard.press('ArrowLeft')
    await expect(last).toBeFocused()
    await expect(page.getByRole('heading', { name: 'Fantasy Football AI' })).toBeVisible()

    await page.keyboard.press('Enter')
    await expect(page.getByRole('dialog', { name: 'Fantasy Football AI' })).toBeVisible()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Escape')
    await expect(last).toBeFocused()
    await expect(last).toHaveAttribute('aria-current', 'true')
    await page.keyboard.press('ArrowRight')
    await expect(first).toBeFocused()
  })

  test.describe('phone controls', () => {
    test.use({ viewport: { width: 320, height: 568 }, hasTouch: true })

    test('swiping the illustrated page moves the bookmark and keeps the notes in sync', async ({
      page,
    }) => {
      await page.goto('/projects')
      const next = page.getByRole('button', { name: 'Next project' })
      await next.tap()
      await expect(
        page.getByRole('button', { name: 'Read GitLab Management Portal notes' })
      ).toBeVisible()
      // Swipe a touch contact across the stable sheet while its print is still turning.
      const photo = page.getByRole('article')
      const area = await photo.evaluate(el => el.parentElement!.getBoundingClientRect().toJSON())
      const y = area.y + area.height / 3
      const touch = await page.context().newCDPSession(page)
      await touch.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: area.x + 36, y }],
      })
      await touch.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: area.x + area.width - 24, y: y + 5 }],
      })
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await touch.detach()
      await expect(page.getByRole('button', { name: 'Read Courtfolio notes' })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Open Courtfolio details' })).toHaveAttribute(
        'aria-current',
        'true'
      )
    })

    test('filters the index and pages through reports with touch', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto('/projects')
      await page.getByRole('button', { name: 'In the lab' }).tap()
      const court = page.getByRole('button', { name: 'Open Courtfolio details' })
      await expect(court).toHaveCount(0)
      await expect(
        page.getByRole('button', { name: 'Open Skip Trace Portal details' })
      ).toBeVisible()
      await page.getByRole('button', { name: 'Previous project' }).tap()
      const notes = page.getByRole('button', { name: 'Read Fantasy Football AI notes' })
      await notes.tap()
      await expect(page.getByRole('dialog', { name: 'Fantasy Football AI' })).toBeVisible()
      await page.getByRole('button', { name: 'Close project details' }).tap()
      await expect(notes).toBeFocused()
      await page.getByRole('button', { name: 'All', exact: true }).tap()
      await expect(court).toHaveAttribute('aria-current', 'true')
      await expect(page.getByRole('link', { name: /view bars of the day project/i })).toBeVisible()
    })
  })
})
