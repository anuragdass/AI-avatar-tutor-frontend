/** What the tutor can read. The same list as in the backend. */
export const EXTENSIONS = [
  ...[".pdf", ".docx", ".pptx", ".txt", ".md"],
  ...[".mp3", ".wav", ".m4a", ".ogg", ".flac"],
  ...[".mp4", ".mov", ".webm", ".mkv"],
]

/** Why a file cannot be uploaded, or null when it can. */
export function getFileProblem(file: File): string | null {
  const extension = /\.[^.]+$/.exec(file.name.toLowerCase())?.[0] ?? ""
  if (!EXTENSIONS.includes(extension))
    return "This kind of file is not supported."
  if (file.size === 0) return "The file is empty."
  return null
}

export function formatSize(bytes: number, locale?: string): string {
  const units = ["kilobyte", "megabyte", "gigabyte"] as const
  const kilobytes = Math.max(bytes / 1000, 1)
  const power = Math.min(
    Math.floor(Math.log10(kilobytes) / 3),
    units.length - 1
  )
  return new Intl.NumberFormat(locale, {
    style: "unit",
    unit: units[power],
    maximumFractionDigits: power === 0 ? 0 : 1,
  }).format(kilobytes / 1000 ** power)
}
