import { describe, expect, it } from "vitest"
import { readEvents, type ChatEvent } from "./events"

function streamOf(...chunks: (string | Uint8Array)[]) {
  return new ReadableStream<Uint8Array<ArrayBuffer>>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(
          new Uint8Array(
            typeof chunk === "string" ? new TextEncoder().encode(chunk) : chunk
          )
        )
      }
      controller.close()
    },
  })
}

async function read(...chunks: (string | Uint8Array)[]) {
  const events: ChatEvent[] = []
  for await (const event of readEvents(streamOf(...chunks))) events.push(event)
  return events
}

const token = (text: string) =>
  `event: token\ndata: ${JSON.stringify({ type: "token", text })}\n\n`

describe("readEvents", () => {
  it("reads several events from one chunk", async () => {
    expect(await read(token("Hello ") + token("there"))).toEqual([
      { type: "token", text: "Hello " },
      { type: "token", text: "there" },
    ])
  })

  it("joins an event that arrives in pieces", async () => {
    const whole = token("Hello")
    expect(await read(...whole)).toEqual([{ type: "token", text: "Hello" }])
  })

  it("joins a letter whose bytes arrive in pieces", async () => {
    const bytes = new TextEncoder().encode(token("नमस्ते"))
    const pieces = Array.from(bytes, (byte) => new Uint8Array([byte]))
    expect(await read(...pieces)).toEqual([{ type: "token", text: "नमस्ते" }])
  })

  it("skips keep-alive comments and accepts Windows line ends", async () => {
    expect(
      await read(": ping\n\n", token("a").replaceAll("\n", "\r\n"))
    ).toEqual([{ type: "token", text: "a" }])
  })

  it("ignores an event that was cut off at the end", async () => {
    expect(await read(token("a"), 'data: {"type":"tok')).toEqual([
      { type: "token", text: "a" },
    ])
  })

  it("closes the stream when the reader stops early", async () => {
    let cancelled = false
    const stream = new ReadableStream<Uint8Array<ArrayBuffer>>({
      start: (controller) =>
        controller.enqueue(new TextEncoder().encode(token("a"))),
      cancel: () => {
        cancelled = true
      },
    })
    for await (const event of readEvents(stream)) {
      expect(event.type).toBe("token")
      break
    }
    expect(cancelled).toBe(true)
  })
})
