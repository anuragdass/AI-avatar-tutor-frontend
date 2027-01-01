import type { SourceRead } from "./generated"

/** What the backend streams while the tutor answers. The API schema does not describe these. */
export type Source = SourceRead & { excerpt?: string }

export type ChatEvent =
  | { type: "started"; message_id: string }
  | { type: "sources"; sources: Source[] }
  | { type: "language"; language: string }
  | { type: "token"; text: string }
  | { type: "done" }
  | { type: "error"; code: string; message: string }

/** Read server-sent events. `EventSource` cannot be used, because it only sends GET requests. */
export async function* readEvents(
  body: ReadableStream<Uint8Array<ArrayBuffer>>
): AsyncGenerator<ChatEvent> {
  const reader = body.pipeThrough(new TextDecoderStream()).getReader()
  let unread = ""
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) return
      unread += value
      const lines = unread.split("\n")
      unread = lines.pop() ?? ""
      for (const line of lines) {
        // Each of our events has its data on a single line.
        if (line.startsWith("data:"))
          yield JSON.parse(line.slice(5)) as ChatEvent
      }
    }
  } finally {
    await reader.cancel()
  }
}
