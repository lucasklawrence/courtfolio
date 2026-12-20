// Regenerate the six doorway illustrations with node scripts/arena/training.mjs.
import { sheet } from './pixels.mjs'

const ink = '151126',
  navy = '282242',
  slate = '454c73',
  steel = '6a83aa',
  ice = 'a6cce2',
  white = 'fff9e8',
  blue = '2264ab',
  sky = '48b7ed',
  cyan = '77f6fa',
  teal = '176064',
  jade = '2ea085',
  mint = '6be4bd',
  wine = '762d47',
  red = 'ce353a',
  rose = 'ff7667',
  orange = 'ff782d',
  brown = '713035',
  oak = 'b05a29',
  gold = 'ec9221',
  yellow = 'ffdb60',
  cream = 'fff1b9'

// All six sit just above the same contact shadow. The rest of the frame is clear.
function equipment() {
  const s = sheet(96, 72)
  const { line, rect, oval } = s
  oval(48, 64, 43, 4, '180f2899')
  function path(points, color, size = 1) {
    const offset = Math.floor(size / 2)
    for (let i = 2; i < points.length; i += 2)
      line(
        points[i - 2] - offset,
        points[i - 1] - offset,
        points[i] - offset,
        points[i + 1] - offset,
        color,
        size
      )
  }
  function spark(x, y, color = white) {
    rect(x - 3, y, 7, 1, color)
    rect(x, y - 4, 1, 9, color)
    rect(x - 1, y - 1, 3, 3, color)
  }
  return { ...s, path, spark }
}

// Treadmill. The far rail sits behind the tread and the near post crosses it.
{
  const { rect, box, oval, path, save } = equipment()
  const post = [66, 49, 60, 34, 58, 22]
  path(post, ink, 7)
  path(post, blue, 4)
  path([66, 32, 46, 32, 41, 36], ink, 6)
  path([66, 31, 46, 31, 41, 35], steel, 2)
  // Tapered belt with diagonal rubber grooves and two roller endcaps.
  for (const x of [13, 70]) box(x, 58, 12, 7, slate)
  for (let j = 0; j < 13; j++) {
    const x = 25 - Math.round(j * 1.4)
    rect(x, 46 + j, 62, 4, ink)
    if (j === 0) continue
    rect(x + 2, 46 + j, 58, 1, j === 1 ? mint : j < 4 ? teal : navy)
    for (let t = 0; t < 7; t++) rect(x + 5 + t * 8, 46 + j, 2, 1, j < 4 ? jade : slate)
  }
  box(5, 55, 78, 8, teal)
  rect(7, 56, 72, 2, mint)
  rect(9, 58, 64, 1, jade)
  rect(17, 60, 33, 1, sky)
  for (const x of [10, 77]) {
    oval(x, 59, 4, 4, ink)
    oval(x, 59, 3, 3, steel)
    oval(x, 59, 2, 2, navy)
    rect(x - 1, 58, 2, 1, ice)
  }
  const strut = [78, 57, 73, 51, 68, 26]
  path(strut, ink, 9)
  path(strut, teal, 6)
  path([76, 57, 71, 52, 66, 26], mint, 2)
  box(69, 51, 18, 9, slate)
  rect(71, 52, 14, 2, jade)
  for (let x = 73; x < 84; x += 3) rect(x, 55, 1, 3, ink)
  path([73, 31, 62, 37, 47, 37, 42, 41], ink, 7)
  path([73, 31, 62, 37, 47, 37, 42, 41], jade, 4)
  path([73, 29, 62, 35, 47, 35, 42, 39], mint)
  box(48, 34, 10, 6, navy)
  rect(49, 35, 8, 1, ice)
  // Lit console with a rising speed profile, pause and emergency stop buttons.
  box(52, 5, 33, 24, navy)
  rect(54, 6, 29, 2, mint)
  rect(54, 8, 29, 16, jade)
  box(56, 9, 25, 12, ink, teal)
  for (let j = 0; j < 7; j++) {
    const h = [2, 4, 3, 5, 6, 5, 8][j]
    rect(58 + j * 3, 19 - h, 2, h, j < 5 ? cyan : yellow)
  }
  rect(56, 22, 8, 1, cyan)
  rect(72, 22, 7, 1, white)
  box(50, 24, 37, 5, steel)
  rect(53, 25, 9, 2, mint)
  rect(74, 25, 10, 2, ice)
  oval(68, 26, 3, 3, ink)
  oval(68, 26, 2, 2, red)
  rect(67, 25, 2, 1, rose)
  await save('training-gym')
}

// Combine. Spring vanes by the backboard mark reach; the watch measures shuttle runs.
{
  const { rect, box, line, oval, path, save } = equipment()
  box(20, 57, 43, 8, slate)
  rect(22, 58, 36, 2, ice)
  box(32, 29, 9, 31, steel)
  rect(33, 31, 2, 25, ice)
  rect(34, 38, 6, 18, blue)
  rect(35, 39, 2, 15, sky)
  box(9, 5, 55, 28, blue)
  rect(11, 7, 51, 24, cyan)
  box(13, 9, 47, 21, slate, navy)
  for (const x of [15, 20, 41]) line(x, 27, x + 12, 11, steel, 2)
  box(25, 16, 23, 13, blue, ice)
  box(27, 18, 19, 10, navy, cyan)
  // Rim and diamond net.
  for (const x of [29, 34, 39, 44]) {
    line(x, 29, Math.round(36 + (x - 35) * 0.6), 40, white)
    if (x < 44) {
      line(x, 30, x + 5, 36, ice)
      line(x + 5, 30, x + 1, 36, ice)
    }
  }
  rect(32, 40, 10, 1, ice)
  box(24, 26, 25, 5, red)
  rect(25, 27, 23, 1, orange)
  rect(26, 27, 9, 1, yellow)
  box(60, 7, 6, 51, blue)
  rect(61, 8, 2, 45, ice)
  for (let i = 0; i < 9; i++) {
    const x = i < 3 ? 52 : 64
    rect(x, 6 + 3 * i, 14, 3, ink)
    rect(x + 1, 6 + 3 * i, 12, 2, i % 2 ? sky : cream)
  }
  // A pair of striped lane markers.
  for (const [x, y] of [
    [22, 58],
    [13, 65],
  ]) {
    for (let j = 0; j < 20; j++) {
      const w = 2 + Math.floor(j / 3)
      rect(x - w, y - 21 + j, w * 2 + 1, 1, ink)
      if (j === 0) continue
      const stripe = (j >= 6 && j <= 9) || (j >= 14 && j <= 16)
      rect(x - w + 1, y - 21 + j, w * 2 - 1, 1, stripe ? white : orange)
      rect(x - w + 1, y - 21 + j, 2, 1, stripe ? cream : yellow)
      rect(x + w - 2, y - 21 + j, 2, 1, stripe ? ice : red)
    }
    box(x - 10, y - 3, 21, 4, red)
    rect(x - 8, y - 2, 14, 1, orange)
  }
  box(69, 29, 11, 9, steel)
  box(68, 28, 13, 5, sky)
  rect(70, 29, 8, 1, cyan)
  line(84, 37, 88, 40, ink, 4)
  line(85, 37, 88, 40, rose, 2)
  oval(74, 50, 16, 16, ink)
  oval(74, 50, 14, 14, blue)
  oval(73, 49, 13, 13, sky)
  oval(74, 50, 12, 12, navy)
  oval(74, 50, 10, 10, white)
  for (const x of [67, 79]) for (const y of [43, 55]) rect(x, y, 2, 2, steel)
  for (const x of [65, 81]) rect(x, 49, 3, 2, navy)
  for (const y of [41, 57]) rect(73, y, 2, 3, navy)
  path([69, 47, 74, 50, 79, 43], red, 2)
  oval(74, 50, 2, 2, ink)
  await save('training-combine')
}

// Strength bench. Two red bumper plates face out from each end of the bar.
{
  const { rect, box, oval, path, save } = equipment()
  for (const x of [25, 71]) {
    box(x - 9, 58, 19, 7, slate)
    rect(x - 7, 59, 15, 2, ice)
    box(x - 4, 7, 9, 53, navy)
    rect(x - 3, 8, 5, 50, steel)
    rect(x - 3, 8, 1, 48, ice)
    for (let y = 13; y < 52; y += 5) rect(x - 1, y, 2, 2, ink)
    box(x - 5, 6, 11, 6, slate)
    rect(x - 4, 7, 8, 1, ice)
    box(x - 6, 31, 13, 5, red)
    rect(x - 5, 32, 10, 1, rose)
  }
  box(21, 10, 54, 6, slate)
  rect(22, 11, 50, 2, ice)
  rect(37, 11, 22, 2, steel)
  for (const x of [28, 61]) {
    box(x, 8, 8, 10, navy)
    rect(x + 1, 9, 6, 2, red)
    rect(x + 2, 13, 2, 2, ice)
  }
  box(4, 24, 88, 7, steel)
  rect(5, 25, 86, 2, white)
  for (const x of [31, 56]) {
    rect(x, 25, 10, 5, slate)
    for (let u = 0; u < 9; u += 3) rect(x + u, 25, 1, 4, ice)
  }
  for (const sign of [-1, 1]) {
    for (const offset of [29, 35]) {
      const x = 48 + sign * offset
      oval(x, 27, 7, 17, ink)
      oval(x, 27, 6, 15, wine)
      oval(x, 26, 5, 14, red)
      oval(x - 1, 25, 4, 12, rose)
      oval(x, 27, 4, 11, red)
      oval(x, 27, 3, 7, wine)
      oval(x, 27, 2, 5, ink)
      rect(x - 2, 15, 2, 3, cream)
    }
    const x = sign === 1 ? 82 : 3
    box(x, 23, 11, 9, steel)
    rect(x + 1, 24, 9, 2, white)
    rect(x + 2, 28, 7, 2, slate)
  }
  box(36, 48, 24, 6, steel)
  for (const x of [33, 63]) {
    path([x, 51, x < 48 ? 29 : 67, 62], ink, 7)
    path([x, 51, x < 48 ? 29 : 67, 61], steel, 4)
    box(x - 10, 61, 18, 5, navy)
    rect(x - 9, 62, 16, 1, ice)
  }
  // Upholstery and its narrow piping catch the window light.
  box(19, 44, 58, 10, wine)
  rect(21, 42, 54, 8, ink)
  rect(22, 43, 52, 5, red)
  rect(23, 44, 48, 1, rose)
  rect(23, 44, 11, 1, cream)
  rect(20, 47, 56, 2, rose)
  rect(21, 49, 54, 2, red)
  rect(35, 44, 1, 9, wine)
  rect(36, 44, 1, 5, rose)
  await save('training-weights')
}

// The cup has an enamel plinth, turned stem and two matching scroll handles.
{
  const { rect, box, path, spark, save } = equipment()
  box(10, 6, 77, 59, brown)
  rect(12, 7, 73, 3, oak)
  rect(12, 7, 73, 1, gold)
  box(14, 11, 69, 47, navy)
  rect(16, 12, 65, 3, ink)
  for (const x of [12, 83]) {
    rect(x, 12, 2, 44, oak)
    for (const y of [12, 52]) rect(x, y, 2, 4, gold)
  }
  for (const x of [22, 45, 68]) {
    rect(x, 12, 7, 2, cream)
    rect(x + 1, 14, 5, 1, gold)
  }
  for (const dx of [-1, 1]) {
    const points = [
      48 + dx * 12,
      25,
      48 + dx * 19,
      21,
      48 + dx * 23,
      21,
      48 + dx * 25,
      23,
      48 + dx * 25,
      27,
      48 + dx * 20,
      33,
      48 + dx * 10,
      37,
    ]
    path(points, ink, 7)
    path(points, oak, 5)
    path(points, yellow, 3)
    path(points, cream)
  }
  box(44, 36, 9, 16, oak)
  rect(45, 38, 5, 12, gold)
  rect(46, 40, 2, 10, cream)
  for (let j = 0; j < 20; j++) {
    const w = 16 - Math.floor(12 * (j / 19) ** 2)
    rect(48 - w, 21 + j, w * 2 + 1, 1, ink)
    rect(49 - w, 21 + j, w * 2 - 1, 1, oak)
    rect(50 - w, 21 + j, w * 2 - 4, 1, gold)
    rect(50 - w, 21 + j, w, 1, yellow)
    rect(50 - Math.floor(0.83 * w), 21 + j, Math.ceil(w * 0.23), 1, cream)
    rect(48 + Math.floor(0.55 * w), 21 + j, Math.ceil(w * 0.16), 1, yellow)
  }
  for (const [y, w] of [
    [17, 18],
    [40, 6],
    [47, 9],
  ]) {
    box(48 - w, y, 2 * w + 1, 5, oak)
    rect(49 - w, y + 1, w * 2 - 1, 2, gold)
    rect(49 - w, y + 1, w + 3, 2, yellow)
    rect(50 - w, y + 1, w - 1, 1, white)
  }
  box(34, 51, 29, 8, slate)
  rect(36, 52, 25, 1, ice)
  box(40, 52, 17, 6, gold)
  rect(41, 53, 11, 2, yellow)
  box(8, 58, 81, 7, brown)
  rect(9, 59, 79, 2, oak)
  rect(13, 59, 71, 1, gold)
  for (const x of [17, 70]) {
    path([x, 51, x + 6, 42], steel, 2)
    path([x + 4, 52, x + 8, 46], ice)
  }
  spark(33, 20)
  spark(68, 34, cream)
  await save('training-trophy')
}

// Training days, marked in chalk. A loose dumbbell leans against the easel.
{
  const { rect, box, path, oval, spark, save } = equipment()
  for (const x of [22, 68]) {
    const end = x < 45 ? 15 : 75
    path([x, 44, end, 62], ink, 8)
    path([x, 44, end, 62], brown, 6)
    path([x - 1, 44, end - 1, 62], oak, 3)
    box(end - 5, 62, 11, 4, slate)
  }
  box(8, 7, 75, 46, brown)
  rect(10, 8, 71, 43, oak)
  rect(10, 8, 71, 2, gold)
  box(12, 11, 67, 38, '134549')
  rect(14, 13, 63, 34, teal)
  for (const x of [19, 42, 65]) {
    box(x, 4, 6, 11, slate)
    rect(x + 1, 5, 3, 6, ice)
    rect(x + 1, 5, 1, 4, white)
  }
  const weeks = ['1012300132', '0221023200', '2100330130', '0320103221', '3213022003']
  const chalk = ['227671', gold, orange, yellow]
  for (const [j, row] of weeks.entries()) {
    for (let i = 0; i < row.length; i++) {
      const x = 16 + i * 6,
        y = 17 + j * 6
      rect(x, y, 5, 5, ink)
      rect(x, y, 5, 4, chalk[row[i]])
      if (row[i] !== '0') rect(x, y, 4, 1, row[i] === '3' ? cream : yellow)
    }
  }
  box(6, 50, 79, 6, brown)
  rect(7, 51, 77, 2, gold)
  rect(8, 51, 75, 1, cream)
  rect(23, 48, 9, 2, white)
  box(35, 46, 13, 5, navy)
  rect(36, 47, 11, 2, steel)
  box(45, 55, 48, 7, slate)
  rect(46, 56, 46, 2, white)
  rect(47, 58, 44, 1, ice)
  for (const [x, h] of [
    [51, 7],
    [57, 10],
    [80, 10],
    [86, 7],
  ]) {
    oval(x, 57, 5, h, ink)
    box(x - 4, 58 - h, 8, h * 2 - 1, navy)
    rect(x - 3, 59 - h, 4, h * 2 - 4, slate)
    rect(x - 3, 59 - h, 5, 4, steel)
    rect(x - 3, 59 - h, 4, 2, ice)
    rect(x - 3, 54 + h, 3, 1, steel)
  }
  spark(57, 50)
  await save('training-history')
}

// Orange pulse monitor and flame. Trace stays visible against the dark glass.
{
  const { rect, box, path, save } = equipment()
  box(31, 49, 19, 14, slate)
  rect(33, 53, 4, 8, steel)
  box(19, 60, 42, 6, navy)
  rect(21, 61, 38, 2, ice)
  box(26, 5, 30, 11, slate)
  box(29, 8, 24, 8, ink)
  rect(28, 6, 25, 1, ice)
  rect(8, 11, 66, 45, ink)
  rect(5, 14, 72, 39, ink)
  rect(7, 15, 68, 37, brown)
  rect(9, 12, 64, 42, red)
  rect(8, 14, 66, 36, orange)
  rect(10, 13, 61, 2, yellow)
  rect(7, 16, 2, 31, gold)
  box(11, 17, 60, 29, oak)
  box(12, 18, 58, 27, ink)
  rect(14, 20, 54, 23, navy)
  for (let i = 16; i < 66; i += 5) rect(i, 21, 1, 21, '383059')
  for (let j = 22; j < 43; j += 5) rect(15, j, 52, 1, '383059')
  const pulse = [16, 34, 25, 34, 28, 30, 32, 37, 37, 23, 42, 40, 47, 31, 50, 34, 65, 34]
  path(pulse, red, 4)
  path(pulse, cream, 2)
  for (const x of [16, 22]) rect(x + 1, 22, 4, 3, rose)
  rect(16, 23, 5, 3, rose)
  rect(22, 23, 5, 3, rose)
  for (let j = 0; j < 6; j++) rect(16 + j, 25 + j, 11 - j * 2, 1, j < 4 ? rose : red)
  rect(17, 23, 2, 2, white)
  for (const x of [14, 19, 24]) {
    rect(x, 48, 4, 3, brown)
    rect(x, 48, 3, 2, x === 14 ? mint : yellow)
  }
  for (let x = 39; x < 53; x += 3) rect(x, 47, 2, 4, brown)
  // Flame tips sit on an intentionally coarser, two-pixel grid.
  const rows = [
    '       #',
    '      #r#',
    '      #or#',
    '     #oor#',
    '    #rooor#',
    ' #  #royoor#  #',
    ' #r#rooyyor# #r#',
    ' #roroyyyyor#ro#',
    ' #oroyycyyorror#',
    '#rooyyyccyyooor#',
    '#royyycccyyyooor#',
    '#royycccccyyyyor#',
    '#royyccwcccyyyor#',
    '#rooycwwwwcyyor#',
    ' #roycwwwwcyyor#',
    '  #royccccyyor#',
    '   #rooyyyorr#',
    '    ##rrrrr##',
    '      #####',
  ]
  const colors = { '#': ink, r: red, o: orange, y: yellow, c: cream, w: white }
  for (const [y, row] of rows.entries())
    for (const [x, ch] of [...row].entries())
      if (ch !== ' ') rect(57 + x * 2, 30 + y * 2, 2, 2, colors[ch])
  for (const [x, y] of [
    [64, 33],
    [80, 28],
    [85, 36],
  ]) {
    rect(x, y, 2, 4, orange)
    rect(x, y + 2, 2, 2, yellow)
  }
  await save('training-otf')
}
