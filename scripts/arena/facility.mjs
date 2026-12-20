// Regenerate the Training Facility's room layers with node scripts/arena/facility.mjs.
import { sheet, sunset } from './pixels.mjs'

const ink = '170f26',
  iron = '28203a',
  steel = '53516f',
  glint = '90889c'
const red = '864052',
  plum = '542d49',
  brass = 'd57645',
  amber = 'ffae4d',
  glow = 'fff0ac'

// The same skyline as the court, seen through a run of clerestory windows.
{
  const s = sheet(368, 52)
  const { rect, box, line, save } = s
  rect(0, 0, 368, 52, ink)
  sunset(s, 0, 3, 368, 44)
  for (let x = 0; x < 368; x += 46) {
    for (let i = 0; i < 4; i++) rect(x + 7 + i * 5, 5, 2, 37, 'ffeec820')
    rect(x, 6, 3, 39, iron)
    rect(x + 2, 6, 1, 39, plum)
    rect(x + 23, 6, 1, 39, iron)
    rect(x, 12, 46, 2, iron)
    rect(x, 36, 46, 2, iron)
  }
  for (let x = 0; x < 368; x += 92) {
    line(x, 3, x + 17, 44, ink, 2)
    line(x + 17, 44, x + 17, 41, plum)
    line(x + 90, 3, x + 73, 44, ink, 2)
    box(x - 4, 2, 9, 44, iron)
    rect(x + 2, 4, 2, 40, red)
  }
  for (const y of [0, 43]) {
    rect(0, y, 368, 9, ink)
    rect(0, y + 2, 368, 4, plum)
    rect(0, y + 2, 368, 1, red)
    for (let x = 1; x < 368; x += 11) rect(x, y + 3, 1, 1, brass)
  }
  for (let x = 46; x < 368; x += 92) {
    box(x - 19, 0, 38, 7, iron)
    rect(x - 15, 5, 30, 2, brass)
    rect(x - 14, 5, 28, 1, glow)
    rect(x - 16, 7, 32, 2, 'ffa46233')
  }
  await save('training-skyline')
}

// Brick fill doubles as the wall between bays on ultrawide screens.
{
  const { rect, random, save } = sheet(64, 56)
  rect(0, 0, 64, 56, '241830')
  for (let row = 0; row < 8; row++) {
    for (let i = -1; i < 4; i++) {
      const x = i * 16 + 8 * (row % 2),
        y = row * 7
      rect(x, y, 15, 6, ['542c43', '56293d', '693146', '602e42', '533047'][random(5)])
      rect(x + 1, y, 13, 1, '824058')
      rect(x + 1 + random(9), y + 2 + random(3), 4, 1, '47283e')
    }
  }
  await save('training-brick')
}

// A recessed opening. The three machines sit on the rubber floor inside it.
// Keep the exposed steel brackets aligned when the opening changes height.
{
  const { rect, box, dot, line, save } = sheet(108, 110)
  box(1, 1, 106, 109, iron)
  box(4, 4, 100, 105, steel)
  box(8, 7, 92, 101, ink)
  rect(11, 10, 86, 96, '292443')
  for (let x = 12; x < 97; x += 10) {
    rect(x, 11, 2, 79, '211a35')
    rect(x + 2, 12, 1, 78, '372e4c')
  }
  for (const y of [24, 27, 60, 63]) rect(11, y, 86, 1, '4d3957')
  rect(11, 66, 86, 24, '342844')
  for (let x = 11; x < 97; x += 17) {
    rect(x, 68, 16, 17, '3e304f')
    rect(x + 1, 68, 14, 1, '584562')
  }
  rect(11, 87, 86, 19, ink)
  rect(11, 89, 86, 12, '44334a')
  for (let x = 22; x < 97; x += 16) line(x, 89, 54 + 1.32 * (x - 54), 100, '2e223b')
  rect(11, 94, 86, 1, '292139')
  rect(11, 101, 86, 2, steel)
  for (const x of [1, 96]) {
    box(x, 4, 11, 105, steel)
    rect(x + 1, 6, 2, 96, glint)
    rect(x + 8, 5, 2, 102, iron)
    box(x + 2, 13, 7, 30, iron)
    for (let y = 16; y < 38; y += 3) rect(x + 3, y, 5, 1, steel)
    for (const y of [6, 46, 76, 98]) {
      box(x - 1, y, 13, 6, '463954')
      rect(x, y + 1, 11, 1, glint)
      for (const u of [x + 1, x + 8]) dot(u, y + 3, amber)
    }
    box(x + 2, 55, 7, 14, iron)
    rect(x + 4, 57, 3, 3, '71dbbe')
    for (let i = 0; i < 2; i++) rect(x + 4, 62 + i * 3, 3, 1, glint)
  }
  box(0, 1, 108, 16, iron)
  rect(2, 2, 104, 2, steel)
  rect(3, 4, 102, 1, glint)
  for (let x = 6; x < 106; x += 8) rect(x, 9, 4, 4, steel)
  // A pool of light between the rails, above the weight bench.
  for (let i = 0; i < 8; i++) {
    rect(20 - i, 20 + i * 5, 68 + i * 2, 5, i < 2 ? '463954' : i < 5 ? '3d3150' : '342c49')
    for (let j = 0; j < 6; j++) rect(26 + j * 10, 20 + i * 5, 2, 5, '312940')
  }
  box(15, 15, 78, 6, steel)
  rect(18, 18, 72, 2, brass)
  rect(19, 18, 70, 1, glow)
  box(0, 103, 108, 7, iron)
  rect(2, 104, 104, 1, glint)
  for (let x = 6; x <= 100; x += 9) line(x, 108, x + 3, 105, brass, 1)
  await save('training-bay')
}

// A varnished practice strip and perspective joints in the foreground.
{
  const { rect, line, random, save } = sheet(384, 72)
  rect(0, 0, 384, 72, '522841')
  let y = 0
  for (const h of [3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) {
    const color = y < 10 ? '804046' : y < 40 ? 'a55848' : '874244'
    rect(0, y, 384, h - 1, color)
    rect(0, y + 1, 384, 1, 'ec905c55')
    for (let x = random(48); x < 384; x += 38 + random(32)) {
      line(x, y, x + (x - 192) * 0.015, y + h - 1, '6c3343')
    }
    for (let i = 0; i < 34; i++)
      rect(random(384), y + random(h - 1), random(16), 1, random(2) ? '54234242' : 'ffab6830')
    y += h
  }
  for (const x of [0, 128, 256, 384]) {
    const end = x + (x - 192) * 0.21
    line(x, 0, end, 71, 'f7ae7088', 2)
    line(x, 0, end, 71, 'ffe29999')
  }
  rect(0, 4, 384, 2, 'ffd681ac')
  for (let x = 3; x < 384; x += 12) rect(x, 62, 7, 2, 'ffd681ac')
  await save('training-hardwood')
}
