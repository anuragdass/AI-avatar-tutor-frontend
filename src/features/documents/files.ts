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

export function formatSize(bytes: number): string {
  const units = ["byte", "kilobyte", "megabyte", "gigabyte"] as const
  const power = Math.min(
    Math.floor(Math.log10(Math.max(bytes, 1)) / 3),
    units.length - 1
  )
  return new Intl.NumberFormat(undefined, {
    style: "unit",
    unit: units[power],
    unitDisplay: "short",
    maximumFractionDigits: power > 1 ? 1 : 0,
  }).format(bytes / 1000 ** power)
}
