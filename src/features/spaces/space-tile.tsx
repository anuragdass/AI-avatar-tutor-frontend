import type { CSSProperties } from "react"
import { cn } from "@/lib/utils"

export function SpaceTile({
  name,
  hue = 175,
  className,
}: {
  name: string
  /** From `getHues`. */
  hue?: number
  className?: string
}) {
  const [initial = ""] = name
  return (
    <span
      aria-hidden
      style={{ "--hue": hue } as CSSProperties}
      className={cn(
        "grid size-7 shrink-0 place-items-center rounded-lg bg-[oklch(0.9_0.055_var(--hue))] font-heading text-sm font-semibold text-[oklch(0.36_0.09_var(--hue))] uppercase dark:bg-[oklch(0.35_0.06_var(--hue))] dark:text-[oklch(0.9_0.07_var(--hue))]",
        className
      )}
    >
      {initial}
    </span>
  )
}
