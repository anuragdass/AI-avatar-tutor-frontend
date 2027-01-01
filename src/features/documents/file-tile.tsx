import { AudioLinesIcon, FileTextIcon, FilmIcon } from "lucide-react"
import type { DocumentRead } from "@/api"
import { cn } from "@/lib/utils"

const KINDS = {
  text: {
    Icon: FileTextIcon,
    color:
      "bg-[oklch(0.94_0.04_165)] text-[oklch(0.4_0.08_170)] dark:bg-[oklch(0.3_0.045_170)] dark:text-[oklch(0.85_0.1_165)]",
  },
  audio: {
    Icon: AudioLinesIcon,
    color:
      "bg-[oklch(0.94_0.05_80)] text-[oklch(0.45_0.1_65)] dark:bg-[oklch(0.32_0.045_70)] dark:text-[oklch(0.86_0.09_80)]",
  },
  video: {
    Icon: FilmIcon,
    color:
      "bg-[oklch(0.93_0.035_240)] text-[oklch(0.43_0.1_245)] dark:bg-[oklch(0.31_0.045_245)] dark:text-[oklch(0.84_0.08_240)]",
  },
}

export function FileTile({ kind }: { kind: DocumentRead["kind"] }) {
  const { Icon, color } = KINDS[kind]
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-lg [&_svg]:size-5",
        color
      )}
    >
      <Icon />
    </span>
  )
}
