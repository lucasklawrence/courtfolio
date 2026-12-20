import { useLayoutEffect, useRef, useState } from 'react'
import { useCourtScore } from './useCourtScore'
import { useGameMotionPreference } from './useGameMotion'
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
import { CROSSOVER_MS, CUT_MS, LUCAS_SHOT, SPIN_MS } from './ballTiming'
import { CROSSOVERS, isCut, isCrossover, needsBall } from './crossovers'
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
  sprint: (active: boolean) => void
  retrieve: () => void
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
  const reduced = useGameMotionPreference()
  const ball = useRef<HTMLDivElement>(null)
  const shadow = useRef<HTMLDivElement>(null)
  const [layout, setLayout] = useState(WIDE_COURT)
  const { score, addPoints, resetScore } = useCourtScore()
  // A shot outlives any walk, turn, focus change or motion preference change.
  const play = useRef<{
    shot: ReturnType<typeof planShot>
    start: number
    scored: boolean
    settled: boolean
  } | null>(null)
  const [away, setAway] = useState<'air' | CourtPoint | null>(null)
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
  // Keep the sequence through menu visits, pauses and changes to motion settings.
  const nextCut = useRef(0)
  const arrival = useRef(entering)

  useLayoutEffect(() => {
    // A server snapshot cannot decide whether to skip the requested run-in.
    if (reduced === null) return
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
      pose: play.current ? 'watch' : 'idle',
      facing: play.current?.shot.side === -1 ? 'left' : 'right',
      catPose: 'sit',
      catFacing: 'left',
      nearby: null,
      arriving: arrival.current,
    }
    let cat = companionSpot(position.current, size, height, side)
    let routeStart = 0
    let pressedAt = 0
    let guided = false
    let retrieving = false
    let moveUntil = 0
    let running = false
    let previousX = 0
    let lastHorizontal = 0
    const ballSprite = ball.current
    const ballShadow = shadow.current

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
      if (play.current) {
        if (play.current.settled || state.pose !== 'shoot')
          update({ pose: 'watch', catPose: 'sit' })
        return
      }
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
      retrieving = false
      guided = false
      setMarker(null)
    }

    function stop() {
      moveUntil = 0
      previousX = 0
      running = false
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
      if (play.current && !play.current.settled) schedule()
    }

    function schedule() {
      if (frame !== null || hidden) return
      window.clearTimeout(idleTimer)
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }

    function shoot(end?: Basket) {
      if (play.current) return retrieve()
      if (arrival.current) stop()
      clearTarget()
      moveUntil = 0
      previousX = 0
      window.clearTimeout(idleTimer)
      const shot = planShot(position.current, size, height, end)
      play.current = { shot, start: performance.now(), scored: false, settled: false }
      setAway('air')
      update({ pose: reduced ? 'watch' : 'shoot', facing: shot.side === 1 ? 'right' : 'left' })
      schedule()
    }

    function paintBall(shot: ReturnType<typeof planShot>, ms: number) {
      if (!ballSprite || !ballShadow) return
      const { x, y, ground, angle, scale } = sampleShot(shot, ms)
      ballSprite.hidden = false
      ballShadow.hidden = false
      ballSprite.style.width = ballShadow.style.width = 2 * shot.radius + 'px'
      ballSprite.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%) rotate(${angle}deg) scale(${scale})`
      ballShadow.style.transform = `translate3d(${x}px,${ground}px,0) translate(-50%,-50%) scale(${scale})`
    }

    // Only the gather locks the feet. Once the ball leaves the hand, both actors
    // move independently, even if a new destination arrives on the same frame.
    function fly(now: number) {
      const active = play.current
      if (!active || active.settled) return
      const { shot } = active
      const ms = reduced ? shot.totalMs : now - active.start
      if (ms < LUCAS_SHOT.releaseMs) return true
      paintBall(shot, ms)
      if (ms >= LUCAS_SHOT.durationMs && state.pose === 'shoot') update({ pose: 'watch' })
      if (ms >= shot.netMs && !active.scored) {
        active.scored = true
        addPoints(shot.points)
        if (!reduced) setMade(shot)
      }
      if (ms >= shot.totalMs) {
        active.settled = true
        setMade(null)
        setAway(shot.pickup)
      }
      return false
    }

    function collect() {
      const active = play.current
      if (
        !active?.settled ||
        distance(position.current, active.shot.pickup, size) > Math.max(16, height * 0.42)
      )
        return
      play.current = null
      if (ballSprite) ballSprite.hidden = true
      if (ballShadow) ballShadow.hidden = true
      setAway(null)
      previousX = 0
      update({ pose: state.pose === 'walkFree' ? 'walk' : 'idle' })
    }

    function retrieve() {
      if (!play.current?.settled) return
      commands.current?.walkTo(play.current.shot.pickup)
    }

    function tick(now: number) {
      frame = null
      if (fly(now)) {
        last = now
        frame = requestAnimationFrame(tick)
        return
      }
      if (moveUntil && now >= moveUntil) {
        moveUntil = 0
        update({ pose: 'idle' })
      }
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000))
      last = now
      const before = position.current
      let next = before
      const plant = isCut(state.pose) ? 1 - Math.max(0, moveUntil - now) / CUT_MS : 1
      const speed =
        Math.max(210, Math.max(size.width, size.height) * 0.38) *
        (running && keys.size ? 1.55 : 1) *
        (0.48 + 0.52 * plant)
      const automatic = arrival.current || guided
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
        const horizontal = Math.abs(dx) > 0.01 && Math.abs(dx) + 0.01 >= Math.abs(dy)
        if (automatic || play.current || !horizontal) previousX = 0
        else {
          const direction = Math.sign(dx)
          // A short release between A and D or a slide through the middle of the pad
          // is still one move. Starting a new run after a pause is not a crossover.
          if (
            !reduced &&
            (!moveUntil || isCut(state.pose)) &&
            direction === -previousX &&
            now - lastHorizontal < 260
          ) {
            moveUntil = now + CUT_MS
            const pose = CROSSOVERS[nextCut.current].cut
            nextCut.current = (nextCut.current + 1) % CROSSOVERS.length
            update({ pose, facing: direction < 0 ? 'left' : 'right' })
          }
          previousX = direction
          lastHorizontal = now
        }
        if (!moveUntil) update({ pose: play.current ? 'walkFree' : 'walk', facing })
      } else if (state.pose === 'walk' || state.pose === 'walkFree')
        update({ pose: play.current ? 'watch' : 'idle' })
      position.current = next
      // A player who beats the rebound to its landing spot is already in reach.
      if (!automatic) collect()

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
        (play.current && !play.current.settled) ||
        moveUntil ||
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
      const changed =
        size.width !== court.clientWidth ||
        size.height !== court.clientHeight ||
        height !== sprite.offsetWidth
      size.width = court.clientWidth
      size.height = court.clientHeight
      setLayout(courtLayout(size))
      height = sprite.offsetWidth
      const active = play.current
      if (active && (changed || active.settled)) {
        const old = active.shot
        const resized = planShot(old.origin, size, height, old.end)
        active.shot = { ...resized, points: old.points, netMs: old.netMs, totalMs: old.totalMs }
        if (state.pose === 'shoot') update({ facing: active.shot.side === 1 ? 'right' : 'left' })
        if (active.settled) {
          if (retrieving) target = active.shot.pickup
          paintBall(active.shot, active.shot.totalMs)
          setAway(active.shot.pickup)
        } else if (active.scored) setMade(active.shot)
      }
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
      if (pose === 'idle') return stop()
      if (play.current && (needsBall(pose) || !play.current.settled)) return
      previousX = 0
      if (pose === 'spin' && (keys.size || target)) {
        moveUntil = performance.now() + SPIN_MS
        update({ pose, facing: state.facing === 'left' ? 'left' : 'right' })
        schedule()
        return
      }
      if (isCrossover(pose)) {
        if (moveUntil) return
        if (arrival.current) stop()
        const right = state.facing !== 'left'
        const fromRight = state.pose === 'idle' ? !right : right
        moveUntil = performance.now() + CROSSOVER_MS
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
        if (arrival.current) stop()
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
      sprint(active) {
        running = active
      },
      retrieve,
      stop,
      perform,
      shoot,
      skip: stop,
      walkTo(point, tour = false) {
        if (arrival.current || (moveUntil && (tour || !isCut(state.pose)))) stop()
        keys.clear()
        guided = tour
        retrieving = !tour && point === play.current?.shot.pickup
        target = onFloor(point, size, height)
        if (reduced) {
          position.current = target
          if (!tour) collect()
          stop()
        } else {
          if (!tour && play.current?.settled && distance(target, position.current, size) < 1)
            collect()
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
    setMarker(null)
    if (arrival.current) position.current = { x: START.x, y: 1.14 }
    resize()
    if (!arrival.current) setLook(state)
    if (arrival.current || (play.current && !play.current.settled)) schedule()
    else idle()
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
  }, [paused, reduced, addPoints])

  return {
    floor,
    player,
    commands,
    look,
    marker,
    position,
    playerAnchor,
    catAnchor,
    reduced: reduced ?? true,
    ball,
    shadow,
    made,
    away,
    score,
    resetScore,
    layout,
  }
}
