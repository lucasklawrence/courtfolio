'use client'

import { useId, type JSX } from 'react'

import { svgId } from './ui'

/** Where the horizon sits, as a share of the screen's height from the top. */
const HORIZON = 0.6

/**
 * A deterministic run of building silhouettes across a 1200-unit strip,
 * from a fixed seed so the server and the browser draw the same skyline.
 */
function skyline(seed: number, minH: number, maxH: number): { x: number; w: number; h: number }[] {
  let s = seed
  const rand = () => {
    s = (s * 1103515245 + 12345) % 2147483648
    return s / 2147483648
  }
  const out: { x: number; w: number; h: number }[] = []
  for (let x = 0; x < 1200;) {
    const w = 18 + Math.round(rand() * 34)
    const h = minH + Math.round(rand() * (maxH - minH))
    out.push({ x, w, h })
    x += w + Math.round(rand() * 4)
  }
  return out
}

const FAR = skyline(7, 40, 120)
const NEAR = skyline(42, 24, 170)

/** One palm silhouette, standing on its base at the bottom of a 100 × 200 box. */
function Palm({ className, flip = false }: { className: string; flip?: boolean }): JSX.Element {
  return (
    <svg
      viewBox="0 0 100 200"
      className={className}
      style={flip ? { transform: 'scaleX(-1)' } : undefined}
      aria-hidden
    >
      <g fill="#0d0216">
        <path d="M46 200C48 150 56 104 60 62h5c-3 42-9 88-11 138z" />
        <path d="M62 60Q30 38 4 64q28-14 58 2z" />
        <path d="M62 60q30-24 36 8-10-18-36-2z" />
        <path d="M62 60Q40 18 18 22q26 10 44 40z" />
        <path d="M62 60q18-42 38-30-22-2-36 32z" />
        <path d="M62 60q-2-32-12-50 18 20 14 50z" />
        <path d="M62 60q-42 10-48 40 16-24 48-34z" />
        <path d="M62 60q38 10 34 42-8-26-34-36z" />
        <circle cx="62" cy="64" r="3.5" />
      </g>
    </svg>
  )
}

/**
 * The skin's full-screen backdrop, all original vector art: a magenta to
 * orange sunset sky, a striped sun sinking behind two layers of skyline,
 * palms at either edge, a teal perspective grid for the ground, and a faint
 * VHS scanline and vignette pass over everything. Static, so it needs no
 * reduced-motion variant.
 */
export function Backdrop(): JSX.Element {
  const uid = useId()
  const sunFill = svgId(uid, 'sun-fill')
  const sunMask = svgId(uid, 'sun-mask')
  const top = `${HORIZON * 100}%`
  const floor = `${(1 - HORIZON) * 100}%`
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(to bottom, #12042a 0%, #2c0a52 22%, #7a1470 40%, #d42a6e ${HORIZON * 100 - 10}%, #ff7a3c ${HORIZON * 100 - 1}%, #062b35 ${top}, #031118 100%)`,
        }}
      />
      <div className="absolute inset-x-0 top-0 overflow-hidden" style={{ height: top }}>
        <svg
          viewBox="0 0 100 100"
          className="absolute left-1/2 w-[min(78vw,420px)] -translate-x-1/2"
          style={{ bottom: 'calc(min(78vw, 420px) * -0.2)' }}
        >
          <defs>
            <linearGradient id={sunFill} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffe66d" />
              <stop offset="0.55" stopColor="#ff8a3d" />
              <stop offset="1" stopColor="#ff2e88" />
            </linearGradient>
            <mask id={sunMask}>
              <rect width="100" height="100" fill="#fff" />
              {[52, 59, 65, 70.5, 75.5, 80].map((y, i) => (
                <rect key={y} x="0" y={y} width="100" height={1.2 + i * 0.7} fill="#000" />
              ))}
            </mask>
          </defs>
          <circle cx="50" cy="50" r="48" fill={`url(#${sunFill})`} mask={`url(#${sunMask})`} />
        </svg>
        <svg
          viewBox="0 0 1200 200"
          preserveAspectRatio="xMidYMax slice"
          className="absolute inset-x-0 bottom-0 h-[30%] w-full"
        >
          {FAR.map(b => (
            <rect key={`f${b.x}`} x={b.x} y={200 - b.h} width={b.w} height={b.h} fill="#3a0d4f" />
          ))}
          {NEAR.map((b, i) => (
            <g key={`n${b.x}`}>
              <rect x={b.x} y={200 - b.h} width={b.w} height={b.h} fill="#1a0629" />
              {i % 5 === 2 && (
                <rect
                  x={b.x + b.w / 2 - 1}
                  y={200 - b.h - 16}
                  width="2"
                  height="16"
                  fill="#1a0629"
                />
              )}
              {b.h > 70 &&
                [0.25, 0.45, 0.65].map(f => (
                  <rect
                    key={f}
                    x={b.x + 5}
                    y={200 - b.h * (1 - f)}
                    width={Math.max(b.w - 10, 2)}
                    height="2"
                    fill={i % 3 === 0 ? '#ff4fa3' : '#ffb35c'}
                    opacity="0.35"
                  />
                ))}
            </g>
          ))}
        </svg>
        <Palm className="absolute -left-6 bottom-0 h-[42%] max-h-72" />
        <Palm className="absolute -right-4 bottom-0 h-[34%] max-h-60" flip />
      </div>
      <svg
        viewBox="0 0 400 300"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-0 w-full"
        style={{ height: floor }}
      >
        <g stroke="#2dd4bf" strokeOpacity="0.45" vectorEffect="non-scaling-stroke">
          {[0.02, 0.06, 0.12, 0.2, 0.31, 0.45, 0.62, 0.82].map(t => (
            <line
              key={t}
              x1="0"
              x2="400"
              y1={t * 300}
              y2={t * 300}
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {Array.from({ length: 17 }, (_, i) => -600 + i * 100).map(x => (
            <line key={x} x1="200" y1="0" x2={x} y2="300" vectorEffect="non-scaling-stroke" />
          ))}
        </g>
      </svg>
      <div
        className="absolute inset-0"
        style={{
          background:
            'repeating-linear-gradient(to bottom, transparent 0 2px, rgba(0,0,0,0.16) 2px 3px), radial-gradient(ellipse at center, transparent 55%, rgba(5,0,12,0.75) 100%)',
        }}
      />
    </div>
  )
}
