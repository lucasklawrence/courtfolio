import { expect, test, type Locator, type Page } from '@playwright/test'
import { waitForHydration } from './helpers/admin'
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
  const bubble = page.getByTestId('tour-dialogue')
  await expect(bubble).toContainText('Welcome')
  await bubble.click()
  await expect(bubble).toContainText('2022')
  await expect(page.locator('#view-rafters')).toHaveAttribute('data-near', 'true')
  await page.getByRole('button', { name: 'Skip' }).click()
  await expect(page.getByRole('button', { name: 'Moves' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Skip' })).toHaveCount(0)
})

test('tabbing away from the floor keeps the tour moving to the dialogue', async ({ page }) => {
  await bypassHomeIntro(page)
  await gotoHomeCourt(page)
  await page.getByRole('button', { name: 'Tour', exact: true }).click()
  const bubble = page.getByTestId('tour-dialogue')
  await expect(bubble).toBeEnabled()
  await page.keyboard.press('Enter')
  await expect(lucas(page)).toHaveAttribute('data-pose', 'walk')
  await page.keyboard.press('Tab')
  await expect(floor(page)).not.toBeFocused()
  await expect(bubble).toBeEnabled()
  const box = await floor(page).boundingBox()
  if (!box) throw Error('Missing court')
  const position = await feet(lucas(page))
  expect(position.x).toBeLessThan(box.x + box.width * 0.45)
  expect(position.y).toBeLessThan(box.y + box.height * 0.6)
})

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

test.describe('free roam', () => {
  test.beforeEach(async ({ page }) => {
    await bypassHomeIntro(page)
    await gotoHomeCourt(page)
    await expect(lucas(page)).toBeInViewport({ ratio: 0.98 })
    await expect(zoe(page)).toBeInViewport({ ratio: 0.98 })
  })

  test('wall and sideline buttons have distinct hit areas from phone to desktop', async ({
    page,
  }) => {
    const court = floor(page)
    for (const [width, height] of [
      [320, 480],
      [568, 320],
      [640, 360],
      [768, 768],
      [980, 800],
      [844, 390],
    ]) {
      await page.setViewportSize({ width, height })
      await expect(async () => {
        const signs = await court
          .locator('button[data-art]')
          .evaluateAll(buttons =>
            buttons.map(button => ({ id: button.id, ...button.getBoundingClientRect().toJSON() }))
          )
        expect(signs.length).toBeGreaterThanOrEqual(7)
        for (const [index, a] of signs.entries()) {
          for (const b of signs.slice(index + 1)) {
            const gap = Math.max(
              b.left - a.right,
              a.left - b.right,
              b.top - a.bottom,
              a.top - b.bottom
            )
            expect(gap, `${width}×${height} · ${a.id} and ${b.id}`).toBeGreaterThanOrEqual(0)
          }
        }
      }).toPass({ timeout: 2000 })
    }
  })

  test('clicking Spin on a narrow court preserves a held direction', async ({ page }) => {
    await page.setViewportSize({ width: 720, height: 840 })
    const actor = lucas(page)
    const spin = page.getByRole('button', { name: 'Spin', exact: true })
    await expect(spin).toBeVisible()
    await floor(page).focus()
    await page.keyboard.down('ArrowUp')
    try {
      await expect(actor).toHaveAttribute('data-pose', 'walk')
      await spin.click()
      await expect(actor).toHaveAttribute('data-pose', 'spin')
      const start = await feet(actor)
      await expect.poll(async () => (await feet(actor)).y).toBeLessThan(start.y - 10)
    } finally {
      await page.keyboard.up('ArrowUp')
    }
  })

  test('rotating a phone moves all four stops and keeps the baskets playable', async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, 'Phone controls')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const court = floor(page)
    const board = page.locator('#principles-lineup')
    const desk = page.locator('#scouting-area')
    const tech = page.locator('#tech-stack-lineup')
    const binder = page.locator('#projects')
    for (const portrait of [true, false, true]) {
      await page.setViewportSize(
        portrait ? { width: 390, height: 844 } : { width: 844, height: 390 }
      )
      await expect(court).toHaveAttribute('data-upright', String(portrait))
      const bounds = await court.boundingBox()
      if (!bounds) throw Error('Missing floor')
      for (const [item, left, upper] of [
        [board, true, true],
        [desk, true, false],
        [tech, false, true],
        [binder, false, false],
      ] as const) {
        const box = await item.boundingBox()
        if (!box) throw Error('Missing station')
        const x = (box.x + box.width / 2 - bounds.x) / bounds.width
        const y = (box.y + box.height / 2 - bounds.y) / bounds.height
        expect(left ? x : 1 - x).toBeCloseTo(portrait ? 0.13 : 0.32, 1)
        expect(upper ? y : 1 - y).toBeLessThan(0.5)
        if (!portrait) {
          if (upper) expect(box.y + box.height).toBeLessThan(bounds.y + bounds.height * 0.47)
          else expect(box.y).toBeGreaterThan(bounds.y + bounds.height * 0.74)
        }
      }
      if (!portrait) {
        expect((await feet(page.getByRole('button', { name: 'Move right' }))).x).toBeLessThan(
          bounds.x
        )
        expect(
          (await feet(page.getByRole('button', { name: 'Shoot', exact: true }))).x
        ).toBeGreaterThan(bounds.x + bounds.width)
      }
    }
    const tall = await court.boundingBox()
    if (!tall) throw Error('Missing portrait floor')
    await page.touchscreen.tap(tall.x + tall.width * 0.5, tall.y + tall.height * 0.255)
    await expect(page.getByRole('status', { name: 'Score' })).toHaveText('3 PTS')
    await tech.tap()
    await expect(page.getByRole('dialog')).toBeVisible()
  })

  test('a crossover changes hands and a jumper scores once before a tap recovers the ball', async ({
    page,
    isMobile,
  }) => {
    await floor(page).focus()
    const start = await feet(lucas(page))
    const score = page.getByRole('status', { name: 'Score' })
    const ball = page.getByTestId('shot-ball')
    if (isMobile) await page.getByRole('button', { name: 'Crossover', exact: true }).tap()
    else await page.keyboard.press('z')
    await expect(lucas(page)).toHaveAttribute('data-pose', 'crossover')
    await expect(lucas(page)).toHaveAttribute('data-pose', 'idle')
    await expect(lucas(page)).toHaveAttribute('data-facing', 'left')
    expect(await feet(lucas(page))).toEqual(start)
    if (isMobile) await page.getByRole('button', { name: 'Shoot', exact: true }).tap()
    else await page.keyboard.press('j')
    await expect(ball).toBeVisible()
    await page.keyboard.press('j')
    await expect(page.getByTestId('made-shot')).toHaveText('+3')
    await expect(score).toHaveText('3 PTS')
    const pickup = page.getByRole('button', { name: 'Pick up basketball' })
    await expect(pickup).toBeVisible()
    await expect(ball).toBeVisible()
    expect(await feet(lucas(page))).toEqual(start)
    if (isMobile) await pickup.tap()
    else await pickup.click()
    await expect(ball).toBeHidden()
    await expect(lucas(page)).toHaveAttribute('data-pose', 'idle')
    expect(await feet(lucas(page))).not.toEqual(start)
    await expect(score).toHaveText('3 PTS')
  })

  test('a rim tap scores through movement, Get ball chases and reduced motion skips flight', async ({
    page,
    isMobile,
  }) => {
    const court = floor(page)
    const box = await court.boundingBox()
    if (!box) throw Error('Missing floor')
    const score = page.getByRole('status', { name: 'Score' })
    const ball = page.getByTestId('shot-ball')
    const tap = async (u: number, v: number) => {
      const x = box.x + box.width * u,
        y = box.y + box.height * v
      if (isMobile) await page.touchscreen.tap(x, y)
      else await page.mouse.click(x, y)
    }
    const portrait = box.height > box.width
    await tap(portrait ? 0.5 : 0.057, portrait ? 0.255 : 0.605)
    await expect(ball).toBeVisible()
    const start = await feet(lucas(page))
    await page.keyboard.down('ArrowLeft')
    await expect(lucas(page)).toHaveAttribute('data-pose', 'walkFree')
    await expect.poll(async () => (await feet(lucas(page))).x).toBeLessThan(start.x - 8)
    await page.keyboard.up('ArrowLeft')
    await expect(ball).toBeVisible()
    await expect(score).toHaveText('3 PTS')
    const pickup = page.getByRole('button', { name: 'Pick up basketball' })
    await expect(pickup).toBeVisible()
    if (isMobile) await page.getByRole('button', { name: 'Get ball', exact: true }).tap()
    else await page.keyboard.press('e')
    await expect(ball).toBeHidden()
    await expect(lucas(page)).toHaveAttribute('data-pose', 'idle')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    // WebKit sends the motion preference change asynchronously.
    await expect(zoe(page)).toHaveAttribute('data-paused', 'true')
    const laneY = portrait ? 0.316 : 0.605
    await tap(portrait ? 0.5 : 0.13, laneY)
    await expect
      .poll(async () => Math.abs((await feet(lucas(page))).y - (box.y + box.height * laneY)))
      .toBeLessThan(3)
    await tap(portrait ? 0.5 : 0.057, portrait ? 0.255 : 0.605)
    await expect(score).toHaveText('5 PTS')
    await expect(pickup).toBeVisible()
    await expect(page.getByTestId('walk-target')).toHaveCount(0)
    await page.reload()
    await expect(score).toHaveText('5 PTS')
    await page.getByRole('button', { name: 'Menu', exact: true }).click()
    await page.getByRole('button', { name: 'Reset score' }).click()
    await page.reload()
    await expect(score).toHaveText('0 PTS')
  })

  test('reversing a run cycles front, between and behind, then returns to front', async ({
    page,
    isMobile,
  }) => {
    const actor = lucas(page)
    // Poll a little faster than the regular assertion backoff. Waiting an extra
    // half-second in the walk pose can run a phone player into the sideline.
    const waitForPose = (pose: string) =>
      expect.poll(() => actor.getAttribute('data-pose'), { intervals: [16, 32] }).toBe(pose)
    await floor(page).focus()
    const pad = isMobile
      ? await page.getByRole('group', { name: 'Direction pad' }).boundingBox()
      : null
    if (isMobile && !pad) throw Error('Missing direction pad')
    if (pad) {
      // Slide one captured pointer between the two outer pad buttons.
      await page.mouse.move(pad.x + pad.width / 6, pad.y + pad.height / 2)
      await page.mouse.down()
    } else await page.keyboard.down('a')
    await waitForPose('walk')
    for (const [direction, pose] of [
      ['right', 'cut'],
      ['left', 'cutBetween'],
      ['right', 'cutBehind'],
      ['left', 'cut'],
    ]) {
      const start = await feet(actor)
      const right = direction === 'right'
      if (pad) {
        await page.mouse.move(pad.x + pad.width * (right ? 5 / 6 : 1 / 6), pad.y + pad.height / 2)
      } else {
        await page.keyboard.up(right ? 'a' : 'd')
        await page.keyboard.down(right ? 'd' : 'a')
      }
      await waitForPose(pose)
      await expect(actor).toHaveAttribute('data-facing', direction)
      await waitForPose('walk')
      const end = await feet(actor)
      expect(right ? end.x - start.x : start.x - end.x).toBeGreaterThan(5)
    }
    if (pad) await page.mouse.up()
    else await page.keyboard.up('a')
  })

  test('X and B or the Moves buttons perform stationary between-leg and behind-back dribbles', async ({
    page,
    isMobile,
  }) => {
    const actor = lucas(page)
    await floor(page).focus()
    const start = await feet(actor)
    for (const [key, name, pose] of [
      ['x', 'Between legs', 'between'],
      ['b', 'Behind back', 'behind'],
    ]) {
      if (isMobile) {
        await page.getByRole('button', { name: 'Moves', exact: true }).tap()
        await page.getByRole('dialog').getByRole('button', { name, exact: true }).tap()
      } else await page.keyboard.press(key)
      await expect(actor).toHaveAttribute('data-pose', pose)
      await expect(actor).toHaveAttribute('data-pose', 'idle')
      expect(await feet(actor)).toEqual(start)
      await expect(floor(page)).toBeFocused()
    }
  })

  test('hold the mouse to aim, cancel or switch baskets and release to shoot', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'Mouse controls')
    const box = await floor(page).boundingBox()
    if (!box) throw Error('Missing floor')
    const reticle = page.getByTestId('aim-reticle')
    const start = await feet(lucas(page))
    const aim = async (x: number) =>
      page.mouse.move(box.x + box.width * x, box.y + box.height * 0.605)
    await aim(0.35)
    await page.mouse.down()
    await expect(reticle).toHaveAttribute('data-end', '0')
    await page.keyboard.press('Escape')
    await page.mouse.up()
    await expect(reticle).toHaveCount(0)
    await expect(page.getByTestId('shot-ball')).toBeHidden()
    await page.mouse.down()
    await expect(reticle).toHaveAttribute('data-end', '0')
    await aim(0.7)
    await expect(reticle).toHaveAttribute('data-end', '1')
    await page.mouse.up()
    await expect(reticle).toHaveCount(0)
    const pickup = page.getByRole('button', { name: 'Pick up basketball' })
    await expect(pickup).toBeVisible()
    expect((await feet(pickup)).x).toBeGreaterThan(start.x)
    expect(await feet(lucas(page))).toEqual(start)
    // Walk through the landing point and finish beyond it.
    await page.mouse.move(box.x + box.width * 0.86, box.y + box.height * 0.526)
    await page.mouse.down()
    await page.mouse.up()
    await expect(page.getByTestId('shot-ball')).toBeHidden()
    await expect(page.getByRole('status', { name: 'Score' })).toHaveText('3 PTS')
  })

  test('rotating during a chase keeps the destination on the loose ball', async ({
    page,
    isMobile,
  }) => {
    const court = floor(page)
    const box = await court.boundingBox()
    if (!box) throw Error('Missing floor')
    await court.click({
      position: {
        x: box.width * (isMobile ? 0.5 : 0.057),
        y: box.height * (isMobile ? 0.255 : 0.605),
      },
    })
    const pickup = page.getByRole('button', { name: 'Pick up basketball' })
    await expect(pickup).toBeVisible()
    await page.getByRole('button', { name: 'Moves', exact: true }).click()
    const dialog = page.getByRole('dialog')
    for (const name of ['Spin', 'Crossover', 'Between legs', 'Behind back']) {
      await expect(dialog.getByRole('button', { name, exact: true })).toBeDisabled()
    }
    await dialog.getByRole('button', { name: 'Get ball' }).click()
    await expect(lucas(page)).toHaveAttribute('data-pose', 'walkFree')
    await page.setViewportSize(isMobile ? { width: 844, height: 390 } : { width: 390, height: 844 })
    await expect(pickup).toHaveCount(0)
    await expect(page.getByTestId('shot-ball')).toBeHidden()
    await expect(page.getByRole('status', { name: 'Score' })).toHaveText('3 PTS')
  })

  test('reversing twice quickly and spinning keeps moving in the held direction', async ({
    page,
  }) => {
    const actor = lucas(page)
    await floor(page).focus()
    await page.keyboard.down('a')
    await expect(actor).toHaveAttribute('data-pose', 'walk')
    await page.keyboard.up('a')
    await page.keyboard.down('d')
    await expect(actor).toHaveAttribute('data-pose', 'cut')
    await page.keyboard.up('d')
    await page.keyboard.down('a')
    await expect(actor).toHaveAttribute('data-pose', 'cutBetween')
    await expect(actor).toHaveAttribute('data-facing', 'left')
    // Run up the long axis so a phone player has room for the full spin.
    await page.keyboard.up('a')
    await page.keyboard.down('w')
    await page.keyboard.press('v')
    await expect(actor).toHaveAttribute('data-pose', 'spin')
    const start = await feet(actor)
    await expect(actor).toHaveAttribute('data-pose', 'walk')
    expect((await feet(actor)).y).toBeLessThan(start.y)
    await page.keyboard.up('w')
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
    await court.click({ position: { x: box.width * 0.39, y: box.height * 0.32 } })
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
    await page.setViewportSize({ width: 844, height: 390 })
    await expect(lucas(page)).toBeInViewport({ ratio: 0.98 })
    await expect(zoe(page)).toBeInViewport({ ratio: 0.98 })
  })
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
