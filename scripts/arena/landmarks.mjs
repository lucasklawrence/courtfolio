import { sheet } from './pixels.mjs'

// Each 80 × 56 cell is drawn from the upper left. Keep its feet near row 53.
const atlas = sheet(320, 112)
const ink = '151126',
  navy = '282242',
  blue = '3e4777',
  ice = '9dcce0',
  sky = '6a92bf'
const red = 'cf3a36',
  sun = 'ff9b34',
  cream = 'fff1be',
  yellow = 'ffdb60',
  brown = '632f32'
const gold = 'e88a26',
  oak = 'a34c31',
  mint = '6be4bd'
function tile(index) {
  const x0 = (index % 4) * 80,
    y0 = Math.floor(index / 4) * 56
  return Object.fromEntries(
    ['box', 'rect', 'line', 'oval', 'dot'].map(name => [
      name,
      (x, y, ...args) => {
        if (name === 'line') {
          args[0] += x0
          args[1] += y0
        }
        atlas[name](x + x0, y + y0, ...args)
      },
    ])
  )
}
function bannerRack() {
  const { rect, box, line, oval, dot } = tile(0)
  rect(3, 5, 74, 4, ink)
  rect(4, 6, 72, 1, yellow)
  for (const x of [6, 55, 29]) {
    const main = x === 29
    const y = main ? 4 : 7
    const w = main ? 22 : 19
    const height = main ? 39 : 30
    const cloth = main ? 'ad2a33' : '253059'
    const trim = main ? yellow : 'ffc34a'
    for (let u = 0; u < w; u++) {
      const fall = Math.floor(Math.min(u, w - 1 - u) * 0.58)
      rect(x + u, y + 3, 1, height + fall, ink)
      if (u > 0 && u < w - 1) rect(x + u, y + 4, 1, height - 2 + fall, trim)
      if (u > 1 && u < w - 2) rect(x + u, y + 5, 1, height - 5 + fall, cloth)
    }
    for (const off of [2, w - 5]) box(x + off, y - 2, 4, 8, gold)
    rect(x + 2, y + 6, w - 4, 1, main ? 'e34a39' : blue)
    rect(x + 2, y + 7, 2, height - 7, main ? '8e2341' : '383e65')
    const cx = x + Math.floor(w / 2)
    if (main) {
      // A cup with inset handles and a little glint.
      for (const d of [-1, 1]) {
        box(cx + d * 6 - 3, 17, 7, 9, cream, gold)
        rect(cx + d * 6 - 2, 18, 5, 5, cloth)
        line(cx + d * 8, 24, cx + d * 3, 28, sun, 2)
      }
      rect(cx - 6, 15, 12, 10, gold)
      rect(cx - 5, 15, 9, 10, yellow)
      rect(cx - 4, 17, 2, 6, cream)
      rect(cx - 7, 14, 14, 2, cream)
      oval(cx, 24, 5, 5, yellow)
      rect(cx - 2, 28, 4, 6, gold)
      rect(cx - 1, 28, 1, 6, cream)
      rect(cx - 5, 32, 10, 2, yellow)
      box(cx - 7, 34, 14, 5, navy)
      rect(cx - 4, 35, 8, 2, sun)
      rect(cx + 3, 9, 1, 7, cream)
      rect(cx, 12, 7, 1, cream)
    } else {
      for (let i = 0; i < 2; i++) {
        const dx = x + 4 + i * 6
        rect(dx, 18, 5, 2, yellow)
        rect(dx + 3, 20, 2, 3, yellow)
        rect(dx + 2, 23, 2, 2, yellow)
        rect(dx + 1, 25, 2, 3, yellow)
      }
      dot(cx, 14, cream)
      rect(cx - 4, 31, 9, 1, gold)
    }
  }
}
function portal(index, lockers) {
  const { box, rect, line, oval, dot } = tile(index)
  const metal = lockers ? '41639b' : '663442'
  const light = lockers ? '75a2d3' : 'c75c3b'
  const rim = lockers ? '9acbdf' : 'fa9a46'
  const color = lockers ? 'ffa13c' : '5fc1b1'
  // Steel doorway and receding corridor, with a lit exit between two doors.
  rect(3, 51, 74, 4, '23192f')
  box(7, 6, 66, 47, navy)
  rect(9, 8, 62, 42, metal)
  box(20, 7, 40, 46, ink)
  rect(24, 11, 31, 34, lockers ? '522647' : '214355')
  rect(28, 16, 23, 27, lockers ? 'a64336' : '31727d')
  rect(31, 20, 17, 23, lockers ? 'e46738' : '43a7a0')
  rect(34, 23, 11, 20, color)
  for (let i = 0; i < 11; i++) {
    rect(34 - i, 42 + i, 11 + i * 2, 1, i > 6 ? light : color)
  }
  rect(36, 25, 7, 2, cream)
  rect(33, 18, 13, 2, cream)
  rect(28, 12, 23, 2, rim)
  for (const x of [8, 59]) {
    for (let i = 0; i < 2; i++) {
      const u = x + 7 * i
      box(u, 11, 7, 40, metal)
      rect(u + 1, 12, 1, 38, light)
      rect(u + 1, 12, 5, 1, rim)
      for (let q = 0; q < 3; q++) rect(u + 2, 15 + q * 2, 3, 1, ink)
      rect(u + 4, 29, 1, 4, cream)
      rect(u + 2, 46, 3, 1, ink)
    }
  }
  for (const d of [-1, 1]) {
    const u = d === -1 ? 22 : 55
    rect(u, 11, 3, 40, ink)
    rect(u + 1, 11, 1, 39, rim)
    line(u + 1, 47, d === -1 ? 34 : 45, 42, ink)
  }
  box(6, 2, 68, 11, metal)
  rect(8, 3, 64, 2, light)
  rect(10, 4, 60, 1, rim)
  rect(7, 11, 66, 1, ink)
  rect(24, 50, 32, 2, rim)
  if (lockers) {
    // A home jersey hanging on the open locker.
    box(3, 31, 16, 17, navy)
    rect(5, 29, 4, 4, cream)
    rect(13, 29, 4, 4, cream)
    rect(5, 32, 12, 13, 'f0e7ce')
    rect(5, 39, 12, 5, '2876ad')
    for (const x of [7, 12]) {
      rect(x, 34, 3, 1, navy)
      rect(x + 2, 35, 1, 2, navy)
      rect(x + 1, 37, 1, 2, navy)
    }
    rect(5, 44, 12, 1, cream)
    oval(68, 48, 6, 6, ink)
    oval(68, 48, 5, 5, 'ea5b24')
    line(64, 46, 72, 50, brown)
    line(70, 44, 66, 52, brown)
    dot(66, 45, cream)
  } else {
    // Squat rack silhouette and two sets of bumper plates.
    for (const x of [28, 49]) {
      rect(x, 32, 2, 17, ink)
      rect(x - 2, 49, 6, 2, ink)
    }
    rect(24, 37, 32, 2, ink)
    rect(24, 37, 32, 1, ice)
    for (const x of [25, 50]) {
      box(x, 32, 4, 12, navy)
      rect(x + 1, 33, 1, 9, sky)
    }
    for (const x of [4, 63]) {
      box(x, 38, 13, 16, ink)
      for (const u of [x + 1, x + 7]) {
        box(u, 39, 5, 13, blue)
        rect(u + 1, 40, 2, 3, ice)
        rect(u + 1, 48, 2, 2, '454568')
      }
    }
  }
}
function chalk() {
  const { rect, box, oval, line, dot } = tile(3)
  for (const x of [22, 54]) {
    box(x, 34, 4, 18, sky)
    box(x - 6, 49, 16, 4, blue)
    for (const u of [x - 4, x + 6]) oval(u, 53, 2, 2, ink)
  }
  box(11, 5, 58, 36, brown)
  rect(12, 6, 56, 2, 'e49747')
  rect(13, 8, 54, 30, '236052')
  rect(14, 9, 52, 2, '163e44')
  rect(13, 12, 1, 25, '4f8567')
  for (const x of [17, 60]) rect(x, 13, 1, 20, '83b492')
  rect(17, 13, 44, 1, '83b492')
  rect(17, 32, 44, 1, '83b492')
  rect(38, 14, 1, 18, '83b492')
  for (const [x, y] of [
    [22, 17],
    [31, 26],
    [51, 18],
    [53, 28],
    [43, 24],
  ]) {
    line(x - 2, y - 2, x + 2, y + 2, 'ffb348')
    line(x + 2, y - 2, x - 2, y + 2, 'ffb348')
  }
  for (const [x, y] of [
    [22, 25],
    [29, 17],
    [48, 26],
    [55, 20],
    [37, 19],
  ]) {
    oval(x, y, 2, 2, cream)
    dot(x, y, '236052')
  }
  line(29, 21, 34, 25, 'a3e4c7')
  line(34, 25, 45, 16, 'a3e4c7')
  rect(42, 16, 4, 1, cream)
  rect(45, 16, 1, 4, cream)
  box(9, 38, 62, 4, oak)
  rect(10, 39, 60, 1, sun)
  rect(49, 36, 8, 2, cream)
  rect(35, 35, 10, 3, ink)
  rect(36, 35, 8, 1, 'c57850')
}
function terminal() {
  const { rect, box, line, dot } = tile(4)
  box(10, 43, 60, 9, blue)
  rect(11, 44, 58, 1, ice)
  for (const x of [14, 63]) rect(x, 52, 3, 3, ink)
  box(16, 5, 37, 31, sky)
  rect(17, 6, 35, 2, 'd4d7c6')
  rect(17, 8, 3, 24, 'a9abc0')
  box(20, 9, 29, 22, '293a52')
  rect(22, 11, 25, 18, '143842')
  rect(23, 12, 23, 2, '1c4e56')
  for (const d of [-1, 1]) {
    const x = 34 + d * 9
    line(x, 20, x - d * 4, 16, mint, 2)
    line(x, 20, x - d * 4, 24, mint, 2)
  }
  line(33, 26, 36, 14, 'ffd367', 2)
  rect(44, 32, 4, 1, mint)
  rect(28, 36, 12, 2, ink)
  box(54, 15, 13, 29, '915135')
  rect(55, 16, 11, 23, 'c0ac90')
  rect(56, 18, 9, 2, navy)
  rect(56, 22, 9, 1, brown)
  dot(63, 25, red)
  for (let i = 0; i < 3; i++) rect(56, 33 + i * 2, 8, 1, '81635c')
  box(19, 38, 31, 6, 'e8d5ae')
  for (let i = 0; i < 9; i++) rect(21 + i * 3, 39, 2, 2, blue)
  rect(26, 42, 12, 1, 'a08c86')
  line(67, 23, 71, 27, ink)
  line(71, 27, 71, 46, ink)
  line(71, 46, 65, 46, ink)
}
function counter(index, office) {
  const { box, rect, line, dot } = tile(index)
  const front = office ? '7d3741' : '303766',
    edge = office ? 'ce6335' : '476497'
  box(7, 32, 66, 22, front)
  rect(8, 33, 64, 3, ink)
  rect(9, 36, 62, 1, edge)
  for (const x of [10, 65]) {
    rect(x, 37, 5, 15, edge)
    rect(x + 1, 37, 1, 14, office ? sun : ice)
    for (const y of [38, 49]) dot(x + 3, y, ink)
  }
  rect(9, 51, 62, 1, ink)
  box(4, 29, 72, 7, brown)
  rect(5, 30, 70, 2, 'ffb758')
  rect(6, 32, 68, 2, 'bf5b3c')
  if (office) {
    // Gooseneck lamp, telephone, mail and a potted plant.
    box(9, 26, 16, 4, gold)
    line(14, 25, 9, 17, ink, 3)
    line(9, 17, 22, 9, ink, 3)
    line(15, 25, 10, 17, yellow)
    line(10, 17, 22, 10, yellow)
    rect(20, 8, 9, 4, ink)
    rect(18, 11, 13, 4, ink)
    rect(16, 14, 17, 3, ink)
    rect(19, 12, 11, 2, '4f9b77')
    rect(21, 9, 7, 3, '22665a')
    rect(17, 15, 15, 2, yellow)
    rect(19, 16, 11, 1, cream)
    box(29, 19, 19, 11, 'bc3833')
    box(27, 16, 23, 6, brown)
    rect(29, 17, 19, 2, 'ef5230')
    rect(29, 19, 5, 2, red)
    rect(44, 19, 5, 2, red)
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 2; j++) rect(35 + i * 3, 23 + j * 3, 2, 2, 'ffe2a2')
    rect(49, 26, 10, 3, cream)
    rect(50, 27, 9, 1, 'c8865b')
    for (const [x, y] of [
      [55, 13],
      [59, 9],
      [64, 6],
      [69, 10],
      [73, 14],
    ]) {
      line(64, 22, x, y, ink, 3)
      line(64, 22, x, y, '4d9760', 2)
      rect(x, y, 2, 3, '99c85c')
    }
    box(59, 20, 12, 10, oak)
    rect(60, 21, 10, 2, sun)
  } else {
    // Flip scoreboard, open ring binder and a pencil cup.
    box(6, 11, 26, 18, navy)
    rect(7, 12, 24, 2, blue)
    for (const x of [10, 21]) {
      box(x, 13, 8, 14, ink)
      rect(x + 1, 15, 6, 2, cream)
      rect(x + 5, 17, 2, 3, cream)
      rect(x + 3, 20, 2, 3, cream)
      rect(x + 2, 23, 2, 2, cream)
      rect(x + 2, 10, 1, 4, ice)
      rect(x + 5, 10, 1, 4, ice)
    }
    for (const x of [30, 46]) {
      box(x, 13, 17, 17, '3760c6')
      rect(x + 2, 15, 13, 12, 'f9de9f')
      rect(x + 2, 15, 13, 2, 'fffbce')
      for (let j = 0; j < 3; j++) rect(x + 4, 19 + j * 2, 8, 1, 'a27053')
    }
    for (let j = 0; j < 3; j++) rect(44, 17 + j * 4, 4, 1, ink)
    line(66, 12, 68, 22, yellow, 2)
    line(72, 11, 70, 23, red, 2)
    box(65, 19, 9, 11, blue)
    rect(66, 20, 7, 2, ice)
  }
}
bannerRack()
portal(1, false)
portal(2, true)
chalk()
terminal()
counter(5, true)
counter(6, false)
await atlas.save('landmarks')
