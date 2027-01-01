import type { SourceRead } from "@/api"

/** From a time such as "12:30" or "1:02:03". Null for a page or slide. */
export function getSeconds(location: string): number | null {
  if (!/^\d+(:\d\d){1,2}$/.test(location)) return null
  return location
    .split(":")
    .reduce((total, part) => total * 60 + Number(part), 0)
}

/** How to open the original file, at the right page when the browser can. */
export function getLink({
  filename,
  location,
}: Pick<SourceRead, "filename" | "location">) {
  // Browsers cannot show these, so the backend sends them as a download.
  const isDownload = /\.(docx|pptx)$/i.test(filename)
  const page = /^page (\d+)$/.exec(location ?? "")?.[1]
  if (page)
    return { label: `Open page ${page}`, hash: `#page=${page}`, isDownload }
  return {
    label: isDownload ? "Download the file" : "Open the file",
    hash: "",
    isDownload,
  }
}

/** PDFs break lines where the paper ended. Empty lines are real paragraphs. */
export function tidyPassage(text: string, location: string | null): string {
  if (!location?.startsWith("page")) return text
  return text.replace(/(?<!\n)[ \t]*\n[ \t]*(?!\n)/g, " ")
}
