const STEPS = [
  { unit: "minute", ms: 60_000, upTo: 60 },
  { unit: "hour", ms: 3_600_000, upTo: 24 },
  { unit: "day", ms: 86_400_000, upTo: 7 },
] as const

const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" })
const absolute = new Intl.DateTimeFormat("en", { dateStyle: "medium" })

/** Such as "5 minutes ago", "yesterday" or "Dec 3, 2026". */
export function formatWhen(iso: string, now = Date.now()): string {
  const date = new Date(iso)
  const age = now - date.getTime()
  if (age < 60_000) return "just now"
  const step = STEPS.find(({ ms, upTo }) => age < ms * upTo)
  if (!step) return absolute.format(date)
  return relative.format(-Math.floor(age / step.ms), step.unit)
}
