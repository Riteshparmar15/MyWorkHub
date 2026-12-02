import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion'
import { useTheme } from 'next-themes'
import { useEffect, useId, useRef } from 'react'

const GRID_SIZE = 56

interface GridBeam {
  axis: 'x' | 'y'
  track: number
  reverse?: boolean
  duration: number
  delay: number
  tone: 'indigo' | 'teal'
}

interface PulseCell {
  col: number
  row: number
  duration: number
  delay: number
  tone: 'indigo' | 'teal'
}

const GRID_BEAMS: GridBeam[] = [
  { axis: 'x', track: 2, duration: 5.2, delay: 0.2, tone: 'indigo' },
  { axis: 'x', track: 5, reverse: true, duration: 6.6, delay: 1.4, tone: 'teal' },
  { axis: 'x', track: 9, duration: 5.8, delay: 2.9, tone: 'indigo' },
  { axis: 'x', track: 13, reverse: true, duration: 7.2, delay: 0.8, tone: 'teal' },
  { axis: 'y', track: 3, duration: 6.0, delay: 0.6, tone: 'teal' },
  { axis: 'y', track: 8, reverse: true, duration: 6.9, delay: 2.1, tone: 'indigo' },
  { axis: 'y', track: 15, duration: 5.5, delay: 1.2, tone: 'teal' },
  { axis: 'y', track: 22, reverse: true, duration: 6.4, delay: 3.3, tone: 'indigo' },
  { axis: 'y', track: 28, duration: 7.1, delay: 1.8, tone: 'teal' },
]

const PULSE_CELLS: PulseCell[] = [
  { col: 2, row: 3, duration: 5.2, delay: 0.3, tone: 'indigo' },
  { col: 6, row: 1, duration: 6.1, delay: 1.8, tone: 'teal' },
  { col: 4, row: 9, duration: 5.7, delay: 2.6, tone: 'teal' },
  { col: 11, row: 4, duration: 6.4, delay: 0.7, tone: 'indigo' },
  { col: 15, row: 2, duration: 5.5, delay: 3.1, tone: 'teal' },
  { col: 18, row: 7, duration: 6.8, delay: 1.2, tone: 'indigo' },
  { col: 21, row: 4, duration: 5.9, delay: 2.3, tone: 'teal' },
  { col: 9, row: 11, duration: 6.2, delay: 3.5, tone: 'indigo' },
  { col: 16, row: 12, duration: 5.4, delay: 0.5, tone: 'teal' },
  { col: 23, row: 10, duration: 6.5, delay: 2.0, tone: 'indigo' },
  { col: 26, row: 3, duration: 5.8, delay: 1.5, tone: 'teal' },
  { col: 29, row: 8, duration: 6.3, delay: 2.8, tone: 'indigo' },
]

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  kind: 'dot' | 'ring' | 'bento'
  tone: 'indigo' | 'teal'
  rotation: number
  vRot: number
  phase: number
  freq: number
  alpha: number
}

function drawRoundedSquare(
  ctx: CanvasRenderingContext2D,
  size: number,
  radius: number,
) {
  const half = size / 2
  const r = Math.min(radius, half)
  ctx.beginPath()
  ctx.moveTo(-half + r, -half)
  ctx.lineTo(half - r, -half)
  ctx.quadraticCurveTo(half, -half, half, -half + r)
  ctx.lineTo(half, half - r)
  ctx.quadraticCurveTo(half, half, half - r, half)
  ctx.lineTo(-half + r, half)
  ctx.quadraticCurveTo(-half, half, -half, half - r)
  ctx.lineTo(-half, -half + r)
  ctx.quadraticCurveTo(-half, -half, -half + r, -half)
  ctx.closePath()
}

export function AnimatedAuthBackdrop() {
  const shouldReduceMotion = useReducedMotion()
  const { resolvedTheme } = useTheme()
  const patternId = useId()
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const pointerX = useMotionValue(-600)
  const pointerY = useMotionValue(-600)
  const smoothX = useSpring(pointerX, { stiffness: 110, damping: 24, mass: 0.6 })
  const smoothY = useSpring(pointerY, { stiffness: 110, damping: 24, mass: 0.6 })

  const spotlightBg = useMotionTemplate`radial-gradient(540px circle at ${smoothX}px ${smoothY}px, color-mix(in srgb, var(--brand-blue) 18%, transparent) 0%, color-mix(in srgb, var(--brand-teal) 10%, transparent) 42%, transparent 72%)`

  const pointerStateRef = useRef({ x: -1000, y: -1000, active: false })

  useEffect(() => {
    if (shouldReduceMotion) return

    const handlePointerMove = (e: PointerEvent) => {
      pointerX.set(e.clientX)
      pointerY.set(e.clientY)
      pointerStateRef.current = { x: e.clientX, y: e.clientY, active: true }
    }

    const handlePointerLeave = () => {
      pointerStateRef.current = { x: -1000, y: -1000, active: false }
    }

    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    window.addEventListener('pointerleave', handlePointerLeave, { passive: true })

    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerleave', handlePointerLeave)
    }
  }, [pointerX, pointerY, shouldReduceMotion])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animationFrameId = 0
    let width = window.innerWidth
    let height = window.innerHeight
    let particles: Particle[] = []

    const getPalette = () => {
      const dark = document.documentElement.classList.contains('dark')
      return dark
        ? {
            indigo: '129, 140, 248',
            teal: '45, 212, 191',
            lineBoost: 0.25,
            nodeAlpha: 0.68,
          }
        : {
            indigo: '79, 70, 229',
            teal: '13, 148, 136',
            lineBoost: 0.2,
            nodeAlpha: 0.56,
          }
    }

    let palette = getPalette()

    const themeObserver = new MutationObserver(() => {
      palette = getPalette()
    })
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    })

    const createParticles = (w: number, h: number): Particle[] => {
      const count = Math.max(28, Math.min(56, Math.floor((w * h) / 25000)))
      const kinds: Particle['kind'][] = ['dot', 'dot', 'ring', 'bento']
      return Array.from({ length: count }, () => {
        const angle = Math.random() * Math.PI * 2
        const speed = 0.2 + Math.random() * 0.36
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: 2 + Math.random() * 2.8,
          kind: kinds[Math.floor(Math.random() * kinds.length)],
          tone: Math.random() > 0.45 ? 'indigo' : 'teal',
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.015,
          phase: Math.random() * Math.PI * 2,
          freq: 0.0007 + Math.random() * 0.0009,
          alpha: 0.45 + Math.random() * 0.55,
        }
      })
    }

    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (particles.length === 0) {
        particles = createParticles(width, height)
      } else {
        for (const p of particles) {
          p.x = Math.min(Math.max(p.x, 0), width)
          p.y = Math.min(Math.max(p.y, 0), height)
        }
      }
    }

    resize()
    window.addEventListener('resize', resize, { passive: true })

    const renderFrame = (time: number) => {
      ctx.clearRect(0, 0, width, height)
      const pointer = pointerStateRef.current
      const connectionDist = 148
      const pointerDist = 180

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]

        if (!shouldReduceMotion) {
          const waveX = Math.cos(time * p.freq + p.phase) * 0.15
          const waveY = Math.sin(time * p.freq + p.phase) * 0.15
          p.x += p.vx + waveX
          p.y += p.vy + waveY
          p.rotation += p.vRot

          if (pointer.active) {
            const dx = pointer.x - p.x
            const dy = pointer.y - p.y
            const dist = Math.hypot(dx, dy)
            if (dist > 14 && dist < pointerDist) {
              const force = ((pointerDist - dist) / pointerDist) * 0.016
              p.x += dx * force
              p.y += dy * force
            }
          }

          if (p.x < -28) p.x = width + 28
          if (p.x > width + 28) p.x = -28
          if (p.y < -28) p.y = height + 28
          if (p.y > height + 28) p.y = -28
        }

        // Dynamic tether lines between nearby nodes
        for (let j = i + 1; j < particles.length; j++) {
          const other = particles[j]
          const dx = other.x - p.x
          const dy = other.y - p.y
          const dist = Math.hypot(dx, dy)
          if (dist < connectionDist) {
            const strength = (1 - dist / connectionDist) * palette.lineBoost
            const rgb = p.tone === 'indigo' ? palette.indigo : palette.teal
            ctx.beginPath()
            ctx.moveTo(p.x, p.y)
            ctx.lineTo(other.x, other.y)
            ctx.strokeStyle = `rgba(${rgb}, ${strength.toFixed(3)})`
            ctx.lineWidth = 1
            ctx.stroke()
          }
        }

        // Luminous cursor proximity tether
        if (pointer.active) {
          const pdx = pointer.x - p.x
          const pdy = pointer.y - p.y
          const pdist = Math.hypot(pdx, pdy)
          if (pdist < pointerDist) {
            const strength = (1 - pdist / pointerDist) * (palette.lineBoost + 0.15)
            const rgb = p.tone === 'teal' ? palette.teal : palette.indigo
            ctx.beginPath()
            ctx.moveTo(p.x, p.y)
            ctx.lineTo(pointer.x, pointer.y)
            ctx.strokeStyle = `rgba(${rgb}, ${strength.toFixed(3)})`
            ctx.lineWidth = 1.15
            ctx.stroke()
          }
        }

        const rgb = p.tone === 'indigo' ? palette.indigo : palette.teal
        const alpha = p.alpha * palette.nodeAlpha

        if (p.kind === 'dot') {
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`
          ctx.fill()
        } else if (p.kind === 'ring') {
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.radius + 1.5, 0, Math.PI * 2)
          ctx.strokeStyle = `rgba(${rgb}, ${(alpha * 0.92).toFixed(3)})`
          ctx.lineWidth = 1.25
          ctx.stroke()
        } else {
          ctx.save()
          ctx.translate(p.x, p.y)
          ctx.rotate(p.rotation)
          const box = p.radius * 2.55
          drawRoundedSquare(ctx, box, 2)
          ctx.fillStyle = `rgba(${rgb}, ${(alpha * 0.36).toFixed(3)})`
          ctx.fill()
          ctx.strokeStyle = `rgba(${rgb}, ${(alpha * 0.94).toFixed(3)})`
          ctx.lineWidth = 1.15
          ctx.stroke()
          ctx.restore()
        }
      }

      if (!shouldReduceMotion) {
        animationFrameId = requestAnimationFrame(renderFrame)
      }
    }

    animationFrameId = requestAnimationFrame(renderFrame)

    return () => {
      cancelAnimationFrame(animationFrameId)
      window.removeEventListener('resize', resize)
      themeObserver.disconnect()
    }
  }, [resolvedTheme, shouldReduceMotion])

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
      {/* Layer 1: Theme-Anchored Atmospheric Aurora & Slow Conic Prism Sweep */}
      <motion.div
        animate={
          shouldReduceMotion
            ? undefined
            : {
                x: [0, 56, -28, 0],
                y: [0, -34, 28, 0],
                scale: [1, 1.1, 0.95, 1],
              }
        }
        transition={
          shouldReduceMotion
            ? undefined
            : { duration: 18, repeat: Infinity, ease: 'easeInOut' }
        }
        className="absolute -left-36 -top-40 h-[540px] w-[540px] rounded-full opacity-55 blur-3xl dark:opacity-38"
        style={{
          background:
            'radial-gradient(circle, color-mix(in srgb, var(--brand-blue) 68%, transparent) 0%, transparent 70%)',
        }}
      />

      <motion.div
        animate={
          shouldReduceMotion
            ? undefined
            : {
                x: [0, -48, 32, 0],
                y: [0, 38, -26, 0],
                scale: [1, 0.93, 1.09, 1],
              }
        }
        transition={
          shouldReduceMotion
            ? undefined
            : { duration: 22, repeat: Infinity, ease: 'easeInOut', delay: 1.1 }
        }
        className="absolute -bottom-44 -right-32 h-[560px] w-[560px] rounded-full opacity-52 blur-3xl dark:opacity-36"
        style={{
          background:
            'radial-gradient(circle, color-mix(in srgb, var(--brand-teal) 64%, transparent) 0%, transparent 70%)',
        }}
      />

      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <motion.div
          animate={shouldReduceMotion ? undefined : { rotate: 360 }}
          transition={
            shouldReduceMotion
              ? undefined
              : { duration: 38, repeat: Infinity, ease: 'linear' }
          }
          className="h-[880px] w-[880px] rounded-full opacity-[0.17] blur-[95px] dark:opacity-[0.2]"
          style={{
            background:
              'conic-gradient(from 0deg, var(--brand-blue), var(--brand-teal), transparent 36%, var(--primary), transparent 78%, var(--brand-blue))',
          }}
        />
      </div>

      {/* Layer 2: Etched Architectural Bento Coordinate Grid */}
      <svg
        className="absolute inset-0 h-full w-full text-brand-blue/16 dark:text-brand-blue/18"
        style={{
          maskImage:
            'radial-gradient(ellipse 90% 84% at 50% 48%, black 44%, transparent 98%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 90% 84% at 50% 48%, black 44%, transparent 98%)',
        }}
      >
        <defs>
          <pattern
            id={patternId}
            width={GRID_SIZE}
            height={GRID_SIZE}
            patternUnits="userSpaceOnUse"
          >
            <path
              d={`M ${GRID_SIZE} 0 L 0 0 0 ${GRID_SIZE}`}
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
            />
            <circle cx="0" cy="0" r="1.4" fill="currentColor" opacity="0.7" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>

      {/* Layer 3: Pulsing Active Bento Grid Cells */}
      <div className="absolute inset-0">
        {PULSE_CELLS.map((cell, idx) => (
          <motion.div
            key={idx}
            style={{
              left: cell.col * GRID_SIZE + 1,
              top: cell.row * GRID_SIZE + 1,
              width: GRID_SIZE - 1,
              height: GRID_SIZE - 1,
              backgroundColor:
                cell.tone === 'indigo'
                  ? 'color-mix(in srgb, var(--brand-blue) 15%, transparent)'
                  : 'color-mix(in srgb, var(--brand-teal) 15%, transparent)',
            }}
            animate={
              shouldReduceMotion
                ? undefined
                : {
                    opacity: [0, 0.88, 0],
                    scale: [0.97, 1, 0.97],
                  }
            }
            transition={
              shouldReduceMotion
                ? undefined
                : {
                    duration: cell.duration,
                    repeat: Infinity,
                    ease: 'easeInOut',
                    delay: cell.delay,
                  }
            }
            className="absolute rounded-[4px]"
          />
        ))}
      </div>

      {/* Layer 4: Travelling Laser Packets Along Exact Grid Tracks */}
      <div className="absolute inset-0">
        {GRID_BEAMS.map((beam, idx) => {
          const isX = beam.axis === 'x'
          const accent =
            beam.tone === 'indigo'
              ? 'var(--brand-blue)'
              : 'var(--brand-teal)'

          if (isX) {
            return (
              <div
                key={idx}
                style={{ top: beam.track * GRID_SIZE }}
                className="absolute inset-x-0 h-[1.5px] overflow-hidden"
              >
                <motion.div
                  animate={
                    shouldReduceMotion
                      ? undefined
                      : {
                          x: beam.reverse ? ['110vw', '-22vw'] : ['-22vw', '110vw'],
                        }
                  }
                  transition={
                    shouldReduceMotion
                      ? undefined
                      : {
                          duration: beam.duration,
                          repeat: Infinity,
                          ease: 'linear',
                          delay: beam.delay,
                        }
                  }
                  className="h-full w-[16vw] min-w-[140px] max-w-[220px] rounded-full opacity-80 dark:opacity-95"
                  style={{
                    background: beam.reverse
                      ? `linear-gradient(90deg, color-mix(in srgb, ${accent} 65%, white) 0%, ${accent} 24%, transparent 100%)`
                      : `linear-gradient(90deg, transparent 0%, ${accent} 76%, color-mix(in srgb, ${accent} 65%, white) 100%)`,
                  }}
                />
              </div>
            )
          }

          return (
            <div
              key={idx}
              style={{ left: beam.track * GRID_SIZE }}
              className="absolute inset-y-0 w-[1.5px] overflow-hidden"
            >
              <motion.div
                animate={
                  shouldReduceMotion
                    ? undefined
                    : {
                        y: beam.reverse ? ['110vh', '-24vh'] : ['-24vh', '110vh'],
                      }
                }
                transition={
                  shouldReduceMotion
                    ? undefined
                    : {
                        duration: beam.duration,
                        repeat: Infinity,
                        ease: 'linear',
                        delay: beam.delay,
                      }
                }
                className="h-[18vh] min-h-[130px] max-h-[210px] w-full rounded-full opacity-80 dark:opacity-95"
                style={{
                  background: beam.reverse
                    ? `linear-gradient(180deg, color-mix(in srgb, ${accent} 65%, white) 0%, ${accent} 24%, transparent 100%)`
                    : `linear-gradient(180deg, transparent 0%, ${accent} 76%, color-mix(in srgb, ${accent} 65%, white) 100%)`,
                }}
              />
            </div>
          )
        })}
      </div>

      {/* Layer 5: Slow Counter-Rotating Geometric Orbital Rings */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <motion.svg
          viewBox="0 0 800 800"
          animate={shouldReduceMotion ? undefined : { rotate: 360 }}
          transition={
            shouldReduceMotion
              ? undefined
              : { duration: 72, repeat: Infinity, ease: 'linear' }
          }
          className="h-[780px] w-[780px] opacity-[0.19] dark:opacity-[0.22]"
        >
          <circle
            cx="400"
            cy="400"
            r="350"
            fill="none"
            stroke="var(--brand-blue)"
            strokeWidth="1"
            strokeDasharray="6 14"
          />
          <circle cx="400" cy="50" r="4.5" fill="var(--brand-teal)" />
          <circle cx="400" cy="750" r="3.5" fill="var(--brand-blue)" />
        </motion.svg>
      </div>

      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <motion.svg
          viewBox="0 0 800 800"
          animate={shouldReduceMotion ? undefined : { rotate: -360 }}
          transition={
            shouldReduceMotion
              ? undefined
              : { duration: 96, repeat: Infinity, ease: 'linear' }
          }
          className="h-[980px] w-[980px] opacity-[0.14] dark:opacity-[0.16]"
        >
          <circle
            cx="400"
            cy="400"
            r="390"
            fill="none"
            stroke="var(--brand-teal)"
            strokeWidth="1"
            strokeDasharray="2 16"
          />
          <circle cx="790" cy="400" r="3.5" fill="var(--brand-blue)" />
        </motion.svg>
      </div>

      {/* Layer 6: Interactive Cursor Spotlight */}
      {!shouldReduceMotion && (
        <motion.div
          className="absolute inset-0 transition-opacity duration-500"
          style={{ background: spotlightBg }}
        />
      )}

      {/* Layer 7: Real-Time 60fps Bento-Node Constellation Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  )
}
