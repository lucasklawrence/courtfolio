import { sheet } from './pixels.mjs'

// Embroidered emblems appear on the cloth and next to the full achievement.
const s = sheet(24 * 6, 24 * 3)
const ink = '1b1230',
  gold = 'ffb72c',
  sun = 'ffe66a',
  white = 'fff9db',
  amber = 'c05629',
  light = 'a9e6ed',
  blue = '3266aa',
  red = 'e33c45',
  teal = '34ceaa',
  gray = '716081'
function patch(index) {
  const x = (index % 6) * 24,
    y = Math.floor(index / 6) * 24
  return {
    r: (u, v, w, h, c) => s.rect(u + x, v + y, w, h, c),
    b: (u, v, w, h, c) => s.box(u + x, v + y, w, h, c, ink),
    l: (u, v, a, d, c, w) => s.line(u + x, v + y, a + x, d + y, c, w),
    o: (u, v, a, d, c) => s.oval(u + x, v + y, a, d, c),
  }
}

for (const i of [0, 2]) {
  const { b, r, l, o } = patch(i)
  b(2, 5, 20, 6, amber)
  b(3, 6, 18, 4, ink)
  for (const x of [2, 19]) r(x + 1, 6, 1, 3, sun)
  b(10, 12, 4, 7, gold)
  b(6, 18, 12, 4, amber)
  r(8, 19, 8, 1, sun)
  o(12, 9, 6, 6, ink)
  o(12, 9, 5, 5, amber)
  b(6, 3, 12, 8, gold)
  r(7, 7, 10, 5, gold)
  r(8, 4, 2, 6, white)
  r(10, 10, 1, 2, sun)
  r(15, 4, 2, 7, amber)
  b(5, 2, 14, 4, sun)
  r(7, 3, 6, 1, white)
  if (i === 2) {
    o(12, 8, 5, 5, ink)
    o(12, 8, 4, 4, 'f3762c')
    l(8, 8, 16, 8, ink)
    l(11, 4, 13, 12, ink)
    r(9, 6, 2, 1, white)
  }
}
for (const i of [1, 4]) {
  const { r, l } = patch(i)
  const fill = i === 4 ? sun : white
  const rows = [1, 1, 2, 2, 3, 3, 10, 10, 9, 8, 7, 6, 6, 6, 7, 7, 7, 8, 8]
  for (const [y, w] of rows.entries()) {
    const start = Math.max(0, Math.floor((y - 12) * 1.4))
    for (const side of [-1, 1]) for (let j = start; j <= w; j++) r(11 + j * side, y + 2, 2, 2, ink)
  }
  for (let y = 1; y < 18; y++) {
    const w = Math.min(rows[y], rows[y + 1] + 1, rows[y - 1] + 1) - 1
    const start = y > 12 ? Math.ceil((y - 12) * 1.45) : 0
    for (const side of [-1, 1])
      for (let j = start; j <= w; j++)
        r(11 + j * side, y + 2, 2, 1, side < 0 ? fill : i === 4 ? gold : light)
  }
  if (i === 1) {
    r(9, 8, 6, 2, ink)
    r(9, 10, 2, 2, ink)
    r(9, 11, 6, 1, ink)
    r(13, 12, 2, 2, ink)
    r(9, 14, 6, 1, ink)
  } else l(6, 9, 12, 9, white)
}
{
  const { o, r, l } = patch(3)
  o(12, 12, 9, 9, ink)
  o(12, 12, 8, 8, 'e35f24')
  o(10, 10, 6, 6, 'ff9135')
  for (const [x, y, u, v] of [
    [5, 7, 19, 16],
    [7, 19, 16, 5],
    [4, 14, 9, 14],
    [9, 14, 14, 19],
    [11, 4, 15, 10],
    [15, 10, 20, 10],
  ])
    l(x, y, u, v, ink)
  r(7, 7, 3, 1, white)
  r(8, 6, 2, 1, sun)
}
{
  const { b, r, l, o } = patch(5)
  for (let x = 3; x <= 20; x++) {
    const y = Math.round(5 + Math.min(x - 3, 20 - x, Math.abs(x - 11.5)) * 1.5)
    r(x, y, 1, 18 - y, ink)
    if (x > 3 && x < 20) r(x, y + 2, 1, 16 - y, x < 12 ? sun : gold)
  }
  for (const x of [3, 12, 20]) {
    o(x, 5, 2, 2, ink)
    o(x, 5, 1, 1, white)
  }
  b(3, 16, 18, 4, amber)
  l(5, 17, 18, 17, sun)
  for (const x of [6, 11, 16]) b(x, 11, 3, 4, red)
}
{
  const { b, l } = patch(6)
  for (let i = 0; i < 3; i++) b(3 + i * 5, 16 - i * 3, 5, 6 + i * 3, i === 2 ? teal : light)
  for (const [color, w, a] of [
    [ink, 4, 0],
    [sun, 2, 1],
  ]) {
    for (const [x, y, u, v] of [
      [2, 11, 8, 5],
      [8, 5, 11, 8],
      [11, 8, 18, 1],
      [13, 1, 18, 1],
      [18, 1, 18, 6],
    ])
      l(x + a, y + a, u + a, v + a, color, w)
  }
}
{
  const { b, o, r } = patch(7)
  b(5, 3, 15, 17, white)
  b(3, 2, 17, 5, sun)
  b(3, 17, 17, 4, gold)
  for (const y of [8, 10, 12, 14]) r(8, y, y === 14 ? 3 : 9, 1, gray)
  r(13, 17, 6, 6, ink)
  r(14, 17, 4, 5, red)
  o(16, 16, 4, 4, ink)
  o(16, 16, 3, 3, red)
  o(16, 16, 1, 1, sun)
}
{
  const { r, l, o } = patch(8)
  for (let y = 2; y <= 14; y++) {
    const w = Math.min(5, Math.floor((y - 2) / 1.6) + 1)
    r(12 - w, y, w * 2, 1 + y * 0.3, ink)
    r(13 - w, y + 1, w * 2 - 2, 1, y < 6 ? red : white)
  }
  for (const side of [-1, 1]) {
    l(12 + side * 4, 12, 12 + side * 8, 17, ink, 2)
    l(12 + side * 4, 14, 12 + side * 8, 18, ink)
    l(12 + side * 5, 14, 12 + side * 7, 16, red)
  }
  o(12, 10, 2, 2, ink)
  o(12, 10, 1, 1, teal)
  r(9, 18, 6, 2, 'fa5f1f')
  r(11, 18, 2, 5, sun)
}
{
  const { r, b } = patch(9)
  b(2, 4, 9, 6, gold)
  b(2, 7, 20, 13, gold)
  b(4, 6, 15, 13, white)
  b(2, 10, 20, 10, 'ef892f')
  r(3, 11, 18, 2, sun)
  r(12, 15, 7, 2, white)
}
{
  const { b, r } = patch(10)
  b(1, 6, 22, 14, gray)
  b(2, 4, 18, 16, white)
  r(4, 6, 14, 2, blue)
  r(4, 10, 6, 5, red)
  for (const y of [10, 12, 14, 16]) r(y === 16 ? 4 : 12, y, y === 16 ? 14 : 6, 1, ink)
}
for (const i of [11, 12]) {
  const { r, l, b } = patch(i)
  const color = i === 11 ? blue : '138967'
  b(6, 10, 12, 8, color)
  for (let x = 1; x <= 22; x++) {
    const h = 6 - Math.floor(Math.abs(x - 11.5) / 2)
    r(x, 9 - h, 1, h * 2 + 1, ink)
    r(x, 10 - h, 1, h * 2 - 1, color)
  }
  l(12, 9, 20, 10, sun)
  l(20, 10, 20, 18, gold)
  b(19, 16, 4, 5, i === 11 ? sun : 'ff7634')
  r(10, 8, 4, 2, white)
}
{
  const { l, o, r } = patch(13)
  l(4, 17, 13, 8, ink, 4)
  l(5, 18, 12, 11, light, 2)
  o(15, 8, 6, 6, ink)
  o(15, 8, 5, 5, gray)
  o(14, 7, 4, 4, light)
  l(10, 5, 17, 12, ink)
  r(14, 4, 3, 2, white)
  l(5, 20, 10, 22, ink, 2)
  l(10, 22, 16, 19, ink)
}
{
  const { b, o, r } = patch(14)
  b(8, 10, 8, 11, 'ffc888')
  r(9, 12, 3, 7, white)
  b(5, 19, 14, 3, gold)
  r(11, 7, 2, 5, ink)
  o(12, 7, 4, 4, ink)
  o(12, 7, 3, 3, 'ff7324')
  r(11, 2, 2, 5, 'ff7324')
  r(13, 1, 2, 2, gold)
  r(11, 6, 2, 4, sun)
  r(12, 7, 1, 3, white)
}
for (const i of [15, 16, 17]) {
  const { r, l, b } = patch(i)
  b(3, 4, 18, 16, [blue, '186957', '813680'][i - 15])
  for (let x = 1; x <= 22; x++) {
    const h = 7 - Math.round((x - 11.5) ** 2 / 17)
    r(x, 12 - h, 1, h * 2, ink)
    r(x, 13 - h, 1, h * 2 - 2, x === 6 || x === 17 ? white : x < 10 ? 'e69042' : 'b64c29')
  }
  l(8, 11, 15, 11, white)
  for (const x of [9, 11, 13, 15]) r(x, 10, 1, 3, white)
  l(7, 6, 15, 6, gold)
}
await s.save('patches')
