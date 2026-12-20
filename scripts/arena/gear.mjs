import { sheet } from './pixels.mjs'

// Locker Room inventory. Cells read left to right, with a common shelf line at row 61.
const atlas = sheet(320, 256)
const ink = '151126',
  navy = '282242',
  slate = '454c73',
  steel = '6a83aa',
  ice = 'a6cce2',
  white = 'fff9e8',
  blue = '2264ab',
  sky = '48b7ed',
  cyan = '77f6fa',
  teal = '177e8f',
  mint = '6be4bd',
  red = 'ce353a',
  orange = 'ff782d',
  brown = '713035',
  copper = 'b05a29',
  gold = 'ec9221',
  yellow = 'ffdb60',
  cream = 'fff1b9'

// Tiny 3x5 stitched letters and varsity numerals. Each hex digit is one row, with an extra column for N.
const glyphs = {
  A: '25755',
  B: '65656',
  C: '34443',
  D: '65556',
  E: '74647',
  F: '74644',
  G: '34553',
  I: '72227',
  K: '55655',
  L: '44447',
  M: '57755',
  N: '9db99',
  O: '75557',
  P: '75744',
  R: '65655',
  S: '74717',
  T: '72222',
  U: '55557',
  V: '55552',
  4: '55711',
  5: '74717',
  7: '71132',
}

function cell(index, dx = 0, dy = 0) {
  const x0 = (index % 5) * 64 + dx,
    y0 = Math.floor(index / 5) * 64 + dy
  const rect = (x, y, w, h, c) => atlas.rect(x0 + x, y0 + y, w, h, c)
  const oval = (x, y, rx, ry, c) => atlas.oval(x0 + x, y0 + y, rx, ry, c)
  const box = (x, y, w, h, c, edge = ink) => atlas.box(x0 + x, y0 + y, w, h, c, edge)
  function stroke(c, points, size = 1) {
    for (let i = 2; i < points.length; i += 2)
      atlas.line(
        x0 + points[i - 2],
        y0 + points[i - 1],
        x0 + points[i],
        y0 + points[i + 1],
        c,
        size
      )
  }
  // Scan the polygon one row at a time, including the stepped edges.
  function shape(c, points, edge = c) {
    const ys = points.filter((_, i) => i % 2)
    for (let y = Math.min(...ys); y < Math.max(...ys); y++) {
      const xs = []
      for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
        const a = points[i + 1],
          b = points[j + 1]
        if (a > y !== b > y) xs.push(points[i] + ((y - a) * (points[j] - points[i])) / (b - a))
      }
      xs.sort((a, b) => a - b)
      for (let i = 0; i < xs.length; i += 2) rect(xs[i], y, xs[i + 1] - xs[i], 1, c)
    }
    stroke(edge, [...points, points[0], points[1]])
  }
  function print(text, x, y, c, s = 1, edge) {
    if (edge) {
      for (const [dx, dy] of [
        [0, -1],
        [-1, 0],
        [0, 1],
        [1, 0],
      ])
        print(text, x + dx, y + dy, edge, s)
    }
    for (const ch of text) {
      const width = ch === 'N' ? 4 : 3
      for (let row = 0; row < 5; row++)
        for (let col = 0; col < width; col++)
          if (parseInt(glyphs[ch][row], 16) & (1 << (width - 1 - col)))
            rect(x + col * s, y + row * s, s, s, c)
      x += (width + 1) * s
    }
  }
  function glint(x, y, c = white) {
    rect(x - 3, y, 7, 1, c)
    rect(x, y - 4, 1, 9, c)
    rect(x - 1, y - 1, 3, 3, c)
  }
  return { rect, oval, box, stroke, shape, print, glint }
}

function trophy() {
  const { rect, oval, box, stroke, shape, glint } = cell(0)
  // Stacked lacquer plinth and brass nameplate.
  shape(navy, [9, 61, 9, 55, 13, 52, 13, 48, 51, 48, 51, 52, 54, 55, 54, 61], ink)
  rect(11, 56, 41, 4, slate)
  rect(13, 58, 38, 2, ink)
  rect(15, 50, 34, 3, brown)
  rect(15, 50, 30, 1, gold)
  box(21, 52, 22, 8, gold)
  rect(22, 53, 18, 4, yellow)
  rect(25, 55, 14, 1, copper)
  rect(29, 57, 6, 1, copper)
  // Tapered stand cupping the ball.
  shape(
    copper,
    [
      10, 21, 17, 28, 49, 25, 54, 18, 50, 34, 41, 42, 42, 46, 48, 48, 48, 50, 16, 50, 16, 48, 25,
      45, 24, 41, 15, 34,
    ],
    ink
  )
  shape(
    gold,
    [12, 25, 25, 32, 46, 31, 51, 26, 48, 33, 37, 41, 39, 46, 45, 48, 19, 48, 27, 45, 26, 40, 16, 33]
  )
  shape(yellow, [13, 26, 25, 32, 47, 30, 37, 36, 30, 40, 30, 46, 22, 47, 28, 45, 27, 40, 17, 33])
  shape(cream, [15, 28, 21, 33, 30, 36, 28, 38, 19, 33])
  rect(33, 41, 2, 6, cream)
  rect(24, 43, 17, 2, brown)
  rect(26, 43, 12, 1, yellow)
  oval(32, 20, 17, 17, ink)
  oval(32, 20, 15, 16, copper)
  oval(31, 19, 15, 15, gold)
  oval(29, 17, 13, 13, yellow)
  shape(cream, [18, 15, 21, 10, 27, 6, 34, 6, 28, 9, 23, 15, 22, 19, 18, 21])
  stroke(brown, [16, 22, 22, 21, 31, 18, 39, 14, 44, 9], 2)
  stroke(brown, [25, 6, 27, 13, 31, 20, 37, 27, 43, 30], 2)
  stroke(copper, [19, 11, 23, 12, 29, 11, 33, 7, 34, 5])
  stroke(brown, [22, 31, 24, 26, 29, 23, 37, 22, 44, 23, 47, 25], 2)
  stroke(cream, [25, 31, 29, 27, 33, 25])
  stroke(white, [20, 15, 23, 11, 26, 9], 2)
  glint(12, 13)
  glint(52, 7, yellow)
  glint(47, 39, cream)
}
trophy()

function goldTrophy() {
  const { oval, shape, stroke, box, rect, glint } = cell(2)
  // A tiny gold player tops the lidded, two-handled cup.
  oval(34, 4, 3, 3, ink)
  oval(34, 4, 2, 2, gold)
  rect(33, 3, 2, 2, cream)
  stroke(ink, [30, 4, 26, 8, 30, 12, 33, 12, 37, 8, 35, 5], 3)
  stroke(yellow, [31, 5, 27, 9, 30, 11, 34, 11, 38, 9, 36, 6])
  oval(32, 8, 2, 2, ink)
  oval(32, 8, 1, 1, cream)
  shape(gold, [28, 11, 36, 11, 34, 14, 36, 19, 33, 19, 32, 16, 31, 19, 28, 19, 30, 14], ink)
  stroke(yellow, [30, 12, 31, 14, 30, 18])
  rect(27, 18, 11, 3, ink)
  rect(28, 19, 9, 1, yellow)

  for (const side of [-1, 1]) {
    const handle = [18, 30, 13, 30, 12, 24, 9, 23, 6, 25, 7, 31, 10, 36, 17, 40, 24, 43]
    const points = handle.map((v, i) => (i % 2 ? v : 32 + side * (32 - v)))
    stroke(
      ink,
      points.map(v => v - 2),
      5
    )
    stroke(
      copper,
      points.map(v => v - 1),
      3
    )
    stroke(yellow, points)
    rect(32 - side * 23 - 1, 22, 3, 2, cream)
    rect(32 - side * 24 - 1, 30, 2, 3, white)
  }
  shape(gold, [16, 26, 23, 22, 29, 20, 35, 20, 42, 22, 48, 26], ink)
  shape(yellow, [19, 25, 28, 22, 33, 21, 29, 25])
  stroke(cream, [24, 24, 29, 22])
  stroke(brown, [35, 22, 40, 25])
  // Hammered metal reflects the ceiling lights in a row of chevrons.
  shape(copper, [17, 27, 47, 27, 45, 36, 41, 43, 35, 48, 29, 48, 23, 43, 19, 36], ink)
  shape(gold, [19, 29, 43, 29, 41, 37, 38, 43, 33, 46, 29, 46, 23, 40, 20, 35])
  shape(yellow, [21, 30, 36, 30, 34, 45, 30, 45, 25, 41, 22, 36])
  for (const x of [20, 28, 36]) {
    stroke(brown, [x, 30, x + 4, 34, x + 8, 30], 2)
    stroke(cream, [x, 29, x + 4, 33, x + 8, 29])
  }
  stroke(cream, [23, 36, 26, 40, 30, 43], 2)
  stroke(yellow, [43, 35, 40, 40])
  box(15, 25, 35, 4, gold)
  rect(17, 26, 23, 1, cream)
  rect(22, 27, 5, 1, white)
  box(27, 46, 11, 4, gold)
  rect(29, 47, 4, 2, yellow)
  shape(gold, [29, 49, 35, 49, 36, 52, 43, 55, 21, 55, 28, 52], ink)
  stroke(cream, [30, 50, 30, 52, 26, 54])
  box(19, 54, 27, 8, gold)
  box(22, 55, 21, 6, brown)
  rect(25, 57, 14, 1, yellow)
  rect(29, 59, 6, 1, cream)
  rect(18, 60, 29, 2, ink)
  rect(20, 60, 25, 1, copper)
  glint(16, 23)
  glint(53, 43, yellow)
}
goldTrophy()

// Jerseys share the same cut. The number, piping, shoulder flashes and fabric all vary.
function jersey(index, cloth, light, shade, deep, trim, rim) {
  const { shape, stroke, rect, box, print, oval } = cell(index)
  if (index === 1) {
    for (const [far, c, r] of [
      [true, '643893', 'e2a0ff'],
      [false, navy, 'd53a47'],
    ]) {
      const { shape, stroke } = cell(1, far ? 9 : -9)
      shape(
        c,
        [13, 8, 24, 4, 32, 11, 40, 4, 50, 8, 50, 18, 52, 26, 52, 53, 11, 53, 11, 26, 13, 18],
        ink
      )
      stroke(r, [14, 9, 14, 20, 12, 26, 12, 51], 2)
      stroke(r, [47, 9, 47, 19, 49, 26, 49, 51], 2)
      stroke(ink, [15, 50, 48, 50])
    }
  }
  shape(
    deep,
    [
      11, 8, 23, 3, 40, 3, 52, 8, 51, 16, 53, 22, 55, 24, 54, 60, 48, 61, 15, 61, 9, 60, 8, 24, 10,
      22, 12, 16,
    ],
    ink
  )
  shape(
    cloth,
    [
      13, 9, 22, 5, 29, 13, 34, 13, 41, 5, 50, 9, 49, 17, 51, 23, 53, 25, 52, 59, 11, 59, 10, 25,
      13, 17,
    ]
  )
  shape(shade, [50, 18, 48, 25, 49, 27, 47, 38, 44, 41, 47, 50, 45, 57, 51, 58, 52, 25])
  shape(light, [16, 10, 21, 7, 19, 24, 16, 27, 14, 38, 13, 26])
  stroke(light, [21, 15, 25, 19, 32, 20, 39, 18, 42, 14])
  rect(25, 5, 14, 2, shade)
  rect(30, 6, 4, 2, light)
  for (const mirror of [false, true]) {
    const stripe = (c, points, size = 1) =>
      stroke(
        c,
        points.map((p, i) => (mirror && !(i % 2) ? 64 - size - p : p)),
        size
      )
    stripe(trim, [14, 8, 14, 17, 12, 23, 9, 25, 10, 58], 2)
    stripe(rim, [16, 8, 16, 18, 14, 24, 12, 26, 13, 58])
    stripe(trim, [22, 5, 24, 11, 28, 15, 31, 16], 2)
    stripe(rim, [20, 6, 22, 12, 26, 16, 31, 18])
  }
  if (index === 1) {
    shape(sky, [12, 42, 50, 30, 50, 41, 12, 53])
    shape(blue, [12, 51, 50, 39, 50, 41, 12, 53])
    stroke(ice, [12, 41, 50, 29])
    print('UNDSPTD', 18, 23, '872638')
    for (const x of [27, 36]) {
      print('7', x, 35, ink, 2, white)
      rect(x + 1, 36, 4, 1, red)
    }
    oval(44, 54, 3, 3, navy)
    oval(44, 54, 2, 2, ice)
    rect(44, 53, 1, 3, navy)
  } else if (index === 7) {
    print('FLO', 21, 22, orange, 2, ink)
    print('5', 27, 36, orange, 3, ink)
    stroke(rim, [12, 54, 51, 54])
    stroke(trim, [12, 56, 50, 56], 2)
  } else {
    shape(
      white,
      [
        22, 34, 25, 31, 25, 29, 23, 27, 23, 25, 26, 25, 26, 22, 29, 20, 34, 20, 37, 22, 37, 25, 40,
        25, 40, 27, 38, 29, 38, 31, 41, 34, 37, 35, 36, 37, 33, 36, 30, 36, 27, 37, 26, 35,
      ],
      ink
    )
    if (index === 14) {
      print('4', 28, 40, white, 3, navy)
    } else {
      print('4', 28, 41, white, 2, ink)
      stroke(rim, [12, 54, 51, 54])
      stroke(trim, [12, 56, 50, 56], 2)
    }
  }
  stroke(deep, [13, 59, 50, 59])
  box(15, 54, 7, 4, ice)
  rect(16, 55, 2, 2, rim)
  rect(18, 55, 3, 1, white)
}
jersey(1, 'eee7db', white, ice, steel, navy, sky)
jersey(7, '233568', slate, '1b2148', ink, orange, white)
jersey(14, 'ffde2d', cream, 'f1a927', copper, white, navy)
jersey(16, '292739', slate, '201832', ink, white, steel)

function hat() {
  const { oval, shape, stroke, rect } = cell(4)
  oval(32, 49, 29, 12, ink)
  oval(32, 49, 28, 10, copper)
  oval(32, 47, 28, 10, gold)
  oval(31, 46, 26, 9, yellow)
  oval(34, 45, 20, 8, copper)
  shape(
    gold,
    [
      13, 43, 14, 34, 17, 27, 23, 22, 29, 20, 36, 20, 42, 22, 47, 27, 50, 34, 51, 43, 46, 47, 37,
      49, 26, 49, 17, 46,
    ],
    ink
  )
  shape(yellow, [15, 39, 17, 30, 22, 25, 27, 23, 37, 22, 42, 25, 45, 31, 46, 39, 33, 43])
  stroke(cream, [19, 31, 22, 27, 28, 24, 35, 23], 2)
  for (const [x, y] of [
    [8, 48],
    [12, 51],
    [18, 53],
    [23, 54],
    [29, 55],
    [42, 54],
    [48, 53],
    [53, 50],
    [55, 47],
    [24, 32],
    [29, 30],
    [35, 28],
    [40, 31],
    [43, 34],
    [20, 36],
  ]) {
    rect(x, y, 2, 1, copper)
    rect(x + 1, y + 1, 2, 1, cream)
  }
  shape(
    red,
    [14, 34, 22, 37, 32, 38, 42, 37, 49, 34, 50, 42, 43, 46, 33, 48, 24, 47, 14, 43],
    brown
  )
  stroke('ff6447', [16, 36, 22, 38, 33, 39], 2)
  stroke('8e2336', [17, 43, 25, 45, 34, 46, 44, 44], 2)
  stroke(cream, [6, 46, 10, 43, 12, 43])
  stroke(yellow, [20, 57, 29, 58, 39, 58])
  // Folded ribbon ends drape over the brim.
  shape(
    red,
    [41, 44, 48, 42, 57, 54, 52, 52, 52, 55, 47, 49, 48, 61, 44, 58, 42, 60, 40, 50],
    brown
  )
  stroke('ff7353', [42, 47, 44, 55], 2)
  stroke('ff7353', [48, 46, 53, 51])
  oval(44, 44, 4, 4, brown)
  oval(44, 43, 3, 3, red)
  rect(42, 41, 2, 2, 'ff8d5c')
}
hat()

// The overlapping pair shares a sole and tongue. Each upper gets its own paneling.
function pair(index, upper, shadow, shine, sole, heel, laces) {
  for (const rear of [true, false]) {
    const { shape, stroke, rect, oval } = cell(index, rear ? 9 : 2, rear ? 14 : 32)
    shape(
      upper,
      [
        0, 21, 3, 17, 12, 14, 19, 10, 25, 3, 26, 0, 31, 1, 33, 7, 38, 8, 43, 5, 45, 1, 48, 2, 48, 7,
        51, 15, 51, 22, 47, 25, 33, 26, 28, 28, 12, 29, 4, 27, 0, 24,
      ],
      ink
    )
    shape(
      shadow,
      [2, 21, 13, 19, 24, 12, 29, 6, 34, 9, 40, 9, 46, 5, 50, 16, 49, 21, 34, 24, 12, 26]
    )
    shape(ink, [29, 4, 33, 7, 39, 8, 45, 4, 41, 10, 35, 11, 31, 9])
    stroke(shine, [27, 2, 29, 2, 31, 6], 2)
    stroke(shine, [3, 18, 13, 15, 20, 11, 25, 6])
    shape(heel, [37, 13, 46, 7, 50, 15, 49, 20, 35, 22])
    if (index === 3) {
      // Winged counters and lime stitching on the green pair.
      shape(upper, [19, 20, 28, 11, 31, 15, 43, 11, 41, 15, 31, 20])
      for (let i = 0; i < 3; i++) stroke(shine, [23 + i * 4, 19, 29 + i * 4, 15, 31 + i * 4, 11])
      stroke(ink, [44, 10, 46, 15, 45, 19])
      stroke(laces, [34, 19, 41, 16, 44, 13], 2)
      stroke(shine, [10, 18, 16, 18, 19, 20])
    } else if (index === 6) {
      shape(white, [11, 18, 21, 15, 31, 9, 40, 12, 36, 18, 26, 21, 17, 22])
      oval(36, 15, 5, 5, ink)
      oval(36, 15, 3, 3, ice)
      stroke(ink, [34, 14, 36, 16, 38, 14])
      stroke(white, [43, 9, 46, 8, 48, 14], 2)
      stroke(slate, [20, 19, 24, 19, 28, 16])
    } else if (index === 12) {
      shape(upper, [12, 18, 23, 16, 34, 12, 43, 11, 46, 18, 31, 21, 18, 22])
      for (let i = 0; i < 4; i++) stroke(shadow, [19 + i * 5, 16 - i, 23 + i * 5, 20 - i], 2)
      stroke(shine, [28, 8, 33, 12, 39, 12, 44, 10], 2)
    } else {
      shape(white, [10, 17, 20, 17, 32, 10, 44, 11, 38, 18, 24, 21, 14, 22])
      stroke(heel, [22, 19, 28, 17, 35, 12], 2)
      stroke(shadow, [42, 10, 45, 10, 47, 14], 2)
    }
    for (let i = 0; i < 4; i++) {
      stroke(ink, [14 + i * 3, 14 - i * 2, 18 + i * 3, 16 - i * 2], 2)
      stroke(laces, [14 + i * 3, 13 - i * 2, 18 + i * 3, 15 - i * 2], 2)
    }
    shape(
      shadow,
      [
        1, 21, 9, 23, 17, 23, 28, 21, 33, 19, 44, 19, 51, 16, 52, 21, 49, 24, 42, 26, 32, 27, 26,
        29, 9, 29, 2, 26, 0, 24,
      ],
      ink
    )
    shape(
      sole,
      [2, 22, 10, 24, 19, 24, 31, 21, 43, 20, 50, 18, 50, 21, 43, 23, 32, 24, 23, 27, 10, 27, 3, 25]
    )
    stroke(shine, [4, 23, 11, 25, 19, 25, 27, 23])
    stroke(heel, [34, 22, 43, 21, 47, 20], 2)
    for (const x of [8, 12, 16, 20]) rect(x, 27, 1, 1, shadow)
  }
}
pair(3, '93d830', '216c40', 'ccff6b', '4ab445', '4cba37', yellow)
pair(6, white, slate, white, cream, 'ef5293', ice)
pair(12, '63d0c2', '157784', 'b9ffff', '4dc7c0', '279caa', '9cf4ed')
pair(15, cream, 'c98221', white, white, 'ffcb1e', yellow)

function headphones() {
  const { oval, stroke, shape, rect } = cell(5)
  const band = [7, 41, 7, 29, 10, 19, 16, 12, 24, 8, 32, 7, 39, 8, 47, 12, 53, 19, 56, 29, 56, 41]
  for (const [size, c] of [
    [9, ink],
    [6, blue],
    [3, sky],
  ]) {
    stroke(
      c,
      band.map((v, i) => v - Math.floor(size / 2) - (i % 2 && size === 3 ? 1 : 0)),
      size
    )
  }
  stroke(cyan, [12, 17, 17, 11, 24, 7, 32, 6, 38, 7], 2)
  stroke(navy, [17, 16, 24, 12, 31, 11, 40, 12, 46, 16], 3)
  for (const mirror of [false, true]) {
    const path = points => points.map((p, i) => (mirror && !(i % 2) ? 63 - p : p))
    const x = mirror ? 55 : 8
    rect(x - 3, 28, 7, 13, ink)
    rect(x - 2, 29, 5, 9, steel)
    rect(x - 1, 29, 2, 7, ice)
    oval(x + (mirror ? -5 : 5), 46, 11, 12, ink)
    oval(x + (mirror ? -5 : 5), 46, 9, 10, teal)
    oval(x + (mirror ? -4 : 4), 45, 8, 8, sky)
    oval(x + (mirror ? -4 : 4), 45, 6, 6, blue)
    shape(navy, path([12, 33, 18, 31, 22, 33, 28, 56, 26, 60, 21, 61, 17, 59, 10, 37]), ink)
    shape(slate, path([12, 35, 17, 33, 23, 55, 21, 58, 18, 57]))
    stroke(ice, path([12, 36, 16, 34, 18, 36]))
    stroke(teal, path([13, 38, 18, 55]), 2)
    stroke(cyan, path([5, 43, 7, 40, 9, 39]))
    stroke(mint, path([6, 45, 7, 48, 10, 50]))
    rect(x - 1, 31, 3, 2, yellow)
  }
}
headphones()

function consoleTower() {
  const { shape, stroke, rect, oval } = cell(8)
  // The three-quarter view shows both flared fins and the black face between them.
  oval(32, 58, 19, 3, ink)
  oval(32, 57, 17, 2, slate)
  oval(32, 57, 14, 1, navy)
  shape(steel, [35, 8, 49, 2, 47, 15, 45, 30, 48, 54, 41, 57, 36, 31], ink)
  shape(white, [39, 8, 47, 5, 45, 18, 43, 30, 46, 53, 43, 54])
  shape(ink, [22, 5, 41, 6, 45, 10, 43, 29, 43, 56, 33, 59, 21, 46])
  shape(navy, [28, 8, 40, 8, 43, 11, 40, 31, 40, 55, 35, 56])
  stroke(sky, [38, 7, 42, 8, 44, 11, 42, 27])
  stroke(cyan, [41, 9, 43, 11, 42, 18])
  shape(slate, [31, 10, 39, 11, 41, 13, 34, 20])
  stroke(steel, [34, 11, 39, 12])
  rect(36, 30, 4, 2, ink)
  rect(37, 31, 2, 1, steel)
  rect(37, 35, 2, 2, ink)
  rect(37, 36, 1, 1, sky)
  rect(37, 52, 3, 1, sky)
  // The disc drive flares out below the waist of the far plate.
  shape(ice, [43, 28, 47, 34, 49, 41, 49, 53, 42, 56], ink)
  shape(white, [44, 33, 47, 41, 47, 52, 44, 54])
  rect(44, 38, 2, 13, ink)
  rect(46, 41, 1, 9, white)
  // A blue vent follows the edge of the near shell, brightest at its crown.
  stroke(blue, [28, 6, 31, 13, 34, 28, 35, 47], 2)
  stroke(sky, [29, 6, 32, 13, 34, 27])
  stroke(cyan, [28, 6, 31, 13, 33, 26])
  shape(ice, [15, 10, 27, 1, 31, 19, 33, 36, 34, 58, 23, 56, 12, 52, 15, 32], ink)
  shape(white, [17, 11, 26, 4, 29, 19, 30, 35, 32, 54, 24, 53, 14, 50, 17, 32])
  shape('dfe9fa', [17, 35, 29, 25, 30, 38, 31, 51, 22, 51, 15, 49])
  stroke(white, [18, 41, 17, 48, 23, 50])
  rect(20, 10, 2, 8, navy)
  rect(22, 11, 2, 1, navy)
  rect(23, 12, 2, 3, navy)
  stroke(ink, [19, 15, 17, 16, 19, 17])
  stroke(navy, [22, 17, 25, 16, 26, 17, 22, 19])
}
consoleTower()

function controller() {
  const { shape, stroke, oval, rect } = cell(9)
  shape(
    navy,
    [
      3, 53, 5, 35, 11, 22, 18, 20, 24, 23, 39, 23, 45, 20, 52, 22, 58, 35, 60, 53, 54, 58, 42, 50,
      21, 50, 9, 58,
    ],
    ink
  )
  shape(
    ice,
    [
      3, 60, 2, 52, 5, 36, 9, 26, 17, 23, 23, 25, 40, 25, 46, 23, 54, 26, 58, 36, 61, 52, 60, 60,
      56, 61, 51, 58, 45, 48, 40, 41, 23, 41, 18, 48, 12, 58, 7, 61,
    ],
    ink
  )
  shape(
    white,
    [
      4, 55, 5, 41, 10, 28, 18, 25, 24, 27, 41, 27, 46, 25, 53, 27, 58, 42, 59, 55, 55, 55, 49, 44,
      42, 40, 21, 40, 14, 44, 8, 56,
    ]
  )
  shape(navy, [16, 43, 22, 37, 42, 37, 47, 43, 43, 48, 21, 48], ink)
  shape(slate, [19, 26, 44, 26, 40, 38, 24, 38], ink)
  stroke(sky, [19, 27, 23, 38, 40, 38, 44, 27])
  stroke(steel, [21, 27, 42, 27])
  for (const x of [23, 40]) {
    oval(x, 44, 6, 6, ink)
    oval(x, 43, 4, 4, steel)
    oval(x, 44, 4, 4, slate)
    oval(x, 44, 3, 3, navy)
  }
  rect(12, 29, 4, 12, ink)
  rect(8, 33, 12, 4, ink)
  rect(13, 30, 2, 9, slate)
  rect(9, 34, 9, 2, slate)
  for (const [x, y, c] of [
    [49, 30, mint],
    [49, 40, sky],
    [44, 35, 'ee92ce'],
    [54, 35, 'ff755b'],
  ]) {
    oval(x, y, 2, 2, navy)
    rect(x - 1, y - 1, 2, 2, c)
  }
  rect(30, 42, 4, 3, ice)
  rect(29, 46, 6, 1, sky)
  stroke(ice, [6, 45, 9, 39])
  stroke(ice, [54, 41, 57, 47])
}
controller()

function laptop() {
  const { rect, box, shape, stroke, oval } = cell(10)
  box(7, 17, 50, 39, slate)
  rect(9, 18, 46, 1, steel)
  box(10, 21, 44, 31, '182041')
  rect(11, 22, 42, 4, blue)
  rect(13, 23, 8, 1, cyan)
  rect(45, 23, 2, 2, yellow)
  rect(49, 23, 2, 2, mint)
  for (let y = 30; y <= 48; y += 6) rect(13, y, 21, 1, slate)
  for (const [i, h] of [5, 8, 6, 10, 15, 12, 18].entries()) {
    rect(14 + i * 3, 48 - h, 2, h, teal)
    rect(14 + i * 3, 48 - h, 2, Math.ceil(h * 0.5), cyan)
  }
  stroke(orange, [13, 39, 17, 35, 20, 36, 24, 32, 28, 34, 33, 29], 2)
  oval(43, 35, 7, 7, slate)
  oval(43, 35, 6, 6, cyan)
  shape(orange, [43, 29, 43, 35, 49, 37, 49, 33, 47, 30])
  oval(43, 35, 4, 4, navy)
  rect(38, 45, 11, 1, steel)
  rect(38, 47, 7, 1, ice)
  rect(31, 19, 2, 1, ice)
  shape(steel, [7, 53, 56, 53, 61, 58, 60, 60, 56, 61, 7, 61, 3, 60, 2, 58], ink)
  rect(4, 58, 56, 2, ice)
  rect(25, 58, 14, 2, slate)
  rect(13, 54, 38, 1, ink)
  rect(10, 56, 44, 1, slate)
  rect(54, 59, 3, 1, cyan)
}
laptop()

function patent() {
  const { rect, box, stroke, oval, glint, shape, print } = cell(11)
  box(8, 3, 48, 59, copper)
  box(9, 4, 46, 56, yellow, gold)
  box(12, 7, 40, 50, cream, brown)
  rect(13, 8, 36, 46, 'ffe8a7')
  rect(14, 9, 35, 44, white)
  box(15, 10, 34, 43, cream, gold)
  for (const [x, y] of [
    [10, 5],
    [53, 5],
    [10, 58],
    [53, 58],
  ])
    oval(x, y, 1, 1, white)
  stroke(white, [11, 55, 11, 6, 47, 6])
  rect(53, 10, 1, 45, copper)
  rect(16, 58, 32, 1, gold)
  print('PATENT', 20, 15, brown)
  rect(18, 12, 4, 1, gold)
  rect(42, 12, 4, 1, gold)
  rect(21, 21, 21, 1, gold)
  for (const [i, w] of [20, 25, 23, 16, 27, 23].entries())
    rect(i === 0 ? 21 : 18, 24 + i * 2, w, 1, i % 2 ? copper : brown)
  rect(18, 47, 11, 1, copper)
  stroke(brown, [18, 45, 22, 41, 21, 46, 25, 43, 26, 45, 30, 44])
  // Embossed medal and dovetailed satin ribbon.
  shape(
    red,
    [36, 42, 41, 43, 45, 41, 49, 55, 45, 53, 43, 56, 40, 49, 37, 55, 35, 52, 32, 54],
    brown
  )
  oval(40, 42, 7, 7, brown)
  oval(40, 42, 6, 6, gold)
  oval(39, 41, 5, 5, yellow)
  oval(40, 42, 4, 4, copper)
  oval(40, 42, 3, 3, gold)
  glint(40, 42, cream)
  glint(11, 9)
}
patent()

function books() {
  const { shape, stroke, rect, print } = cell(13)
  for (const [label, x, w, y, cover, shadow] of [
    ['CREATIVE', 3, 57, 48, yellow, gold],
    ['SMART', 7, 54, 34, white, ice],
    ['KIND', 4, 49, 20, cream, gold],
  ]) {
    const r = x + w - 8
    shape(
      shadow,
      [
        x,
        y + 11,
        x,
        y + 2,
        x + 2,
        y,
        x + 7,
        y - 3,
        x + w,
        y - 3,
        x + w,
        y + 9,
        r,
        y + 13,
        x + 3,
        y + 13,
      ],
      ink
    )
    shape(cover, [x + 1, y + 10, x + 1, y + 3, x + 3, y + 1, r, y + 1, r, y + 10])
    stroke(white, [x + 3, y + 2, r - 2, y + 2])
    stroke(copper, [r, y, r, y + 12])
    shape(white, [r + 2, y + 2, x + w - 1, y - 1, x + w - 1, y + 7, r + 2, y + 10])
    for (const offset of [4, 7]) stroke(shadow, [r + 3, y + offset, x + w - 1, y + offset - 2])
    for (const a of [x + 4, r - 4]) {
      rect(a, y + 1, 1, 11, copper)
      rect(a + 1, y + 1, 1, 11, white)
    }
    print(label, Math.round((x + r - label.length * 4 + 1) / 2), y + 4, navy)
  }
}
books()

function duffel() {
  const { shape, stroke, rect, oval, box, print } = cell(17)
  stroke(ink, [14, 34, 20, 17, 26, 14, 37, 14, 43, 17, 49, 34], 5)
  stroke(steel, [15, 34, 21, 18, 27, 15, 38, 15, 44, 18, 50, 34], 2)
  stroke(ink, [21, 31, 26, 21, 36, 21, 42, 31], 3)
  shape(blue, [3, 56, 2, 41, 4, 32, 11, 27, 48, 27, 57, 30, 61, 37, 61, 56, 56, 61, 7, 61], ink)
  shape(navy, [4, 52, 11, 46, 48, 40, 59, 44, 60, 55, 55, 60, 8, 60])
  shape(sky, [5, 34, 12, 28, 46, 28, 53, 31, 48, 34, 12, 34])
  stroke(ice, [9, 31, 12, 29, 45, 29])
  stroke(navy, [9, 33, 12, 32, 48, 32])
  rect(39, 32, 2, 4, yellow)
  for (const x of [4, 47]) {
    shape(
      navy,
      [x, 40, x + 3, 36, x + 9, 36, x + 12, 39, x + 12, 53, x + 10, 56, x + 2, 56, x, 53],
      ink
    )
    rect(x + 2, 39, 9, 12, slate)
    rect(x + 2, 39, 9, 2, steel)
    rect(x + 2, 41, 9, 1, ink)
    rect(x + 8, 41, 1, 3, gold)
  }
  for (const x of [17, 41]) {
    box(x, 29, 6, 29, navy)
    rect(x + 1, 30, 1, 25, steel)
    box(x - 1, 34, 8, 5, slate)
    rect(x, 35, 6, 1, ice)
  }
  oval(32, 46, 9, 9, navy)
  oval(32, 45, 8, 8, cream)
  oval(32, 45, 7, 7, orange)
  print('77', 29, 43, ink)
  stroke(orange, [7, 57, 56, 57], 2)
}
duffel()

function clipboard() {
  const { box, shape, stroke, oval, rect } = cell(18, -2)
  box(8, 8, 44, 54, brown)
  box(9, 9, 42, 50, copper, gold)
  box(12, 12, 36, 44, white)
  rect(13, 14, 2, 41, cream)
  rect(15, 53, 31, 2, cream)
  oval(30, 8, 5, 5, ink)
  oval(30, 8, 4, 4, steel)
  oval(30, 8, 2, 2, ink)
  box(19, 9, 23, 8, steel)
  rect(20, 10, 21, 2, ice)
  rect(22, 14, 17, 1, slate)
  box(16, 21, 28, 30, white, steel)
  box(24, 21, 12, 13, cream, steel)
  oval(30, 33, 5, 4, steel)
  oval(30, 33, 4, 3, white)
  stroke(steel, [16, 30, 20, 37, 26, 40, 34, 40, 40, 37, 43, 30])
  rect(27, 23, 7, 1, red)
  for (const [x, y] of [
    [21, 28],
    [33, 32],
    [21, 44],
  ]) {
    stroke(red, [x - 2, y - 2, x + 2, y + 2], 2)
    stroke(red, [x - 2, y + 2, x + 2, y - 2], 2)
  }
  for (const [x, y] of [
    [29, 28],
    [40, 26],
    [26, 36],
    [37, 42],
  ]) {
    oval(x, y, 3, 3, blue)
    oval(x, y, 1, 1, white)
  }
  stroke(navy, [26, 46, 31, 45, 34, 42, 36, 37, 37, 31])
  stroke(navy, [34, 34, 37, 31, 39, 34])
  shape(yellow, [39, 59, 41, 49, 54, 14, 56, 13, 60, 15, 60, 18, 47, 53], ink)
  stroke(gold, [45, 51, 56, 20], 2)
  stroke(cream, [43, 49, 53, 21])
  shape('ee6584', [53, 18, 55, 14, 59, 16, 58, 20], brown)
  stroke(slate, [53, 19, 57, 21], 2)
  stroke(ice, [53, 19, 57, 21])
  shape(cream, [41, 54, 42, 50, 46, 52, 43, 55])
}
clipboard()

function cassette() {
  const { box, shape, stroke, oval, rect } = cell(19)
  shape(slate, [2, 24, 4, 22, 59, 22, 61, 24, 61, 59, 59, 61, 4, 61, 2, 59], ink)
  stroke(steel, [3, 45, 3, 25, 5, 23, 58, 23])
  rect(4, 58, 56, 2, navy)
  box(5, 25, 54, 27, cream)
  rect(6, 33, 52, 5, orange)
  rect(6, 38, 52, 5, red)
  rect(6, 43, 52, 4, '933e61')
  rect(6, 47, 52, 4, navy)
  rect(9, 30, 34, 1, brown)
  stroke(blue, [12, 29, 15, 27, 14, 29, 19, 27, 19, 29, 23, 28, 25, 29, 31, 28])
  rect(49, 27, 6, 4, navy)
  box(12, 35, 40, 13, ink, cream)
  box(25, 38, 14, 7, teal)
  rect(29, 39, 6, 5, ice)
  rect(31, 39, 2, 5, white)
  for (const x of [19, 45]) {
    oval(x, 41, 5, 5, steel)
    oval(x, 41, 4, 4, ice)
    oval(x, 41, 3, 3, navy)
    rect(x - 1, 37, 2, 2, white)
    rect(x - 1, 44, 2, 2, white)
    rect(x - 4, 40, 2, 2, white)
    rect(x + 3, 40, 2, 2, white)
  }
  shape(navy, [11, 60, 15, 52, 49, 52, 53, 60], ink)
  stroke(steel, [16, 54, 48, 54])
  for (const x of [19, 25, 39, 45]) oval(x, 57, 2, 2, ink)
  for (const x of [6, 57]) oval(x, 56, 1, 1, ice)
}
cassette()

await atlas.save('gear')
