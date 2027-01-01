import { useEffect, useRef } from "react"
import { cn } from "@/lib/utils"
import type { VoicePhase } from "./voice-session"

type Levels = { user: number; tutor: number }

/** Hue, lightness and chroma of the three lights inside the orb. Blue hears, green speaks. */
const LIGHTS: Record<VoicePhase, [number, number, number][]> = {
  starting: [
    [180, 0.5, 0.04],
    [190, 0.4, 0.03],
    [170, 0.6, 0.03],
  ],
  listening: [
    [168, 0.78, 0.13],
    [190, 0.6, 0.1],
    [150, 0.88, 0.1],
  ],
  hearing: [
    [225, 0.8, 0.12],
    [250, 0.66, 0.15],
    [195, 0.9, 0.09],
  ],
  thinking: [
    [185, 0.66, 0.1],
    [215, 0.5, 0.09],
    [165, 0.76, 0.1],
  ],
  speaking: [
    [155, 0.88, 0.16],
    [180, 0.72, 0.13],
    [125, 0.95, 0.12],
  ],
}
const QUIET: Levels = { user: 0, tutor: 0 }

/** A ball of light that moves with whoever is speaking. */
export function Orb({
  phase,
  getLevels = () => QUIET,
  className,
}: {
  phase: VoicePhase
  getLevels?: () => Levels
  className?: string
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  // Kept between phases, so that colors and size change smoothly.
  const shown = useRef({ level: 0, lights: LIGHTS.starting, time: 0 })

  useEffect(() => {
    const element = canvas.current!
    const context = element.getContext("2d")
    if (!context) return
    const isStill = matchMedia("(prefers-reduced-motion: reduce)").matches
    let frame = 0
    let last = performance.now()

    const draw = (now: number) => {
      const seconds = Math.min(0.05, (now - last) / 1000)
      last = now
      const size = Math.round(element.clientWidth * devicePixelRatio)
      if (element.width !== size) element.width = element.height = size

      const state = shown.current
      const levels = getLevels()
      const target = phase === "speaking" ? levels.tutor : levels.user
      const ease = target > state.level ? 14 : 5 // quick to rise, slow to fall
      state.level += (target - state.level) * Math.min(1, seconds * ease)
      state.time +=
        seconds * (phase === "thinking" ? 2.4 : 0.8 + state.level * 2)
      state.lights = state.lights.map((light, index) =>
        light.map((value, part) => {
          const goal = LIGHTS[phase][index][part]
          return value + (goal - value) * Math.min(1, seconds * 4)
        })
      ) as [number, number, number][]
      paint(context, size, isStill ? 0 : state.time, state.level, state.lights)
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [phase, getLevels])

  return (
    <canvas
      ref={canvas}
      aria-hidden
      className={cn("aspect-square", className)}
    />
  )
}

function paint(
  context: CanvasRenderingContext2D,
  size: number,
  time: number,
  level: number,
  lights: [number, number, number][]
) {
  const middle = size / 2
  const breath = Math.sin(time * 1.3) * 0.012
  const radius = size * (0.27 + breath + level * 0.09)
  const color = ([hue, light, chroma]: number[], alpha: number) =>
    `oklch(${light} ${chroma} ${hue} / ${alpha})`
  context.clearRect(0, 0, size, size)

  const glow = context.createRadialGradient(
    middle,
    middle,
    radius * 0.7,
    middle,
    middle,
    middle
  )
  glow.addColorStop(0, color(lights[0], 0.34 + level * 0.3))
  glow.addColorStop(0.45, color(lights[1], 0.1 + level * 0.12))
  glow.addColorStop(1, color(lights[1], 0))
  context.fillStyle = glow
  context.fillRect(0, 0, size, size)

  // The edge: a circle that ripples more the louder it gets.
  context.save()
  context.beginPath()
  const ripple = radius * (0.007 + level * 0.07)
  for (let step = 0; step <= 120; step += 1) {
    const angle = (step / 120) * Math.PI * 2
    const wave =
      Math.sin(angle * 3 + time * 1.7) +
      Math.sin(angle * 5 - time * 2.3) * 0.6 +
      Math.sin(angle * 2 + time) * 0.8
    const distance = radius + wave * ripple
    context.lineTo(
      middle + Math.cos(angle) * distance,
      middle + Math.sin(angle) * distance
    )
  }
  context.closePath()
  context.clip()

  context.fillStyle = `oklch(0.3 0.06 185)`
  context.fillRect(0, 0, size, size)
  lights.forEach((light, index) => {
    const angle = time * (0.5 + index * 0.17) + index * 2.1
    const x = middle + Math.cos(angle) * radius * 0.5
    const y = middle + Math.sin(angle * 1.2) * radius * 0.5
    const reach = radius * (1.15 + level * 0.3)
    const blob = context.createRadialGradient(x, y, 0, x, y, reach)
    blob.addColorStop(0, color(light, 0.95))
    blob.addColorStop(0.5, color(light, 0.4))
    blob.addColorStop(1, color(light, 0))
    context.fillStyle = blob
    context.fillRect(0, 0, size, size)
  })
  // Light from above, and a darker lower edge, make it round.
  const shine = context.createRadialGradient(
    middle - radius * 0.35,
    middle - radius * 0.5,
    0,
    middle,
    middle,
    radius * 1.25
  )
  shine.addColorStop(0, "rgb(255 255 255 / 0.5)")
  shine.addColorStop(0.35, "rgb(255 255 255 / 0.05)")
  shine.addColorStop(0.8, "rgb(0 20 20 / 0.06)")
  shine.addColorStop(1, "rgb(0 20 20 / 0.5)")
  context.fillStyle = shine
  context.fillRect(0, 0, size, size)
  context.restore()
}
