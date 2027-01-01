import { cn } from "@/lib/utils"

export function LogoMark({ className }: { className?: string }) {
  return (
    <img src="/logo.svg" alt="" className={cn("size-7 shrink-0", className)} />
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "flex items-center gap-2.5 font-heading text-lg font-semibold tracking-tight",
        className
      )}
    >
      <LogoMark />
      Tutor
    </span>
  )
}
