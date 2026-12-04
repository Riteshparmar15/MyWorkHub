import {
  type MotionStyle,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
} from 'framer-motion'
import { useEffect, useMemo, useRef } from 'react'

export interface RandomDriftOptions {
  /** Maximum horizontal travel in pixels from the resting position. */
  maxX?: number
  /** Maximum vertical travel in pixels from the resting position. */
  maxY?: number
  /** Maximum tilt in degrees. */
  maxRotate?: number
  /** Base drift speed in pixels per second. */
  speed?: number
  /** Gently steadies movement (e.g. during active button focus or loading) without snapping. */
  paused?: boolean
}

export interface DriftState {
  initialized: boolean
  x: number
  y: number
  rotate: number
  angle: number
  angularVelocity: number
  speed: number
  targetSpeed: number
  nextDecisionMs: number
  rotPhase: number
  speedFactor: number
  viewportScale: number
}

export function createDriftState(speed: number, rng: () => number = Math.random): DriftState {
  return {
    initialized: true,
    x: 0,
    y: 0,
    rotate: 0,
    angle: rng() * Math.PI * 2,
    angularVelocity: (rng() - 0.5) * 1.8,
    speed: speed * (0.85 + rng() * 0.35),
    targetSpeed: speed * (0.75 + rng() * 0.55),
    nextDecisionMs: 700 + rng() * 1200,
    rotPhase: rng() * Math.PI * 2,
    speedFactor: 1,
    viewportScale: 1,
  }
}

/**
 * Advances a bounded multi-directional drift state by one animation frame while
 * keeping card offset strictly inside its elliptical safety radius.
 */
export function stepDriftState(
  state: DriftState,
  deltaMs: number,
  options: Required<RandomDriftOptions>,
  rng: () => number = Math.random,
): void {
  const dt = Math.min(deltaMs, 48) / 1000
  if (dt <= 0) return

  const targetFactor = options.paused ? 0.1 : 1
  state.speedFactor += (targetFactor - state.speedFactor) * Math.min(1, dt * 6)

  const boundX = Math.max(2, options.maxX * state.viewportScale)
  const boundY = Math.max(2, options.maxY * state.viewportScale)

  const nx = state.x / boundX
  const ny = state.y / boundY
  const radialSq = nx * nx + ny * ny
  const inwardAngle = Math.atan2(-ny, -nx)

  state.nextDecisionMs -= deltaMs * state.speedFactor
  if (state.nextDecisionMs <= 0) {
    // Pick a fresh random compass trajectory, curving back across the zone near edges
    state.angle =
      radialSq > 0.55
        ? inwardAngle + (rng() - 0.5) * Math.PI * 0.9
        : state.angle + (rng() - 0.5) * Math.PI * 1.25
    state.angularVelocity = (rng() - 0.5) * 2.1
    state.targetSpeed = options.speed * (0.75 + rng() * 0.6)
    state.nextDecisionMs = 850 + rng() * 1350
  }

  state.speed += (state.targetSpeed - state.speed) * Math.min(1, dt * 2.5)
  state.angle += state.angularVelocity * dt * state.speedFactor
  state.rotPhase += dt * 1.45 * state.speedFactor

  // Gently steer inward when approaching the elliptical travel boundary
  if (radialSq > 0.45) {
    const angleDiff = Math.atan2(
      Math.sin(inwardAngle - state.angle),
      Math.cos(inwardAngle - state.angle),
    )
    const steerStrength = Math.min(5, (radialSq - 0.45) * 5.2)
    state.angle += angleDiff * steerStrength * dt * state.speedFactor
  }

  const effectiveSpeed = state.speed * state.speedFactor * state.viewportScale
  state.x += Math.cos(state.angle) * effectiveSpeed * dt
  state.y += Math.sin(state.angle) * effectiveSpeed * dt

  const clampedRadius = Math.hypot(state.x / boundX, state.y / boundY)
  if (clampedRadius > 1) {
    state.x /= clampedRadius
    state.y /= clampedRadius
  }

  const targetRotate =
    (Math.cos(state.angle) * 0.55 + Math.sin(state.rotPhase) * 0.45) *
    options.maxRotate *
    state.viewportScale
  state.rotate += (targetRotate - state.rotate) * Math.min(1, dt * 3)
}

/**
 * Drives continuous, multi-directional GPU-composited card drift without
 * triggering React re-renders on every animation frame.
 */
export function useRandomDrift({
  maxX = 17,
  maxY = 18,
  maxRotate = 1.6,
  speed = 16,
  paused = false,
}: RandomDriftOptions = {}) {
  const shouldReduceMotion = useReducedMotion()
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const rotate = useMotionValue(0)

  const pausedRef = useRef(paused)
  useEffect(() => {
    pausedRef.current = paused
  }, [paused])

  const stateRef = useRef<DriftState>({
    initialized: false,
    x: 0,
    y: 0,
    rotate: 0,
    angle: 0,
    angularVelocity: 0,
    speed,
    targetSpeed: speed,
    nextDecisionMs: 0,
    rotPhase: 0,
    speedFactor: 1,
    viewportScale: 1,
  })

  useEffect(() => {
    const state = stateRef.current
    if (!state.initialized) {
      Object.assign(state, createDriftState(speed))
    }

    const updateViewportScale = () => {
      state.viewportScale = window.innerWidth < 640 ? 0.45 : 1
    }
    updateViewportScale()
    window.addEventListener('resize', updateViewportScale, { passive: true })

    if (shouldReduceMotion) {
      state.x = 0
      state.y = 0
      state.rotate = 0
      x.set(0)
      y.set(0)
      rotate.set(0)
    }

    return () => {
      window.removeEventListener('resize', updateViewportScale)
    }
  }, [rotate, shouldReduceMotion, speed, x, y])

  useAnimationFrame((_, deltaMs) => {
    if (shouldReduceMotion) return
    const state = stateRef.current
    if (!state.initialized) return

    stepDriftState(state, deltaMs, {
      maxX,
      maxY,
      maxRotate,
      speed,
      paused: pausedRef.current,
    })

    x.set(state.x)
    y.set(state.y)
    rotate.set(state.rotate)
  })

  const driftStyle = useMemo<MotionStyle | undefined>(
    () =>
      shouldReduceMotion
        ? undefined
        : {
            x,
            y,
            rotate,
            willChange: 'transform',
          },
    [rotate, shouldReduceMotion, x, y],
  )

  return { x, y, rotate, shouldReduceMotion, driftStyle }
}
