import type { CSSProperties } from "react"
import type { SpaceRead } from "@/api"
import { cn } from "@/lib/utils"

const HUES = [10, 50, 95, 140, 175, 215, 255, 290, 330]

/** Always the same colour for the same space, so that it is found without reading. */
function getHue(id: string): number {
  let sum = 0
  for (const letter of id) sum = (sum * 31 + letter.charCodeAt(0)) % 9973
  return HUES[sum % HUES.length]
}

export function SpaceTile({
  space,
  className,
}: {
  space: Pick<SpaceRead, "id" | "name">
  className?: string
}) {
  const [initial = ""] = space.name
  return (
    <span
      aria-hidden
      style={{ "--hue": getHue(space.id) } as CSSProperties}
      className={cn(
        "grid size-7 shrink-0 place-items-center rounded-lg bg-[oklch(0.9_0.055_var(--hue))] font-heading text-sm font-semibold text-[oklch(0.36_0.09_var(--hue))] uppercase dark:bg-[oklch(0.35_0.06_var(--hue))] dark:text-[oklch(0.9_0.07_var(--hue))]",
        className
      )}
    >
      {initial}
    </span>
  )
}
