// Run `node scripts/arena/binder.mjs` from the repository root to redraw the desk
// and the nine little prints filed in the book. One source pixel is one tile.
import { sheet, sunset } from './pixels.mjs'

const ink = '191329',
  dusk = '362944',
  mauve = '6d4463',
  cream = 'fff0be',
  gold = 'ffce58',
  orange = 'fa8743',
  brick = 'b84136',
  rose = 'ff7667',
  wine = '762d47',
  teal = '176064',
  jade = '2ea085',
  mint = '94e4ab',
  blue = '496298',
  steel = '8f9db3',
  pearl = 'd2deea'

// Short runs keep the grain legible even on narrow strips of exposed wood.
{
  const { rect, oval, random, save } = sheet(216, 112)
  for (let y = 0; y < 112; y += 28) {
    const [base, light, dark] = [
      ['8f423b', '9d4b40', '7f3b39'],
      ['a0503e', 'b15c44', '93483d'],
      ['8b3d39', '96463e', '7d3735'],
      ['97463c', 'a8513e', '833c39'],
    ][y / 28]
    rect(0, y, 216, 28, base)
    rect(0, y, 216, 1, '552637')
    rect(0, y + 1, 216, 1, 'c76b47')
    rect(0, y + 27, 216, 1, '713134')
    for (let i = 0; i < 96; i++) {
      const x = random(216),
        v = y + 3 + random(23),
        w = 2 + random(22)
      const stroke = random(2) ? light : dark
      rect(x, v, w, 1, stroke)
      if (random(4) === 0) rect(x + w, v - 1, random(11), 1, stroke)
    }
    const knot = random(185) + 15
    oval(knot, y + 15, 12, 2, dark)
    oval(knot, y + 15, 9, 1, base)
    oval(knot, y + 15, 4, 1, dark)
    const joint = random(216)
    rect(joint, y + 1, 1, 26, '713134')
    rect(joint + 1, y + 1, 1, 26, light)
  }
  await save('binder-desk')
}

// Polished rings cross two punched eyelets. Cast shadows are baked into the sprite.
{
  const { rect, oval, save } = sheet(34, 12)
  for (const x of [5, 28]) {
    oval(x, 6, 5, 5, 'c59062')
    oval(x, 6, 4, 4, 'f4ca88')
    oval(x, 6, 3, 3, ink)
  }
  rect(6, 5, 22, 5, '5a302956')
  rect(4, 3, 26, 5, ink)
  rect(6, 2, 22, 5, ink)
  rect(8, 1, 18, 5, ink)
  rect(4, 4, 26, 3, '574766')
  rect(6, 3, 22, 3, steel)
  rect(8, 2, 18, 3, pearl)
  rect(10, 2, 7, 1, 'ffffff')
  rect(14, 3, 2, 1, 'ffffff')
  rect(24, 3, 2, 1, 'ffffff')
  rect(8, 5, 18, 1, blue)
  rect(16, 2, 1, 4, '655977')
  await save('binder-ring')
}

// The desk is seen from above. A coffee, a couple of staples and a pencil sit
// outside the page edges on desktops.
{
  const { box, oval, rect, save } = sheet(60, 56)
  oval(29, 32, 24, 23, '3a162b78')
  oval(26, 25, 24, 24, ink)
  oval(26, 25, 23, 23, steel)
  oval(26, 23, 22, 21, pearl)
  oval(26, 23, 19, 18, 'fff7da')
  oval(26, 23, 17, 16, steel)
  box(38, 17, 21, 13, pearl)
  rect(43, 20, 12, 6, ink)
  rect(46, 21, 8, 4, '863b39')
  rect(44, 18, 13, 1, 'ffffff')
  oval(26, 24, 16, 16, ink)
  oval(26, 22, 16, 16, cream)
  oval(26, 22, 14, 14, 'cb8151')
  oval(26, 22, 13, 13, '7b3b36')
  oval(27, 23, 12, 12, '462036')
  oval(29, 24, 9, 9, '351c2e')
  rect(15, 18, 1, 5, 'b76945')
  rect(16, 16, 1, 2, 'b76945')
  rect(17, 15, 1, 1, 'ffbe6d')
  rect(21, 11, 3, 1, 'ffbe6d')
  await save('binder-coffee')
}
{
  const { line, save } = sheet(41, 106)
  for (let y = 0; y < 101; y++) {
    const x = Math.floor(31 - y * 0.3)
    const half = y < 88 ? 4 : Math.floor((101 - y) / 3)
    line(x + 3, y + 4, x + half * 2 + 3, y + 4, '35102388')
    line(x, y, x + half * 2, y, ink)
    if (y === 0 || half < 1) continue
    const fill = y < 7 ? rose : y < 14 ? steel : y < 88 ? gold : 'ffc089'
    line(x + 1, y, x + half * 2 - 1, y, fill)
    if (y < 88) {
      line(x + 2, y, x + 2, y, cream)
      line(x + 6, y, x + 7, y, y < 14 ? mauve : 'd07639')
    }
    if (y === 7 || y === 13) line(x, y, x + 8, y, ink)
  }
  await save('binder-pencil')
}

// Inked half-court play in the empty space below a shorter index.
{
  const { rect, box, oval, line, save } = sheet(104, 70)
  const paper = '00000000',
    chalk = 'c38154'
  box(1, 1, 102, 68, paper, chalk)
  for (const side of [-1, 1]) {
    const x = 52 + side * 42
    rect(x, 2, 1, 17, chalk)
    for (let i = 0; i < 65; i++) {
      const a = (i * Math.PI) / 128
      line(
        52 + side * 42 * Math.cos(a),
        18 + 33 * Math.sin(a),
        52 + side * 42 * Math.cos(a + 0.025),
        18 + 33 * Math.sin(a + 0.025),
        chalk
      )
    }
    rect(52 + side * 13, 2, 1, 28, chalk)
  }
  oval(52, 29, 12, 10, chalk)
  oval(52, 29, 11, 9, paper)
  rect(39, 29, 27, 1, chalk)
  rect(45, 6, 15, 1, brick)
  oval(52, 10, 3, 3, brick)
  oval(52, 10, 2, 2, paper)
  for (const [x, y] of [
    [21, 24],
    [64, 18],
    [36, 39],
    [80, 32],
    [61, 44],
  ]) {
    line(x - 2, y - 2, x + 2, y + 2, wine, 2)
    line(x + 2, y - 2, x - 2, y + 2, wine, 2)
  }
  for (const [x, y] of [
    [19, 38],
    [69, 13],
    [30, 42],
    [91, 24],
    [59, 56],
  ]) {
    oval(x, y, 4, 4, teal)
    oval(x, y, 2, 2, paper)
  }
  // The point guard drives around a screen and kicks to the left wing.
  line(66, 55, 84, 42, teal)
  line(84, 42, 72, 24, teal)
  line(72, 24, 72, 30, teal)
  line(72, 24, 78, 25, teal)
  for (let i = 0; i < 8; i++) line(66 - i * 6, 25 + 1.5 * i, 64 - i * 6, 26 + 1.5 * i, wine)
  line(22, 37, 26, 32, wine)
  line(22, 37, 28, 39, wine)
  await save('binder-play')
}

// A little print of the golden hour court that lives on the other side of the binder.
{
  const s = sheet(144, 72)
  const { rect, line, box, oval, save } = s
  sunset(s, 0, 0, 144, 45)
  for (let x = 0; x < 144; x += 20) rect(x, 32, 1, 15, ink)
  for (let x = -14; x < 160; x += 6) {
    line(x, 34, x + 11, 45, '25173296')
    line(x, 45, x + 11, 34, '25173296')
  }
  rect(0, 33, 144, 1, ink)
  rect(0, 45, 144, 27, 'c05c41')
  for (let y = 46; y < 72; y += 3) {
    rect(0, y, 144, 1, 'd9754b')
    rect(0, y + 1, 144, 1, 'e7824f')
    rect(85 - (y - 46) / 2, y, 23 + y - 46, 1, 'f59a52')
  }
  rect(0, 45, 144, 2, dusk)
  oval(45, 50, 55, 13, cream)
  oval(45, 50, 53, 12, 'd9754b')
  line(30, 48, 16, 57, cream)
  line(55, 48, 60, 57, cream)
  rect(0, 48, 144, 1, cream)
  oval(38, 57, 22, 5, cream)
  oval(38, 57, 20, 4, 'cb573e')
  line(0, 66, 34, 47, wine, 2)
  box(31, 20, 5, 28, dusk)
  rect(34, 20, 1, 26, brick)
  box(15, 4, 36, 22, steel)
  rect(16, 5, 34, 19, 'fff1cb')
  box(25, 13, 16, 10, 'fdd89c', 'b5413f')
  for (let x = 25; x < 41; x += 3) {
    line(x, 24, Math.round(x / 1.5 + 12), 33, pearl)
    line(x, 25, Math.round(x / 1.5 + 8), 31, 'fffaf0')
  }
  box(22, 21, 22, 4, brick)
  rect(23, 22, 20, 1, orange)
  rect(0, 44, 10, 2, dusk)
  oval(92, 67, 19, 2, wine)
  oval(101, 57, 11, 11, ink)
  oval(101, 57, 10, 10, brick)
  oval(103, 55, 8, 8, orange)
  line(95, 48, 106, 66, dusk)
  line(92, 61, 111, 53, dusk)
  line(92, 53, 97, 58, dusk)
  line(97, 58, 98, 66, dusk)
  line(101, 47, 104, 56, dusk)
  line(104, 56, 110, 61, dusk)
  line(104, 49, 107, 51, gold)
  await save('binder-courtfolio')
}

// The training room's west window and weight rack.
{
  const s = sheet(144, 72)
  const { rect, box, oval, save } = s
  rect(0, 0, 144, 72, dusk)
  sunset(s, 4, 3, 136, 48, 1)
  for (let x = 0; x < 144; x += 23) rect(x, 0, 4, 55, ink)
  for (const y of [0, 6, 12, 46]) {
    rect(0, y, 144, 4, ink)
    rect(0, y, 144, 1, mauve)
  }
  rect(0, 52, 144, 20, '704056')
  for (let y = 52; y < 72; y += 5) rect(0, y, 144, 1, dusk)
  for (const x of [20, 116]) box(x, 18, 7, 45, blue)
  rect(13, 28, 120, 5, ink)
  rect(14, 29, 118, 2, pearl)
  for (const x of [13, 130]) {
    oval(x, 30, 9, 16, ink)
    oval(x, 30, 8, 15, brick)
    oval(x, 29, 6, 12, rose)
    oval(x, 30, 4, 8, wine)
    oval(x, 30, 2, 4, pearl)
  }
  oval(68, 62, 50, 5, dusk)
  box(30, 47, 81, 8, steel)
  rect(31, 48, 79, 2, pearl)
  for (const x of [41, 92]) {
    box(x - 7, 38, 21, 25, blue)
    box(x - 4, 34, 14, 32, dusk)
    rect(x - 3, 35, 12, 3, steel)
    rect(x - 3, 38, 12, 4, blue)
    rect(x - 3, 61, 12, 4, ink)
    rect(x - 7, 40, 3, 6, pearl)
  }
  await save('binder-training-facility')
}

// Wind in the leaves of a golden tree.
{
  const s = sheet(144, 72)
  const { random, rect, line, oval, save } = s
  sunset(s, 0, 0, 144, 65, 1)
  for (let y = 46; y < 72; y++) {
    rect(0, y, 144, 1, y < 53 ? wine : dusk)
    rect(87 + random(6), y, random(16), 1, y < 54 ? orange : mauve)
  }
  oval(57, 68, 92, 9, ink)
  line(61, 20, 54, 62, dusk, 6)
  for (let i = 0; i < 23; i++) {
    const a = i * 0.91
    const x = Math.round(62 + Math.cos(a) * (14 + random(18)))
    const y = Math.round(24 + Math.sin(a) * (7 + random(6)))
    line(58, 43 + random(11), x, y + 1, dusk, 2)
    oval(x, y, 11, 8, wine)
    oval(x, y - 2, 10, 7, brick)
    for (let j = 0; j < 38; j++) {
      const dy = random(9)
      rect(x - 9 + random(17), y - 9 + dy, 2, 2, dy < 4 ? gold : orange)
    }
  }
  line(60, 43, 57, 61, '502438', 3)
  for (let i = 0; i < 52; i++)
    rect(10 + random(114), 40 + random(27), 2, 1, random(2) ? orange : gold)
  await save('binder-dad-memorial')
}

// Dual cassette stereo against the downtown skyline.
{
  const s = sheet(144, 72)
  const { rect, line, box, oval, save } = s
  sunset(s, 0, 0, 144, 60, 2)
  line(43, 29, 17, 3, ink, 2)
  line(43, 29, 17, 3, pearl)
  rect(0, 58, 144, 14, dusk)
  rect(0, 58, 144, 2, mauve)
  oval(74, 65, 52, 3, ink)
  for (const x of [39, 100]) box(x, 11, 5, 16, steel)
  box(39, 9, 66, 6, ink)
  rect(40, 10, 64, 2, mauve)
  box(22, 24, 100, 41, steel)
  rect(23, 25, 98, 2, pearl)
  box(25, 28, 94, 7, dusk)
  for (let x = 27; x < 117; x += 3) rect(x, 30, 1, x % 2 ? 2 : 3, cream)
  rect(86, 29, 2, 5, rose)
  for (const x of [40, 104]) {
    oval(x, 49, 14, 14, ink)
    oval(x, 49, 12, 12, gold)
    oval(x, 49, 11, 11, dusk)
    oval(x, 49, 7, 7, ink)
    oval(x, 49, 5, 5, mauve)
    oval(x, 48, 3, 3, steel)
  }
  box(56, 37, 32, 8, dusk)
  for (let x = 58; x < 86; x += 3) rect(x, 39, 2, (x % 5) + 1, x < 80 ? gold : rose)
  box(56, 46, 32, 16, ink)
  box(59, 48, 26, 12, cream)
  rect(60, 54, 24, 5, brick)
  rect(64, 51, 16, 5, ink)
  for (const x of [65, 78]) rect(x, 52, 2, 3, pearl)
  await save('binder-bars-of-the-day')
}

// The remaining entries are a family of compact monitors with a different
// hand-drawn display for each project.
function monitor() {
  const s = sheet(144, 72)
  const { rect, box, oval, random } = s
  rect(0, 0, 144, 72, dusk)
  for (let i = 0; i < 120; i++) rect(random(144), random(52), random(24), 1, '41304d')
  for (let x = -5; x < 144; x += 16) {
    rect(x, 0, 3, 58, ink)
    rect(x + 3, 0, 1, 58, mauve)
  }
  rect(0, 54, 144, 18, wine)
  rect(0, 55, 144, 3, brick)
  rect(0, 59, 144, 1, orange)
  box(62, 46, 20, 19, steel)
  box(50, 63, 44, 3, pearl)
  box(26, 3, 92, 56, steel)
  rect(27, 4, 90, 2, pearl)
  box(30, 7, 84, 47, dusk)
  rect(32, 9, 80, 43, ink)
  rect(104, 55, 5, 2, mint)
  for (const x of [6, 119]) {
    box(x, 34, 19, 31, ink)
    rect(x + 1, 35, 16, 1, steel)
    oval(x + 9, 54, 7, 7, mauve)
    oval(x + 9, 54, 6, 6, dusk)
    oval(x + 9, 54, 3, 3, ink)
    oval(x + 9, 42, 3, 3, blue)
  }
  return s
}
{
  const { rect, box, line, save } = monitor()
  for (const x of [45, 71, 97]) {
    line(71, 20, x, 20, orange)
    rect(x, 20, 1, 18, orange)
    box(x - 8, 25, 17, 8, pearl)
    box(x - 8, 37, 17, 8, blue)
    rect(x - 5, 28, 8, 2, teal)
    rect(x - 5, 40, 6, 2, mint)
  }
  box(58, 12, 27, 10, orange)
  rect(62, 16, 18, 2, wine)
  await save('binder-gitlab-portal')
}
{
  const { rect, box, save } = monitor()
  for (let x = 32; x < 111; x += 6) rect(x, 9, 1, 43, dusk)
  for (let y = 9; y < 52; y += 6) rect(32, y, 80, 1, dusk)
  for (const [x, y, w, h] of [
    [41, 29, 12, 6],
    [48, 18, 6, 16],
    [48, 17, 24, 6],
    [66, 18, 6, 23],
    [68, 35, 18, 6],
  ]) {
    rect(x, y, w, h, jade)
    rect(x, y, w, 1, mint)
  }
  box(80, 33, 10, 10, mint)
  rect(86, 35, 1, 2, ink)
  rect(86, 39, 1, 2, ink)
  box(94, 21, 8, 8, rose)
  rect(97, 19, 2, 3, jade)
  rect(96, 23, 2, 2, cream)
  await save('binder-r-learning-snake')
}
{
  const { rect, box, save } = monitor()
  box(41, 14, 25, 35, pearl)
  for (let y = 17; y < 46; y += 4) {
    rect(44, y, y % 3 ? 19 : 10, 1, blue)
    rect(79, y, y % 3 ? 22 : 13, 1, mint)
  }
  rect(36, 30, 36, 4, teal)
  rect(36, 31, 36, 1, mint)
  for (let i = 0; i < 4; i++) rect(70 + i, 24 + i, 1, 7 - i * 2, cream)
  await save('binder-ocr-scanner')
}
{
  const { rect, line, oval, save } = monitor()
  rect(32, 9, 80, 43, jade)
  for (let y = 16; y < 52; y += 12) line(32, y, 111, y - 6, mint, 2)
  for (let x = 39; x < 103; x += 14) line(x, 9, x + 5, 50, mint, 2)
  line(74, 32, 88, 45, ink, 5)
  line(74, 32, 88, 45, '845655', 2)
  oval(66, 25, 15, 15, ink)
  oval(66, 25, 13, 13, steel)
  oval(66, 25, 11, 11, teal)
  oval(66, 22, 6, 6, rose)
  for (let i = 0; i < 6; i++) rect(61 + i, 26 + i, 11 - i * 2, 1, rose)
  oval(66, 22, 2, 2, cream)
  await save('binder-skip-trace')
}
{
  const { rect, line, oval, save } = monitor()
  rect(32, 9, 80, 43, teal)
  for (let x = 32; x < 112; x += 10) {
    rect(x, 9, 1, 43, mint)
    for (const y of [16, 44]) rect(x, y, 4, 1, mint)
  }
  oval(72, 30, 24, 14, ink)
  oval(72, 30, 23, 13, wine)
  oval(72, 27, 20, 10, brick)
  for (const x of [57, 84]) rect(x, 22, 3, 17, cream)
  line(62, 28, 82, 28, cream, 2)
  for (let x = 64; x <= 80; x += 4) rect(x, 25, 1, 8, cream)
  await save('binder-fantasy-football-ai')
}
