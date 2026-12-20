import { sheet } from './pixels.mjs'

const ink = '100e20',
  shade = '251c37',
  dark = '203057',
  blue = '384d81',
  steel = '4e73a3',
  shine = '8ab5ca',
  warm = 'ffb652',
  cream = 'fff5b7',
  rust = 'aa5036'

// One open locker. Crossbars are shared at the edges when cabinets touch.
async function cabinet() {
  const s = sheet(100, 200)
  const { dot, rect, box, line, random, save } = s
  rect(0, 0, 100, 200, ink)
  box(1, 1, 98, 196, dark)
  rect(2, 2, 96, 2, shine)
  rect(2, 4, 96, 2, steel)
  for (const x of [2, 91]) {
    rect(x, 7, 7, 184, blue)
    rect(x + 1, 7, 1, 182, steel)
    for (const y of [8, 19, 67, 94, 140, 173, 187]) {
      box(x + 2, y, 3, 3, shine)
      dot(x + 2, y, steel)
    }
  }
  box(8, 5, 84, 184, shade)
  // The brass nameplate sits between the air vents.
  box(17, 5, 66, 17, blue)
  for (const x of [10, 84])
    for (const y of [7, 11, 15, 19]) {
      rect(x, y, 6, 2, ink)
      rect(x, y + 2, 6, 1, steel)
    }
  for (const [top, bottom] of [
    [23, 65],
    [71, 137],
    [143, 183],
  ]) {
    const height = bottom - top
    rect(9, top, 82, height, '28182b')
    for (let y = top + 1; y < bottom; y++) {
      const d = y - top
      const w = Math.min(40, 26 + Math.floor(d * 0.6))
      rect(
        50 - w,
        y,
        w * 2,
        1,
        d < 4 ? 'ad543b' : d < 9 ? '924339' : d < 18 ? '72333a' : d < 34 ? '572b3a' : '44263a'
      )
    }
    for (let x = 17; x < 89; x += 11) {
      rect(x, top, 1, height, '220f2380')
      rect(x + 1, top, 1, height, 'ffa15028')
      for (let i = 0; i < 4; i++) {
        const y = top + random(height - 4),
          u = x - 4 + random(4)
        rect(u, y, 1, 3, i % 2 ? 'ffbb6520' : '22162650')
      }
    }
    for (const x of [9, 84]) {
      rect(x, top, 7, height, '301832')
      rect(x + 1, top + 1, 5, height - 2, '50243a')
      for (let y = top + 4; y < bottom - 2; y += 5) rect(x + 2, y, 2, 2, '2b1727')
    }
    // Recessed lights, corner brackets and shelves.
    rect(10, top, 80, 2, '271625')
    box(22, top, 56, 4, warm)
    rect(25, top + 1, 50, 2, cream)
    for (let k = 0; k < 6; k++)
      rect(16 - k, bottom - 4 + k, 68 + k * 2, 1, k < 2 ? '783642' : k < 4 ? 'a04b39' : 'bf693d')
    box(8, bottom, 84, 6, blue)
    rect(9, bottom + 1, 82, 1, shine)
    rect(9, bottom + 2, 82, 1, steel)
    for (const x of [10, 88]) dot(x, bottom + 3, ink)
  }
  // Chrome rail and a row of hooks.
  box(12, 79, 76, 4, '96727b')
  rect(13, 80, 74, 1, 'f1b170')
  for (const x of [20, 34, 48, 62, 76]) {
    line(x, 79, x, 85, ink, 2)
    line(x + 1, 85, x + 3, 85, warm)
    dot(x + 3, 84, cream)
  }
  rect(2, 190, 96, 6, blue)
  rect(2, 190, 96, 1, steel)
  for (let x = 9; x < 90; x += 7) {
    rect(x, 191, 4, 3, ink)
    rect(x, 194, 4, 1, steel)
  }
  for (const x of [4, 83]) box(x, 196, 13, 4, dark)
  await save('cabinet')
}

async function tiles() {
  const { rect, line, dot, random, save } = sheet(128, 48)
  // Glazed locker room tile reflects the last light from the gym.
  for (let y = 0; y < 48; y += 12) {
    for (let x = 0; x < 128; x += 16) {
      rect(x, y, 16, 12, '23182e')
      rect(x + 1, y + 1, 15, 11, ['61405a', '673f54', '583552', '623451'][random(4)])
      rect(x + 1, y + 1, 15, 1, '935267')
      rect(x + 1, y + 2, 1, 10, '77455c')
      if (random(3) === 0) line(x + 6, y + 5, x + 9, y + 2, '76435a')
      dot(x + 14, y + 10, '402742')
    }
  }
  await save('tile')
}

async function bench() {
  const { rect, box, random, save } = sheet(100, 38)
  for (const x of [8, 82]) {
    box(x, 21, 10, 14, dark)
    rect(x + 2, 23, 3, 10, steel)
    box(x - 3, 33, 16, 5, ink)
    rect(x - 2, 34, 14, 1, steel)
  }
  box(3, 15, 94, 10, rust)
  rect(4, 16, 92, 3, 'ec8e50')
  rect(4, 16, 92, 1, 'ffcc72')
  for (let i = 0; i < 25; i++) rect(5 + random(84), 17 + random(6), 2 + random(6), 1, '84333d')
  rect(4, 19, 92, 1, '522036')
  // Water bottle.
  box(16, 4, 8, 12, '228599')
  box(17, 2, 6, 4, warm)
  rect(18, 7, 1, 6, '77ffda')
  rect(16, 9, 8, 2, cream)
  box(19, 0, 2, 3, shade)
  // Folded warm-up towels.
  for (const [x, y] of [
    [49, 12],
    [55, 8],
    [52, 4],
  ]) {
    box(x, y, 30, 5, 'f8e3c1')
    rect(x + 1, y + 3, 28, 1, 'b27775')
    rect(x + 4, y + 1, 2, 3, 'd54743')
    rect(x + 7, y + 1, 1, 3, 'd54743')
  }
  await save('bench')
}

await Promise.all([cabinet(), tiles(), bench()])
