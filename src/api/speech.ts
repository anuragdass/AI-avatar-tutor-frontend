import { getUrl } from "./base"

/** One sentence, read aloud. Throws the same kind of error as RTK Query. */
export async function loadSpeech(
  text: string,
  language: string | null,
  signal: AbortSignal
): Promise<ArrayBuffer> {
  const response = await fetch(getUrl("/tutor/speech"), {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, language }),
    signal,
  })
  if (!response.ok) {
    const data: unknown = await response.json().catch(() => null)
    throw Object.assign(new Error("No speech"), {
      status: response.status,
      data,
    })
  }
  return response.arrayBuffer()
}
