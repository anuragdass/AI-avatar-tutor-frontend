import { http, HttpResponse } from "msw"
import { setupServer } from "msw/node"
import type { ChatEvent } from "@/api/events"
import type { MessageRead } from "@/api"

/** Tests describe what the backend answers. A request nobody described fails the test. */
export const server = setupServer()

export const url = (path: string) => `*/api/v1${path}`

export function message(values: Partial<MessageRead>): MessageRead {
  return {
    id: crypto.randomUUID(),
    position: 1,
    role: "user",
    content: "Hi",
    status: "complete",
    heard_chars: null,
    sources: [],
    created_at: "2026-12-31T12:00:00Z",
    ...values,
  }
}

export function failure(status: number, code: string, text: string) {
  return HttpResponse.json({ error: { code, message: text } }, { status })
}

/** A reply that the test streams piece by piece. */
export function controlledReply(sessionId: string) {
  const requests: Record<string, unknown>[] = []
  const encoder = new TextEncoder()
  let controller: ReadableStreamDefaultController<Uint8Array>
  let isClosed = false
  const handler = http.post(
    url(`/sessions/${sessionId}/messages`),
    async ({ request }) => {
      requests.push((await request.json()) as Record<string, unknown>)
      const body = new ReadableStream<Uint8Array>({
        start: (created) => {
          controller = created
        },
        cancel: () => {
          isClosed = true
        },
      })
      request.signal.addEventListener("abort", () => {
        isClosed = true
      })
      return new HttpResponse(body, {
        headers: { "Content-Type": "text/event-stream" },
      })
    }
  )
  const send = (event: ChatEvent) =>
    controller.enqueue(
      encoder.encode(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`)
    )
  return {
    handler,
    requests,
    isClosed: () => isClosed,
    send,
    finish: () => {
      send({ type: "done" })
      controller.close()
    },
    end: () => controller.close(),
    break: () => controller.error(new Error("connection lost")),
  }
}
