import { useLayoutEffect, useRef, useState } from 'react'
import { useGameMotion } from './useGameMotion'
import {
  approach,
  companionSpot,
  distance,
  drive,
  nearestStation,
  onFloor,
  type Direction,
} from './movement'
import { START, WIDE_COURT, courtLayout, type CourtPoint, type Station } from './courtMap'
import type { LucasPose } from './LucasSprite'
import { CROSSOVER_MS, LUCAS_SHOT } from './ballTiming'
import { planShot, sampleShot, type Basket } from './shots'
import type { ZoePose } from './ZoeSprite'

type Facing = 'left' | 'right' | 'up' | 'down'
type Animation = {
  pose: LucasPose
  facing: Facing
  catPose: ZoePose
  catFacing: 'left' | 'right'
  nearby: Station | null
  arriving: boolean
}

type Controls = {
  hold: (source: string, direction: Direction) => void
  release: (source: string, allowTap?: boolean) => void
  stop: () => void
  walkTo: (point: CourtPoint, guided?: boolean) => void
  perform: (pose: LucasPose) => void
  shoot: (end?: Basket) => void
  skip: () => void
}

const idleSequence: [LucasPose, ZoePose, number][] = [
  ['idle', 'sit', 3200],
  ['dribble', 'sit', 2900],
  ['spin', 'stretch', 2300],
  ['idle', 'sit', 4700],
  ['work', 'sleep', 6500],
]

/** Movement is demand-driven. React only sees animation, destination and landmark changes. */
export function useCourtGame(entering: boolean, paused: boolean) {
  const floor = useRef<HTMLDivElement>(null)
  const player = useRef<HTMLDivElement>(null)
  const commands = useRef<Controls | null>(null)
  const reduced = useGameMotion()
  const ball = useRef<HTMLDivElement>(null)
  const shadow = useRef<HTMLDivElement>(null)
  const [layout, setLayout] = useState(WIDE_COURT)
  const [score, setScore] = useState(0)
  const [made, setMade] = useState<ReturnType<typeof planShot> | null>(null)
  const [marker, setMarker] = useState<CourtPoint | null>(null)
  const [look, setLook] = useState<Animation>({
    pose: entering ? 'walk' : 'idle',
    facing: entering ? 'up' : 'right',
    catPose: entering ? 'run' : 'sit',
    catFacing: 'left',
    nearby: null,
    arriving: entering,
  })

  const playerAnchor = useRef<HTMLDivElement>(null)
  const catAnchor = useRef<HTMLDivElement>(null)
  const position = useRef(START)
  const arrival = useRef(entering && !reduced)

  useLayoutEffect(() => {
    const court = floor.current
    const sprite = player.current
    const lucas = playerAnchor.current
    const zoe = catAnchor.current
    if (!court || !sprite || !lucas || !zoe) return
    const size = { width: court.clientWidth, height: court.clientHeight }
    let height = sprite.offsetWidth
    const keys = new Map<string, Direction>()
    let target: CourtPoint | null = null
    let side = 1
    let frame: number | null = null
    let last = 0
    let idleTimer: number | undefined
    let hidden = document.hidden
    let state: Animation = {
      pose: 'idle',
      facing: 'right',
      catPose: 'sit',
      catFacing: 'left',
      nearby: null,
      arriving: arrival.current,
    }
    let cat = companionSpot(position.current, size, height, side)
    let routeStart = 0
    let pressedAt = 0
    let guided = false
    let crossoverUntil = 0
    let shot: ReturnType<typeof planShot> | null = null
    let launch = 0
    let scored = false
    const ballSprite = ball.current
    const ballShadow = shadow.current

    function clearPlay() {
      if (ballSprite) ballSprite.hidden = true
      if (ballShadow) ballShadow.hidden = true
      shot = null
      crossoverUntil = 0
      setMade(null)
    }

    function update(changes: Partial<Animation>) {
      if (!(Object.keys(changes) as (keyof Animation)[]).some(k => state[k] !== changes[k])) return
      state = { ...state, ...changes }
      setLook(state)
    }

    function paint() {
      const point = position.current
      if (lucas && zoe) {
        lucas.style.transform = `translate3d(${Math.round(point.x * size.width)}px,${Math.round(point.y * size.height)}px,0)`
        zoe.style.transform = `translate3d(${Math.round(cat.x * size.width)}px,${Math.round(cat.y * size.height)}px,0)`
      }
      update({
        nearby: arrival.current
          ? null
          : nearestStation(point, size, height, courtLayout(size).stations),
      })
    }

    function idle(index = 0) {
      window.clearTimeout(idleTimer)
      const [pose, catPose, duration] = idleSequence[index]
      update({
        pose,
        catPose,
        facing: state.facing === 'left' ? 'left' : 'right',
        catFacing: cat.x > position.current.x ? 'left' : 'right',
      })
      if (!paused && !reduced && !hidden) {
        idleTimer = window.setTimeout(() => idle((index + 1) % idleSequence.length), duration)
      }
    }

    function clearTarget() {
      target = null
      guided = false
      setMarker(null)
    }

    function stop() {
      clearPlay()
      keys.clear()
      clearTarget()
      if (frame !== null) cancelAnimationFrame(frame)
      frame = null
      if (arrival.current) {
        arrival.current = false
        position.current = START
        update({ arriving: false })
      }
      cat = companionSpot(position.current, size, height, side)
      paint()
      idle()
    }

    function schedule() {
      if (frame !== null || hidden) return
      window.clearTimeout(idleTimer)
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }

    function shoot(end?: Basket) {
      if (shot) return
      stop()
      window.clearTimeout(idleTimer)
      shot = planShot(position.current, size, height, end)
      launch = performance.now()
      scored = false
      update({ pose: reduced ? 'watch' : 'shoot', facing: shot.side === 1 ? 'right' : 'left' })
      schedule()
    }

    function fly(now: number, play: ReturnType<typeof planShot>) {
      const ms = now - launch
      if ((reduced || ms >= play.netMs) && !scored) {
        setScore(total => total + play.points)
        setMade(play)
        scored = true
      }
      if (ms >= (reduced ? 650 : play.totalMs)) {
        clearPlay()
        idle()
        return
      }
      if (!reduced && ms >= LUCAS_SHOT.releaseMs && ballSprite && ballShadow) {
        const { x, y, angle, ground, scale } = sampleShot(play, ms)
        const diameter = 2 * play.radius
        ballSprite.hidden = false
        ballShadow.hidden = false
        ballSprite.style.width = ballShadow.style.width = diameter + 'px'
        ballSprite.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%) rotate(${angle}deg) scale(${scale})`
        ballShadow.style.transform = `translate3d(${x}px,${ground}px,0) translate(-50%,-50%) scale(${scale})`
        if (ms >= LUCAS_SHOT.durationMs) update({ pose: 'watch' })
      }
      frame = requestAnimationFrame(tick)
    }

    function tick(now: number) {
      frame = null
      if (shot) return fly(now, shot)
      if (crossoverUntil && now >= crossoverUntil) {
        crossoverUntil = 0
        update({ pose: 'idle' })
      }
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000))
      last = now
      const before = position.current
      let next = before
      const speed = Math.max(210, Math.max(size.width, size.height) * 0.38)
      if (arrival.current) {
        if (!routeStart) routeStart = now
        const progress = Math.min(1, (now - routeStart) / 1050)
        next = { x: START.x, y: START.y + (1.14 - START.y) * (1 - progress) ** 1.35 }
        if (progress >= 1) {
          arrival.current = false
          update({ arriving: false })
        }
      } else if (keys.size) {
        next = drive(before, keys.values(), size, height, speed * dt)
      } else if (target) {
        next = approach(before, target, size, speed * dt * (guided ? 1.8 : 1))
        if (next === target) clearTarget()
      }

      const dx = (next.x - before.x) * size.width
      const dy = (next.y - before.y) * size.height
      const moving = next.x !== before.x || next.y !== before.y
      if (moving) {
        const facing =
          Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down'
        if (Math.abs(dx) > 0.01) side = dx < 0 ? 1 : -1
        if (!crossoverUntil) update({ pose: 'walk', facing })
      } else if (state.pose === 'walk' && !arrival.current) update({ pose: 'idle' })
      position.current = next

      const spot = companionSpot(next, size, height, side)
      const gap = distance(cat, spot, size)
      const catching = gap > 1.2 && !reduced
      if (catching) {
        const step = gap * -Math.expm1(-dt / 0.13)
        update({
          catPose: 'run',
          catFacing:
            Math.abs(spot.x - cat.x) < 0.001 ? state.catFacing : spot.x < cat.x ? 'left' : 'right',
        })
        cat = approach(cat, spot, size, step)
      } else {
        cat = spot
        update({ catPose: 'sit' })
      }
      paint()
      if (
        crossoverUntil ||
        arrival.current ||
        target ||
        (keys.size && (moving || dt === 0)) ||
        catching
      ) {
        frame = requestAnimationFrame(tick)
      } else idle()
    }

    function resize() {
      if (!court || !sprite || !court.clientWidth || !court.clientHeight) return
      if (shot && (size.width !== court.clientWidth || size.height !== court.clientHeight)) stop()
      size.width = court.clientWidth
      size.height = court.clientHeight
      setLayout(courtLayout(size))
      height = sprite.offsetWidth
      if (!arrival.current) position.current = onFloor(position.current, size, height)
      if (target) {
        target = onFloor(target, size, height)
        if (!guided) setMarker(target)
      }
      cat = companionSpot(position.current, size, height, side)
      paint()
    }

    function perform(pose: LucasPose) {
      if (pose === 'shoot') return shoot()
      if (pose === 'crossover') {
        if (crossoverUntil || shot) return
        if (arrival.current) stop()
        const right = state.facing !== 'left'
        const fromRight = state.pose === 'idle' ? !right : right
        crossoverUntil = performance.now() + CROSSOVER_MS
        update({ pose, facing: fromRight ? 'right' : 'left', catPose: 'sit' })
        schedule()
        return
      }
      stop()
      window.clearTimeout(idleTimer)
      const facing = cat.x > position.current.x ? 'right' : 'left'
      update({ pose, facing, catPose: pose === 'pet' ? 'pet' : pose === 'work' ? 'sleep' : 'sit' })
      idleTimer = window.setTimeout(() => idle(), pose === 'pet' ? 1800 : 5200)
    }

    function suspend() {
      // Returning to a guided stop should put the speaker under the dialogue.
      if (guided && target) position.current = target
      hidden = document.hidden
      stop()
    }

    commands.current = {
      hold(source, direction) {
        if (keys.has(source)) return
        if (arrival.current || shot) stop()
        clearTarget()
        if (!keys.size) pressedAt = performance.now()
        keys.set(source, direction)
        schedule()
      },
      release(source, allowTap = true) {
        if (!keys.has(source)) return
        // Even a very quick tap, released between animation frames, takes a step.
        if (allowTap && keys.size === 1 && performance.now() - pressedAt < 65) {
          target = drive(position.current, keys.values(), size, height, Math.max(8, height * 0.12))
        }
        keys.delete(source)
        schedule()
      },
      stop,
      perform,
      shoot,
      skip: stop,
      walkTo(point, tour = false) {
        if (arrival.current || shot || crossoverUntil) stop()
        keys.clear()
        guided = tour
        target = onFloor(point, size, height)
        if (reduced) {
          position.current = target
          stop()
        } else {
          setMarker(tour ? null : target)
          schedule()
        }
      },
    }
    if (reduced && arrival.current) {
      arrival.current = false
      state.arriving = false
      position.current = START
    }
    clearPlay()
    setMarker(null)
    if (arrival.current) position.current = { x: START.x, y: 1.14 }
    resize()
    if (arrival.current) schedule()
    else {
      setLook(state)
      idle()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(court)
    observer.observe(sprite)
    window.addEventListener('blur', suspend)
    document.addEventListener('visibilitychange', suspend)
    return () => {
      observer.disconnect()
      window.removeEventListener('blur', suspend)
      document.removeEventListener('visibilitychange', suspend)
      if (frame !== null) cancelAnimationFrame(frame)
      window.clearTimeout(idleTimer)
      commands.current = null
    }
  }, [paused, reduced])

  return {
    floor,
    player,
    commands,
    look,
    marker,
    position,
    playerAnchor,
    catAnchor,
    reduced,
    ball,
    shadow,
    made,
    score,
    layout,
  }
}
