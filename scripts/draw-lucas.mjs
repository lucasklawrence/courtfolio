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
const poses = ['idle', 'dribble', 'walk', 'spin', 'work', 'trophy', 'pet']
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

function draw(pose, view, frame) {
  const back = view === 'up'
  const side = view === 'left' || view === 'right'
  const run = pose === 'walk'
  const pet = pose === 'pet'
  const work = pose === 'work'
  const dribble = run || pose === 'dribble'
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
  const handY = [23, 24, 26, 28, 29, 28, 26, 24][frame]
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
    basketball(ballX, ballY, frame)
    limb([
      [x + 7, y + 5],
      [x + 10, y + 10],
      [ballX + 4, handY],
    ])
    box(ballX + 3, handY - 2, 5, 4, 'k')
    box(ballX + 3, handY - 1, 4, 2, 's')
  } else if (pose === 'spin') {
    limb([
      [31, y + 5],
      [34, 27 + wave],
      [39, 25 + wave],
      [40, 21 + wave],
    ])
    box(39, 15 + wave, 3, 6, 'k')
    box(40, 16 + wave, 1, 5, 's')
    basketball(35, 4 + wave, frame)
  } else if (pose === 'trophy') {
    limb([
      [31, y + 5],
      [34, y + 8],
      [39, 21 + lift],
    ])
    cup(5 + lift, frame)
  } else if (pet) {
    limb([
      [29, y + 5],
      [34, 32],
      [41, 36 + lift],
    ])
    box(41, 34 + lift, 5, 4, 'k')
    box(41, 35 + lift, 4, 2, 's')
  } else if (work) {
    limb([
      [25, y + 5],
      [27, 31],
      [28, 34 - (frame % 2)],
    ])
  } else {
    limb([
      [31, y + 5],
      [35, y + 11],
      [34, y + 15],
    ])
  }

  jersey(x, y, back)
  stamp(headX, headY, heads[back ? 'back' : side ? 'side' : 'front'])
  if (pose === 'idle' && frame === 6 && !back) {
    for (const i of side ? [9, 12] : [5, 10]) box(headX + i, headY + 9, 1, 2, 's')
  }

  const shoulder = [x - 10, y + 5]
  if (run && side) {
    limb([
      shoulder,
      [12 + Math.min(2, swing), y + 10],
      [13 + Math.round(swing * 1.6), y + 14 - Math.max(swing - 2, 0)],
    ])
  } else if (run) {
    limb([shoulder, [12, y + 9], [13, y + 13 + swing]])
  } else if (work) {
    limb([shoulder, [7, 30], [10, 33], [22, 32 + 2 * (frame % 2)]])
    laptop(frame)
  } else if (pet) {
    limb([shoulder, [10, 32], [16, 38]])
  } else if (pose === 'idle') {
    limb([shoulder, [8, y + 10], [9, y + 15]])
    basketball(5, y + 8, 1)
    stamp(4, y + 12, ['.kkk..', 'ksssk.', 'kssssk', 'kasssk', '.kaak.', '..kk..'])
  } else if (pose === 'trophy') {
    limb([shoulder, [9, y + 2], [8, 11 + lift]])
    box(5, 7 + lift, 7, 6, 'k')
    box(6, 8 + lift, 5, 4, 's')
    box(6, 11 + lift, 4, 1, 'a')
  } else {
    limb([shoulder, [11, y + 10], [12, y + 15]])
  }
}

for (const [action, pose] of poses.entries()) {
  for (const [direction, view] of views.entries()) {
    mirror = view === 'left'
    for (let frame = 0; frame < 8; frame++) {
      origin = ((action * 4 + direction) * 96 * width + frame * 96) * 4
      draw(pose, view, frame)
    }
  }
}

await sharp(pixels, { raw: { width, height, channels: 4 } })
  .png({ palette: true, colours: 32, dither: 0 })
  .toFile('public/sprites/lucas-court.png')
