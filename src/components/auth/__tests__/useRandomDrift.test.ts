import { describe, expect, it } from 'vitest'
import { createDriftState, stepDriftState } from '@/components/auth/useRandomDrift'

function createSeededRng(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 0x100000000
  }
}

describe('useRandomDrift physics', () => {
  it('explores multiple directions while staying strictly inside elliptical bounds', () => {
    const rng = createSeededRng(42)
    const state = createDriftState(16, rng)
    const options = {
      maxX: 17,
      maxY: 18,
      maxRotate: 1.6,
      speed: 16,
      paused: false,
    }

    let minX = 0
    let maxXSeen = 0
    let minY = 0
    let maxYSeen = 0

    for (let i = 0; i < 900; i += 1) {
      stepDriftState(state, 16.67, options, rng)
      minX = Math.min(minX, state.x)
      maxXSeen = Math.max(maxXSeen, state.x)
      minY = Math.min(minY, state.y)
      maxYSeen = Math.max(maxYSeen, state.y)

      const normalizedRadius = Math.hypot(state.x / options.maxX, state.y / options.maxY)
      expect(normalizedRadius).toBeLessThanOrEqual(1.0001)
      expect(Math.abs(state.rotate)).toBeLessThanOrEqual(options.maxRotate + 0.01)
    }

    expect(minX).toBeLessThan(-4)
    expect(maxXSeen).toBeGreaterThan(4)
    expect(minY).toBeLessThan(-4)
    expect(maxYSeen).toBeGreaterThan(4)
  })

  it('steadies movement significantly when paused', () => {
    const rng = createSeededRng(99)
    const active = createDriftState(16, rng)
    const steady = createDriftState(16, createSeededRng(99))

    for (let i = 0; i < 60; i += 1) {
      stepDriftState(
        active,
        16.67,
        { maxX: 17, maxY: 18, maxRotate: 1.6, speed: 16, paused: false },
        rng,
      )
      stepDriftState(
        steady,
        16.67,
        { maxX: 17, maxY: 18, maxRotate: 1.6, speed: 16, paused: true },
        createSeededRng(99),
      )
    }

    const activeDisplacement = Math.hypot(active.x, active.y)
    const steadyDisplacement = Math.hypot(steady.x, steady.y)
    expect(steadyDisplacement).toBeLessThan(activeDisplacement * 0.4)
  })
})
