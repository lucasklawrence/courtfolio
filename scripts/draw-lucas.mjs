// Run "node scripts/draw-lucas.mjs" to rebuild the transparent Court Vision sprite sheet.
// Each cell is a 48×48 drawing. Only the uniform print uses half-size pixels.
import sharp from 'sharp'

const colors = {
  k: '200f15',
  d: '492325',
  h: '87502f',
  l: 'b87842',
  s: 'ffb779',
  a: 'd66b43',
  e: 'ee955f',
  f: 'ffda99',
  n: '102043',
  b: '1674d5',
  c: '5cccff',
  w: 'fff9e9',
  g: 'b8cbe0',
  t: '343341',
  j: '181622',
  r: '730e24',
  o: 'ff7317',
  v: 'bd3813',
  y: 'ffcf31',
  u: 'd8770e',
}
const palette = Object.fromEntries(
  Object.entries(colors).map(([key, hex]) => [key, Buffer.from(hex + 'ff', 'hex')])
)
const poses = [
  'idle',
  'dribble',
  'walk',
  'spin',
  'work',
  'trophy',
  'pet',
  'crossover',
  'shoot',
  'watch',
  'cut',
  'walkFree',
  'between',
  'behind',
  'cutBetween',
  'cutBehind',
]
const views = ['right', 'left', 'up', 'down']
const width = 96 * 8
const height = 96 * poses.length * views.length
const pixels = Buffer.alloc(width * height * 4)
let origin, mirror

function box(x, y, w, h, color) {
  const start = 2 * (mirror ? 48 - x - w : x)
  if (start < 0 || start + 2 * w > 96 || y < 0 || y + h > 48) throw Error([x, y, w, h])
  for (let row = y * 2; row < (y + h) * 2; row++) {
    const offset = origin + (row * width + start) * 4
    pixels.fill(palette[color], offset, offset + w * 8)
  }
}

function stamp(x, y, grid, scale = 1) {
  grid.forEach((line, row) => {
    for (const [col, color] of [...line].entries()) {
      if (color !== '.') box(x + col * scale, y + row * scale, scale, scale, color)
    }
  })
}

// Draw a continuous square brush stroke through the joints, then ink the lit side.
function limb(points, shade = 'a', light = 's') {
  for (const [size, dx, dy, color] of [
    [6, -3, -3, 'k'],
    [4, -2, -2, shade],
    [3, -1, -2, light],
  ]) {
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1]
      const [u, v] = points[i]
      const n = Math.max(Math.abs(u - x), Math.abs(v - y), 1)
      for (let j = 0; j <= n; j++) {
        box(
          x + dx + Math.round(((u - x) * j) / n),
          y + dy + Math.round(((v - y) * j) / n),
          size,
          size,
          color
        )
      }
    }
  }
}

// Arm joints use a round shoulder, a narrower elbow and a tapered wrist.
// Paint the silhouette in one pass, so bending the elbow doesn't add an outline inside it.
function arm(shoulder, elbow, wrist, far = false) {
  const path = []
  function stroke([x, y], [u, v], start, end) {
    const steps = Math.max(Math.abs(x - u), Math.abs(y - v), 1)
    for (let i = 0; i <= steps; i++)
      path.push([
        Math.round(x + ((u - x) * i) / steps),
        Math.round(y + ((v - y) * i) / steps),
        Math.round(start + ((end - start) * i) / steps),
      ])
  }
  stroke(shoulder, elbow, 6, 5)
  stroke(elbow, wrist, 5, 4)
  for (const layer of [0, 1, 2]) {
    for (const [x, y, w] of path) {
      const d = w - (layer === 0 ? 0 : layer === 1 ? 2 : 3)
      const u = x - Math.floor(w / 2) + (layer === 0 ? 0 : layer === 1 ? 1 : 2)
      const v = y - Math.floor(w / 2) + (layer === 0 ? 0 : 1)
      const c = layer === 0 ? 'k' : layer === 1 ? 'a' : far ? 'e' : 's'
      if (d < 4) box(u, v, d, d, c)
      else {
        box(u + 1, v, d - 2, d, c)
        box(u, v + 1, d, d - 2, c)
      }
    }
  }
  if (!far) box(shoulder[0], shoulder[1] - 2, 1, 1, 'f')
}

// Small knuckle clusters let the wrist turn without changing the arm length.
function fist(x, y) {
  stamp(x - 2, y - 1, ['kassk', 'kfssk', 'kssak', '.kkk.'])
}
function relaxed(x, y, sign) {
  const dx = sign * 10
  const wrist = [x + dx, y + 16]
  arm([x + dx, y + 5], [x + dx + sign, y + 11], wrist, sign > 0)
  stamp(
    wrist[0] - 2,
    wrist[1] - 1,
    sign > 0 ? ['kaeek', 'keeak', 'kaeak', '.kkk.'] : ['kassk', 'kssak', 'kaask', '.kkk.']
  )
}

function dribblingArm(x, y, bx, by, frame) {
  const h = [-1, -1, -1, -2, -6, -2, -1, -1][frame] + by
  const drop = Math.min(3, Math.floor((h - 23) / 2))
  const wrist = [bx + 3, h]
  arm([x + 8, y + 5], [x + 10, y + 10 + drop], wrist)
  basketball(bx, by, frame)
  stamp(wrist[0] - 1, wrist[1] - 2, ['.kkk...', 'assskk.', 'sssfssk', 'kaakkak', '.....k.'])
}

const hair = ['....kkkkkkkk....', '..kkhllllllhkk..', '.khllhhhhhhhhhk.', '.khhhhhhhhhhhdk.']
const heads = {
  side: [
    ...hair,
    'khhhhdssssssssk.',
    'kdhhdsssssffssk.',
    'kdhhasssssssssk.',
    '.khdssddddsdddk.',
    '.kkassssssssssk.',
    'kassasssskssksk.',
    'ksssassssksaksk.',
    '.kkassssssssssk.',
    '...kasssdwwwdk..',
    '...kaasssdddsk..',
    '....kkasssssk...',
    '......kkkkkk....',
  ],
  front: [
    ...hair,
    'khdssssssssssdhk',
    'khassssffffssshk',
    'khssssssssssssdk',
    '.kssdddssdddssk.',
    '.kssssssssssssk.',
    'kassskssssksssak',
    'kassskssssksssak',
    '.kkassssssssakk.',
    '...kadwwwwdsk...',
    '...kaaddddssk...',
    '....kkassskk....',
    '......kkkk......',
  ],
  back: [
    ...hair,
    'khhhhhhhhhhhhhhk',
    'khhhhhhhhhhhhhhk',
    'kdhhhhhhhhhhhhdk',
    '.kdhhhhhhhhhhdk.',
    '.kdhhhhhhhhhhdk.',
    'kaddhhhhhhhhddak',
    'kasddddddddddsak',
    '.kkaddddddddakk.',
    '...kaaaaaaaak...',
    '...kassssssak...',
    '....kaaaaaak....',
    '.....kkkkkk.....',
  ],
}

const letters = {
  U: ['r.r', 'r.r', 'r.r', 'r.r', 'rrr'],
  N: ['r..r', 'rr.r', 'rrrr', 'r.rr', 'r..r'],
  D: ['rr.', 'r.r', 'r.r', 'r.r', 'rr.'],
  S: ['rrr', 'r..', 'rrr', '..r', 'rrr'],
  P: ['rrr', 'r.r', 'rrr', 'r..', 'r..'],
  T: ['rrr', '.r.', '.r.', '.r.', '.r.'],
}
const word = Array.from({ length: 5 }, (_, i) => [...'UNDSPTD'].map(c => letters[c][i]).join('.'))

function jersey(x, y, back) {
  // Keep the sash, team name and number in the same reading direction in both views.
  const wasMirrored = mirror
  if (mirror) x = 48 - x
  mirror = false
  stamp(x - 9, y, [
    '..kkkkk....kkkkk..',
    '.knwwnkaaaaknwwnk.',
    '.knwwwnkkkknwwwnk.',
    'knwwwwwnnnnwwwwwnk',
    'knwwwwwwwwwwwwwwnk',
    'knwwwwwwwwwwwwwwnk',
    'knwwwwwwwwwwwwwwnk',
    'kggwwwwwwwwwwwnbnk',
    '.kgwwwwwwwwbbbbbnk',
    '.kgwwwwwbbbbbbbbk.',
    '.kgwwbbbbbbbbbbnk.',
    '.knbbbbbbbbbbbbwk.',
    '.knbbbbbbbbbwwwgk.',
    '.knbbbbbwwwwwwwgk.',
    '.kgwwwwwwwwwwwwgk.',
    '.kkkkkkkkkkkkkkkk.',
  ])
  if (back) {
    for (const left of [x - 5, x + 1]) {
      stamp(left - 1, y + 4, [
        'nnnnnnn',
        'nwwwwwn',
        'nnnnwwn',
        '..nwwn.',
        '..nwwn.',
        '.nwwn..',
        '.nwwn..',
        '.nnnn..',
      ])
    }
  } else {
    box(x - 7.5, y + 4, 15, 3, 'w')
    stamp(x - 7, y + 4, word, 0.5)
    for (const left of [x, x + 3.5]) {
      stamp(
        left - 0.5,
        y + 8,
        ['nnnnnnn', 'nwwwwwn', 'nnnnwwn', '..nwwn.', '..nwwn.', '.nwwn..', '.nwwn..', '.nnnn..'],
        0.5
      )
    }
  }
  mirror = wasMirrored
}

const shorts = [
  '..kkkkkkkkkkkkkkk..',
  '.ktttjjjjjjjjjjjjk.',
  '.ktjjjjjjjjjjjjjjk.',
  '.ktjjjjjjjjjjjjjjk.',
  'kttjjjjjjkjjjjjjjjk',
  'ktjjjjjjkkkjjjjjjjk',
  'kkkkkkkk...kkkkkkkk',
]

function shoe(x, y, reverse, back) {
  const prev = mirror
  if (reverse) {
    mirror = !mirror
    x = 48 - x
  }
  stamp(
    x - 4,
    y - 5,
    back
      ? ['.kkkkkk.', '.kbbbbk.', 'knbccbnk', 'knbbbbnk', 'kgwwwwgk', 'kkkkkkkk']
      : ['.kkkkkk....', '.kbbccbk...', 'knbbbccckk.', 'knnbbbbbbbk', 'kggwwwwwwwk', 'kkkkkkkkkkk']
  )
  mirror = prev
}

function leg(x, knee, ankle, reverse, back) {
  limb([[x, 34], knee, ankle])
  const [ax, ay] = ankle
  box(ax - 2, ay - 3, 4, 3, 'j')
  box(ax - 2, ay - 3, 4, 1, 't')
  shoe(ax, ay + 4, reverse, back)
}

function basketball(x, y, frame) {
  stamp(x, y, [
    '....kkkk....',
    '..kkooookk..',
    '.koffoooook.',
    '.kofooooook.',
    'kooooooooovk',
    'kooooooooovk',
    'kooooooooovk',
    'koooooooovvk',
    '.koooooovvk.',
    '.kvooovvvvk.',
    '..kkvvvvkk..',
    '....kkkk....',
  ])
  // Two meridians sweep across the fixed equator as the ball rotates on a finger.
  for (let i = 1; i <= 10; i++) {
    const margin = [0, 4, 3, 2, 1, 1, 1, 1, 2, 3, 4][i]
    const phase = (frame % 4) / 4
    const center = 6 - (i <= 2 || i >= 9 ? 1 : 0)
    box(x + i, y + center, 1, 1, 'd')
    for (const p of [phase - 1, phase, phase + 1]) {
      const column = Math.round(5.5 + p * (6.25 - margin))
      if (column >= margin && column < 12 - margin) box(x + column, y + i, 1, 1, 'd')
    }
  }
}

function cup(y, frame) {
  stamp(32, y, [
    '...kkkkkkkkkk...',
    '..kwyyyyyyyyuk..',
    'kkkuuuuuuuuuukkk',
    'kykywyyyyyyuukyk',
    'kukywyyyyyyuukuk',
    'kukywyyyyyyuukuk',
    '.kukwyyyyyuukuk.',
    '..kkywyyyyuukk..',
    '....kuyyyuuk....',
    '.....kuyuuk.....',
    '......kyuk......',
    '......kyuk......',
    '.....kyyyuk.....',
    '....kkkkkkkk....',
    '....ktyyyyjk....',
    '....kkkkkkkk....',
  ])
  if (frame <= 2) stamp(32, y - 1, ['.w.', 'wyw', '.w.'])
  if (frame >= 4 && frame <= 6) stamp(45, y + 1, ['.w.', 'wyw', '.w.'])
}

function laptop(frame) {
  box(17, 36, 25, 2, 'k')
  box(18, 36, 23, 1, 'g')
  stamp(27, 27, [
    '..kkkkkkkkkkkkkkk',
    '..kgggggggggggggk',
    '..ktttttttttttttk',
    '.ktttttttttttttk.',
    '.kttttttcwcttttk.',
    '.kttttttwwcttttk.',
    '.kttttttcccttttk.',
    'ktttttttttttttk..',
    'ktttttttttttttk..',
    'kkkkkkkkkkkkkkk..',
  ])
  if (frame % 2) box(29, 35, 2, 1, 'c')
}

// Running right to left in the unmirrored drawing. The right shoe plants,
// pushes off through the toe, then swings up behind the first running stride.
function cutStep(x, frame, back) {
  const [lx, ly, ax, ay, rx, ry, bx, by] = [
    [18, 36, 12, 41, 31, 37, 30, 43],
    [18, 37, 14, 40, 33, 38, 32, 43],
    [17, 38, 15, 42, 34, 38, 33, 43],
    [15, 38, 12, 43, 33, 38, 34, 43],
    [13, 38, 11, 43, 31, 38, 36, 43],
    [12, 38, 13, 43, 30, 37, 37, 41],
    [13, 37, 15, 43, 29, 36, 38, 39],
    [15, 37, 17, 43, 29, 36, 37, 40],
  ][frame]
  leg(x - 5, [lx, ly], [ax, ay], frame >= 2, back || frame === 1)
  leg(x + 5, [rx, ry], [bx, by], frame >= 6, back || frame === 5)
}

const turnedHead = heads.side.map(row => [...row].reverse().join(''))

// Keep the planted shoe under the loaded hip as the opposite foot slides out.
// The shoulders sell the first direction before the ball crosses the shoe line.
function crossover(view, frame, cut) {
  const back = view === 'up'
  const profile = view === 'right' || view === 'left'
  const [x, y, lean, left, right] = [
    [24, 16, 1, 17, 31],
    [26, 18, 2, 15, 33],
    [27, 20, 3, 14, 33],
    [26, 21, 2, 13, 33],
    [24, 21, 0, 13, 34],
    [22, 20, -2, 13, 34],
    [21, 18, -1, 15, 32],
    [23, 16, 0, 17, 31],
  ][frame]
  const [bx, by] = [
    [40, 30],
    [39, 31],
    [35, 34],
    [30, 38],
    [24, 42],
    [18, 37],
    [cut ? 11 : 13, 32],
    [cut ? 7 : 11, 30],
  ][frame]
  // The wrist sweeps down and across. The off hand opens just before the bounce.
  const [ex, ey, wx, wy] = [
    [34, 26, 38, 24],
    [36, 28, 39, 25],
    [38, 29, 37, 29],
    [38, 31, 34, 32],
    [36, 31, 31, 34],
    [34, 30, 33, 34],
    [33, 28, cut ? 37 : 34, 32],
    cut ? [36, 26, 39, 31] : [34, 26, 33, 30],
  ][frame]
  const [cx, cy, tx, ty] = [
    [12, 26, 14, 30],
    [12, 27, 11, 32],
    [13, 28, 11, 33],
    [13, 30, 12, 34],
    [12, 30, 15, 34],
    [11, 30, 15, 31],
    [10, 28, cut ? 10 : 12, 26],
    cut ? [13, 25, 9, 24] : [10, 26, 9, 29],
  ][frame]
  if (cut) cutStep(x, frame, back)
  else {
    leg(x - 5, [left + 1 + Math.round(lean / 2), 38], [left, 43], true, back)
    leg(x + 5, [right - 1 + Math.round(lean / 2), 38], [right, 43], false, back)
  }
  stamp(x - 9, y + 14, shorts)
  arm([x + 8, y + 5], [ex, ey], [wx, wy])
  if (frame >= 5) fist(wx, wy)
  jersey(x, y, back)
  if (cut && profile) {
    const look = [4, 3, 1, 0, -1, -3, -4, -4][frame]
    stamp(x - 8 + look, y - 14, frame < 2 ? heads.side : frame < 5 ? heads.front : turnedHead)
  } else stamp(x - 8 + lean, y - 14, heads[back ? 'back' : profile ? 'side' : 'front'])
  arm([x - 10, y + 5], [cx, cy], [tx, ty])
  if (frame <= 3) fist(tx, ty)
  // Pass in front of the shorts instead of dropping straight down at the hip.
  basketball(bx - 6, by - 6, frame)
  if (frame <= 2) stamp(wx - 1, wy - 1, ['.kkk..', 'ssssk.', 'assssk', 'kkkaak', '...kk.'])
  if (frame === 3 || frame === 4)
    stamp(wx - 3, wy - 1, ['..kssak', '.kssak.', 'ksskk..', '.kk....'])
  if (frame >= 4 && frame < 7) stamp(tx - 2, ty - 1, ['ksskk..', 'kssssk.', '.kaassk', '..kkkk.'])
  if (frame === 7) {
    // Settle into the first running dribble or tuck the catch against the hip.
    if (cut) stamp(4, 22, ['..kkk.', '.ksssa', 'kssfss', 'kaakk.'])
    else stamp(5, 28, ['.kkkk.', 'kssssk', 'ksfsk.', 'kasssk', '.kaak.', '..kk..'])
  }
}

// Lead with a split step. The ball crosses in front of the trail shoe, then
// disappears under the bent lead knee before the outside hand gathers it.
function betweenLegs(view, frame, cut) {
  const back = view === 'up'
  const side = view === 'right' || view === 'left'
  const [x, y, kneeX, kneeY, toeX, toeY, plantX, bx, by] = [
    [24, 16, 17, 37, cut ? 12 : 17, 43, 31, 39, 29],
    [26, 17, 16, 36, 17, 41, 33, 40, 32],
    [27, 18, 13, 34, 19, 39, 35, 36, 36],
    [26, 19, 12, 32, 17, 38, 36, 31, 40],
    [24, 19, 11, 33, 14, 39, 36, 23, 42],
    [22, 18, 11, 36, 12, 42, 35, 16, 38],
    [21, 17, 12, 37, 13, 43, cut ? 37 : 32, 10, 33],
    [23, 16, 15, 37, 17, 43, cut ? 37 : 31, cut ? 7 : 11, 30],
  ][frame]
  const [ex, ey, wx, wy, ox, oy, tx, ty] = [
    [36, 25, 39, 24, 13, 27, 12, 31],
    [38, 26, 40, 27, 14, 26, 10, 28],
    [39, 29, 37, 31, 14, 25, 9, 24],
    [38, 31, 33, 34, 13, 24, 8, 22],
    [36, 30, 31, 33, 11, 25, 7, 26],
    [33, 27, 35, 32, 10, 27, 9, 31],
    [33, 25, 36, 29, 10, 26, 9, 28],
    [34, 26, cut ? 39 : 33, 30, 12, 25, 9, 25],
  ][frame]
  const ball = () => basketball(bx - 6, by - 6, frame)
  const inside = frame >= 3 && frame <= 5
  const planted = () =>
    leg(x + 5, [x + 7, 38], [plantX, cut && frame >= 6 ? 40 : 43], cut && frame >= 6, back)
  const stepping = () => leg(x - 5, [kneeX, kneeY], [toeX, toeY], true, back)
  if (back) stepping()
  else planted()
  if (inside) ball()
  if (back) planted()
  else stepping()
  stamp(x - 9, y + 14, shorts)
  arm([x + 8, y + 5], [ex, ey], [wx, wy], frame >= 4)
  if (frame >= 3) fist(wx, wy)
  jersey(x, y, back)
  const look = [3, 3, 2, 1, 0, -2, -3, -4][frame]
  const head = back
    ? heads.back
    : !side
      ? heads.front
      : frame < 2
        ? heads.side
        : frame < 5 || !cut
          ? heads.front
          : turnedHead
  stamp(x - 8 + look, y - 14, head)
  arm([x - 9, y + 5], [ox, oy], [tx, ty])
  if (frame < 6) fist(tx, ty)
  if (!inside) ball()
  if (frame <= 2) stamp(wx - 2, wy - 1, ['.kkk.', 'ksssk', 'ssssk', 'kkka.'])
  if (frame >= 6) stamp(tx - 2, ty - 1, ['.kkk.', 'ksssk', 'ksssa', '.kakk'])
}

// Open the far shoulder to the camera. The number turns into view during
// the wrap so the ball stays readable as it passes behind the hips.
function behindBack(view, frame, cut) {
  const side = view === 'right' || view === 'left'
  const pivot = frame >= 2 && frame <= 5
  const back = view === 'up' || (side && pivot)
  const [x, y, lean, bx, by, ex, ey, wx, wy, ox, oy, tx, ty] = [
    [24, 16, 3, 39, 29, 36, 25, 39, 24, 13, 26, 12, 31],
    [26, 16, 4, 40, 28, 39, 23, 41, 24, 15, 26, 11, 23],
    [27, 17, 4, 37, 29, 40, 24, 38, 24, 14, 25, 12, 20],
    [26, 18, 2, 31, 32, 38, 27, 32, 27, 13, 26, 10, 24],
    [24, 18, -1, 23, 37, 36, 26, 30, 29, 11, 27, 14, 31],
    [21, 18, -3, 15, 41, 33, 25, 35, 20, 10, 29, 12, 34],
    [20, 17, -4, 9, 35, 32, 23, 37, 26, 9, 27, 9, 30],
    [23, 16, cut ? -4 : 0, cut ? 7 : 11, 30, 34, 26, cut ? 39 : 33, 30, 12, 26, 9, 25],
  ][frame]
  const ball = () => basketball(bx - 6, by - 6, frame)
  if (pivot && !back) ball()
  if (cut) cutStep(x, frame, back)
  else {
    const reach = [0, 1, 3, 3, 1, -2, -2, 0][frame]
    leg(x - 5, [x - 8, 37], [17 + reach, 43], true, back)
    leg(x + 5, [x + 6, 38], [31 + reach, frame === 5 ? 41 : 43], false, back)
  }
  stamp(x - 9, y + 14, shorts)
  jersey(x, y, back)
  const head = back
    ? heads.back
    : !side
      ? heads.front
      : frame < 2 || (!cut && frame === 7)
        ? heads.side
        : turnedHead
  stamp(x - 8 + lean, y - 14, head)
  arm([x + 8, y + 5], [ex, ey], [wx, wy], frame >= 5)
  arm([x - 9, y + 5], [ox, oy], [tx, ty], frame <= 2)
  if (frame >= 4) fist(wx, wy)
  if (frame <= 5) fist(tx, ty)
  if (!pivot || back) ball()
  if (frame < 4) stamp(wx - 2, wy - 1, ['.kkk.', 'ksssk', 'ssssk', 'kkka.'])
  if (frame >= 6) stamp(tx - 2, ty - 1, ['.kkk.', 'ksssk', 'ksssa', '.kakk'])
}

// Compress, bring the ball to the shooting pocket, extend, snap the wrist and
// land. The last ball center (38,6) and first empty frame match LUCAS_SHOT.
function jumpShot(view, frame, watching) {
  const back = view === 'up'
  const profile = view === 'left' || view === 'right'
  const [x, y, ankleY, bend] = watching
    ? [24, 15 + Number(frame >= 3 && frame <= 5), 43, 0]
    : [
        [23, 17, 43, 2],
        [21, 20, 43, 4],
        [22, 18, 43, 3],
        [23, 15, 42, 1],
        [24, 14, 40, 0],
        [25, 15, 41, 1],
        [25, 18, 43, 3],
        [24, 16, 43, 1],
      ][frame]
  for (const sign of [-1, 1]) {
    const ax = 24 + sign * 6
    leg(x + sign * 4, [ax + bend, ankleY - 5], [ax, ankleY], false, back)
  }
  stamp(x - 9, y + (ankleY === 43 ? 14 : 13), shorts)
  if (watching) {
    relaxed(x, y, 1)
    jersey(x, y, back)
    stamp(x - 8, y - 14, heads[back ? 'back' : profile ? 'side' : 'front'])
    // Open the left hand to receive the return at (11, 27).
    arm([x - 10, y + 5], [11, y + 10], [10, y + 14])
    stamp(8, y + 13, ['ksask.', 'kasskk', '.ksssk', '..kkk.'])
    return
  }
  // Keep the shooting elbow under the ball. Hold the wrist snap for two keys.
  const [ex, ey, wx, wy] = [
    [32, 27, 29, 31],
    [32, 32, 33, 34],
    [35, 27, 36, 23],
    [36, 19, 38, 12],
    [35, 12, 37, 5],
    [36, 13, 38, 6],
    [37, 19, 40, 13],
    [36, 24, 38, 23],
  ][frame]
  arm([x + 7, y + 5], [ex, ey], [wx, wy])
  if (frame >= 4 && frame <= 6) {
    stamp(wx - 1, wy - 2, ['.kkkk..', 'kssssk.', 'sssfssk', 'sakkssk', 'kk..kak', '....kk.'])
  }
  if (frame === 7) fist(wx, wy)
  jersey(x, y, back)
  const lean = [1, 1, 0, -1, -1, 0, 1, 1][frame]
  stamp(x - 8 + lean, y - 14, heads[back ? 'back' : profile ? 'side' : 'front'])
  // The guide hand rides the near seam, then peels away below the chin.
  const [sx, gx, gy, tx, ty] = [
    [15, 13, 28, 17, 31],
    [14, 17, 32, 23, 32],
    [17, 24, 28, 30, 21],
    [19, 26, 22, 32, 13],
    [19, 26, 22, 32, 18],
    [18, 23, 26, 29, 24],
    [17, 17, 30, 22, 31],
    [16, 13, 27, 14, 31],
  ][frame]
  arm([sx, y + 5], [gx, gy], [tx, ty])
  if (frame < 4) {
    const [bx, by] = [
      [22, 30],
      [29, 30],
      [36, 18],
      [38, 6],
    ][frame]
    basketball(bx - 6, by - 6, frame)
  }
  if (frame < 3) stamp(tx - 1, ty - 2, ['.kkk.', 'ksssk', 'ssfsak', 'asssk.', 'kkkk..'])
  else if (frame <= 5) stamp(tx - 1, ty - 4, ['.kk..', 'kssk.', 'ksskk', 'ksssk', 'ssak.', 'aak..'])
  else fist(tx, ty)
}

function draw(pose, view, frame) {
  if (pose === 'between' || pose === 'cutBetween')
    return betweenLegs(view, frame, pose === 'cutBetween')
  if (pose === 'behind' || pose === 'cutBehind')
    return behindBack(view, frame, pose === 'cutBehind')
  if (pose === 'crossover' || pose === 'cut') return crossover(view, frame, pose === 'cut')
  if (pose === 'shoot' || pose === 'watch') return jumpShot(view, frame, pose === 'watch')
  const back = view === 'up'
  const side = view === 'left' || view === 'right'
  const run = pose === 'walk' || pose === 'walkFree'
  const pet = pose === 'pet'
  const work = pose === 'work'
  const dribble = pose === 'walk' || pose === 'dribble'
  const wave = [0, 0, 1, 1, 1, 1, 0, 0][frame]
  const lift = [0, 1, 2, 3, 3, 2, 1, 0][frame]
  const stride = frame % 4
  const y = work
    ? 20
    : pet
      ? 20 + wave
      : run
        ? 15 + [1, 2, 1, 0][stride]
        : dribble
          ? 15 + Math.round(lift / 2)
          : pose === 'trophy'
            ? 16 - wave
            : 15 + wave
  const x = work ? 17 : pet ? 22 : run && side ? 26 : 24
  const headX = x - 8 + (side ? (run || pet ? 4 : pose === 'trophy' ? -1 : 1) : 0)
  const headY = y - 14 + (work ? 1 + wave : pet ? 2 : 0)
  const ballX = run && side ? 36 : 35
  const ballY = [24, 25, 27, 31, 36, 31, 27, 25][frame]
  const swing = [-5, -4, 0, 4, 5, 4, 0, -4][frame]

  if (work) {
    // Sit in profile, with the keyboard across both knees.
    box(8, 40, 15, 8, 'k')
    box(9, 41, 13, 6, 't')
    box(9, 41, 13, 1, 'b')
    leg(19, [32, 38], [34, 43], false, false)
    leg(18, [26, 38], [24, 43], false, false)
  } else if (run && side) {
    // Contact, compression, passing and extension. The near and far shoes trade places.
    const gait = [
      [
        [31, 37],
        [30, 43],
      ],
      [
        [28, 38],
        [27, 43],
      ],
      [
        [24, 38],
        [21, 43],
      ],
      [
        [20, 37],
        [15, 43],
      ],
      [
        [18, 36],
        [11, 41],
      ],
      [
        [18, 37],
        [10, 38],
      ],
      [
        [25, 37],
        [14, 38],
      ],
      [
        [31, 35],
        [26, 40],
      ],
    ]
    for (const i of [(frame + 4) % 8, frame]) {
      const [knee, ankle] = gait[i]
      leg(23, knee, ankle, false, false)
    }
  } else if (pet) {
    leg(18, [13, 40], [16, 43], true, false)
    leg(24, [30, 36], [31, 43], false, false)
  } else {
    for (const sign of [-1, 1]) {
      const step = run ? Math.max(0, swing * sign) : 0
      const ax = 24 + sign * (run ? 4 : 6)
      leg(24 + sign * 4, [ax, 38 - Math.ceil(step / 2)], [ax, 43 - step], sign < 0, back)
    }
  }
  stamp(x - 9, y + 14, shorts)

  if (dribble) {
    dribblingArm(x, y, ballX, ballY, frame)
  } else if (run) {
    // With no ball, the far arm swings opposite the near arm.
    const reach = Math.round(swing * 0.55)
    const elbow = side ? [x + 8 - swing, y + 10] : [x + 12, y + 10]
    const wrist = side ? [x + 12 - swing, y + 8 + reach] : [x + 11 + reach, y + 14 + reach]
    arm([x + 8, y + 5], elbow, wrist, true)
    fist(...wrist)
  } else if (pose === 'spin') {
    arm([x + 8, y + 5], [x + 11, y + 11], [40, y + 6])
    stamp(37, y + 1, [
      '..kk..',
      '..ksk.',
      '..ksk.',
      '.kssk.',
      'kssssk',
      'kafssk',
      'kaask.',
      '.kkk..',
    ])
    basketball(35, 5 + wave, frame)
  } else if (pose === 'trophy') {
    arm([x + 8, y + 5], [x + 11, y + 11], [40, 21 + lift])
    cup(5 + lift, frame)
    stamp(37, 20 + lift, ['.kkkk.', 'kssssk', 'kasask', '.kakk.'])
  } else if (pet) {
    arm([x + 8, y + 5], [x + 12, y + 11], [40, 35 + lift])
    stamp(39, 34 + lift, ['.kkk...', 'sssfkk.', 'aassssk', '.kkkkk.'])
  } else if (work) {
    arm([x + 7, y + 5], [x + 9, 31], [29, 34 - (frame % 2)], true)
  } else {
    relaxed(x, y, 1)
  }

  jersey(x, y, back)
  stamp(headX, headY, heads[back ? 'back' : side ? 'side' : 'front'])
  if (pose === 'idle' && frame === 6 && !back) {
    for (const i of side ? [9, 12] : [5, 10]) box(headX + i, headY + 9, 1, 2, 's')
  }

  const shoulder = [x - 10, y + 5]
  if (run && side) {
    // Counter-swing a bent elbow. It tucks behind the hip as the near shoe advances.
    const [ex, ey, wx, wy] = [
      [11, 9, 9, 15],
      [12, 10, 11, 16],
      [14, 11, 17, 16],
      [16, 12, 22, 14],
      [18, 12, 24, 11],
      [17, 12, 22, 14],
      [14, 11, 17, 16],
      [12, 10, 12, 16],
    ][frame]
    arm(shoulder, [ex, y + ey], [wx, y + wy])
    fist(wx, y + wy)
  } else if (run) {
    const reach = Math.round(swing * 0.55)
    arm(shoulder, [12, y + 10], [13 + reach, y + 14 - reach])
    fist(13 + reach, y + 14 - reach)
  } else if (work) {
    arm([x - 6, y + 5], [12, 33], [21, 34 + (frame % 2)])
    stamp(20, 32 + (frame % 2), ['..kkk..', 'kssssk.', 'sssfssk', 'kaaaakk', '.kkkk..'])
    laptop(frame)
  } else if (pet) {
    arm(shoulder, [11, 32], [16, 36])
    stamp(14, 35, ['.kkk..', 'ksssk.', 'kasssk', '.kaakk', '..kk..'])
  } else if (pose === 'idle') {
    arm(shoulder, [10, y + 10], [9, y + 15])
    basketball(6, y + 8, 1)
    stamp(5, y + 12, ['.kkk...', 'ksssk..', 'kafsssk', 'kaassk.', '.kasssk', '..kkak.', '....k..'])
  } else if (pose === 'trophy') {
    arm(shoulder, [10, y + 4], [10, 13 + lift])
    fist(10, 11 + lift)
  } else if (dribble) {
    arm(shoulder, [11, y + 10], [14, y + 14])
    fist(14, y + 14)
  } else {
    relaxed(x, y, -1)
  }
}

for (const [action, pose] of poses.entries()) {
  for (const [direction, view] of views.entries()) {
    // Cut faces the destination. Its unmirrored first frame still faces right.
    mirror = pose.startsWith('cut') ? view === 'right' : view === 'left'
    for (let frame = 0; frame < 8; frame++) {
      origin = ((action * 4 + direction) * 96 * width + frame * 96) * 4
      draw(pose, view, frame)
    }
  }
}

await sharp(pixels, { raw: { width, height, channels: 4 } })
  .png({ palette: true, colours: 32, dither: 0 })
  .toFile('public/sprites/lucas-court.png')

// Reuse a clear corner of the drawing surface to export the ball on its own.
// Keep the same seam position as the final frame in the shooting hand.
origin = 0
mirror = false
pixels.fill(0, 0, width * 24 * 4)
basketball(0, 0, 3)
await sharp(pixels, { raw: { width, height, channels: 4 } })
  .extract({ left: 0, top: 0, width: 24, height: 24 })
  .png({ palette: true, colours: 32, dither: 0 })
  .toFile('public/sprites/court-ball.png')

// Training demos reuse two cleared rows after both court exports have finished.
// Each eight-frame cycle holds the grip, mat, wrists and toes in world space.
const depth = [0, 1, 4, 7, 8, 7, 4, 1]

// Turn the side portrait toward the mat. Sample once to retain the hard pixels.
const tuckedHead = Array.from({ length: 20 }, (_, j) =>
  Array.from({ length: 20 }, (_, i) => {
    const x = i - 9.5,
      y = j - 9.5
    return (
      heads.side[Math.round(7.5 + y * 0.8 - x * 0.6)]?.[Math.round(7.5 + x * 0.8 + y * 0.6)] ?? '.'
    )
  }).join('')
)

function pushUp(drop) {
  box(1, 40, 46, 6, 'k')
  box(2, 41, 44, 4, 'n')
  box(3, 41, 42, 2, 'b')
  box(4, 41, 39, 1, 'c')
  const reach = Math.round(drop * 0.25)
  const shoulder = 28 + reach
  const y = 25 + drop
  const elbow = [27 - Math.round(drop * 0.625), 33 + Math.round(drop / 6)]
  // The far hand rests on the rear edge of the pad.
  arm([shoulder + 3, y - 1], [elbow[0] + 4, elbow[1] - 2], [33, 39], true)
  stamp(31, 38, ['kaekk..', 'kaeeekk', 'kaaaaak', '.kkkkk.'])
  // Hip and knee stay on the line from the planted toe to the shoulder.
  const back = x => 37 + Math.round(((y - 37) * (x - 6)) / (shoulder - 6))
  limb([
    [6, 37],
    [11, back(11)],
    [17, back(17)],
  ])
  box(5, 35, 4, 4, 'j')
  stamp(1, 33, [
    '.kkkkk.',
    'kwbcbbk',
    'kwbccbk',
    'kwbbbnk',
    'kwbbnk.',
    'kwbbbk.',
    'kwbcck.',
    'kgbbbk.',
    'knnnnk.',
    '.kkkk..',
  ])
  for (let x = 11; x < shoulder + 3; x++) {
    const top = back(x) - 5
    box(x, top, 1, 11, 'k')
    if (x < 16 + reach) {
      box(x, top + 1, 1, 9, 'j')
      box(x, top + 1, 1, 2, 't')
      continue
    }
    if (x === 16 + reach) continue
    box(x, top + 1, 1, 9, 'w')
    box(x, top + 8, 1, 2, 'g')
    const sash = Math.min(6, x - 16 - reach)
    box(x, top + sash, 1, 3, 'b')
    box(x, top + sash, 1, 1, 'c')
  }
  stamp(26 + reach, y - 15 + Math.round(drop / 3), tuckedHead)
  arm([shoulder, y], elbow, [28, 40])
  stamp(26, 39, ['kssk...', 'kssfkk.', 'ksssssk', 'kaaassk', '.kkkkk.'])
}

function pullUp(rise) {
  // The crossbar runs behind the face. At full flexion, the chin clears it.
  for (const x of [1, 44]) {
    box(x, 16, 3, 30, 'k')
    box(x + 1, 17, 1, 28, 't')
    box(x + 1, 19, 1, 10, 'g')
  }
  box(1, 16, 46, 4, 'k')
  box(2, 17, 44, 1, 'g')
  box(2, 18, 44, 1, 't')
  const y = 22 - rise
  for (const sign of [-1, 1]) {
    const hand = 24 + sign * 15
    const elbow = 24 + sign * (12 + Math.round(rise * 0.75))
    arm([24 + sign * 8, y + 5], [elbow, 22 + Math.round(rise / 4)], [hand, 17])
    stamp(hand - 3, 14, ['.kkkkk.', 'ksfsfsk', 'ksasask', 'ksssssk', 'kaaaask', '.kkakk.'])
    // Fold the lower legs back so the shoes peek out behind the knees.
    const knee = 24 + sign * 5
    shoe(knee + sign * 3, y + 23, false, true)
    stamp(knee - 3, y + 17, [
      '.kkkk.',
      'kasssk',
      'kasssk',
      'kasfsk',
      'kasssk',
      'kaaask',
      '.kaak.',
      '..kk..',
    ])
  }
  stamp(15, y + 13, shorts)
  jersey(24, y, false)
  stamp(16, y - 13, heads.front)
}

pixels.fill(0, 0, width * 192 * 4)
for (const [row, rep] of [pushUp, pullUp].entries()) {
  for (const [frame, amount] of depth.entries()) {
    origin = (row * 96 * width + frame * 96) * 4
    rep(amount)
  }
}
await sharp(pixels.subarray(0, width * 192 * 4), { raw: { width, height: 192, channels: 4 } })
  .png({ palette: true, colours: 32, dither: 0 })
  .toFile('public/sprites/arena/training-reps.png')
