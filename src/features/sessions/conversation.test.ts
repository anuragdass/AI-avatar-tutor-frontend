import { http, HttpResponse } from "msw"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { MessageRead } from "@/api"
import { createStore, type AppStore } from "@/app/store"
import { modelChosen } from "@/features/preferences/slice"
import { controlledReply, failure, message, server, url } from "@/test/server"
import { sendMessage, stopReply } from "./conversation"
import { selectDraft, selectTurn } from "./slice"

const SESSION = "s1"
let store: AppStore
let history: MessageRead[]
let reads: number

beforeEach(() => {
  store = createStore()
  history = []
  reads = 0
  server.use(
    http.get(url(`/sessions/${SESSION}/messages`), () => {
      reads += 1
      return HttpResponse.json(history)
    })
  )
})

const turn = () => selectTurn(store.getState(), SESSION)

describe("sendMessage", () => {
  it("shows the reply while it arrives, then replaces it with the saved history", async () => {
    const reply = controlledReply(SESSION)
    server.use(reply.handler)
    const sending = store.dispatch(
      sendMessage({ sessionId: SESSION, content: "Why?" })
    )
    expect(turn()).toMatchObject({
      content: "Why?",
      reply: "",
      phase: "waiting",
    })

    await vi.waitFor(() => expect(reply.requests).toHaveLength(1))
    expect(reply.requests[0]).toEqual({
      id: expect.any(String),
      content: "Why?",
    })
    reply.send({ type: "started", message_id: "r1" })
    reply.send({
      type: "sources",
      sources: [{ document_id: "d", filename: "a.pdf", location: null }],
    })
    reply.send({ type: "token", text: "Because " })
    reply.send({ type: "token", text: "lava." })
    await vi.waitFor(() => expect(turn()?.reply).toBe("Because lava."))
    expect(turn()).toMatchObject({
      phase: "answering",
      sources: [{ filename: "a.pdf" }],
    })

    history = [
      message({ content: "Why?" }),
      message({ role: "assistant", content: "Because lava." }),
    ]
    reply.finish()
    await sending
    expect(turn()).toBeUndefined()
    expect(reads).toBe(1)
  })

  it("asks the tutor to open the session when there is no content", async () => {
    const reply = controlledReply(SESSION)
    server.use(reply.handler)
    const sending = store.dispatch(
      sendMessage({ sessionId: SESSION, content: null })
    )
    await vi.waitFor(() => expect(reply.requests).toHaveLength(1))
    expect(reply.requests[0]).not.toHaveProperty("content")
    reply.finish()
    await sending
  })

  it("uses the chosen model", async () => {
    const reply = controlledReply(SESSION)
    server.use(reply.handler)
    store.dispatch(modelChosen("ollama:gemma4:e4b"))
    const sending = store.dispatch(
      sendMessage({ sessionId: SESSION, content: "Hi" })
    )
    await vi.waitFor(() =>
      expect(reply.requests[0]?.model).toBe("ollama:gemma4:e4b")
    )
    reply.finish()
    await sending
  })

  it("does not send a second message while one is answered", async () => {
    const reply = controlledReply(SESSION)
    server.use(reply.handler)
    const first = store.dispatch(
      sendMessage({ sessionId: SESSION, content: "One" })
    )
    await store.dispatch(sendMessage({ sessionId: SESSION, content: "Two" }))
    await vi.waitFor(() => expect(reply.requests).toHaveLength(1))
    expect(turn()?.content).toBe("One")
    reply.finish()
    await first
  })

  it("keeps a refused message, and sends it again with the same ID", async () => {
    const ids: unknown[] = []
    server.use(
      http.post(url(`/sessions/${SESSION}/messages`), async ({ request }) => {
        ids.push(((await request.json()) as { id: string }).id)
        return failure(409, "session_busy", "Still answering.")
      })
    )
    await store.dispatch(sendMessage({ sessionId: SESSION, content: "Hi" }))
    expect(turn()).toMatchObject({
      phase: "failed",
      error: "Still answering.",
      content: "Hi",
    })

    const { id, content } = turn()!
    await store.dispatch(sendMessage({ sessionId: SESSION, content, id }))
    expect(ids).toEqual([id, id])
  })

  it.each(["end", "break"] as const)(
    "explains a lost connection (%s)",
    async (how) => {
      const reply = controlledReply(SESSION)
      server.use(reply.handler)
      const sending = store.dispatch(
        sendMessage({ sessionId: SESSION, content: "Hi" })
      )
      await vi.waitFor(() => expect(reply.requests).toHaveLength(1))
      reply.send({ type: "token", text: "Beca" })
      await vi.waitFor(() => expect(turn()?.reply).toBe("Beca"))
      reply[how]()
      await sending
      expect(turn()).toMatchObject({ phase: "failed", content: "Hi" })
      expect(turn()?.error).toMatch(/could not reach/i)
    }
  )

  it("explains a server that cannot be reached", async () => {
    server.use(
      http.post(url(`/sessions/${SESSION}/messages`), () =>
        HttpResponse.error()
      )
    )
    await store.dispatch(sendMessage({ sessionId: SESSION, content: "Hi" }))
    expect(turn()?.error).toMatch(/could not reach/i)
  })

  it("shows what the backend saved when the tutor fails midway", async () => {
    const reply = controlledReply(SESSION)
    server.use(reply.handler)
    const sending = store.dispatch(
      sendMessage({ sessionId: SESSION, content: "Hi" })
    )
    await vi.waitFor(() => expect(reply.requests).toHaveLength(1))
    history = [
      message({}),
      message({ role: "assistant", status: "failed", content: "" }),
    ]
    reply.send({
      type: "error",
      code: "chat_failed",
      message: "I had trouble answering.",
    })
    reply.finish()
    await sending
    expect(turn()).toBeUndefined()
  })
})

describe("stopReply", () => {
  it("tells the backend how much was shown, counting letters and not bytes", async () => {
    const heard: unknown[] = []
    const reply = controlledReply(SESSION)
    server.use(
      reply.handler,
      http.patch(
        url(`/sessions/${SESSION}/messages/r1`),
        async ({ request }) => {
          heard.push(await request.json())
          return new HttpResponse(null, { status: 204 })
        }
      )
    )
    void store.dispatch(sendMessage({ sessionId: SESSION, content: "Hi" }))
    await vi.waitFor(() => expect(reply.requests).toHaveLength(1))
    reply.send({ type: "started", message_id: "r1" })
    reply.send({ type: "token", text: "Hot 🌋" })
    await vi.waitFor(() => expect(turn()?.reply).toBe("Hot 🌋"))

    history = [
      message({ id: turn()!.id }),
      message({ role: "assistant", status: "interrupted" }),
    ]
    await store.dispatch(stopReply(SESSION))
    expect(heard).toEqual([{ heard_chars: 5 }])
    expect(turn()).toBeUndefined()
    expect(selectDraft(store.getState(), SESSION)).toBe("")
  })

  it("waits until the backend has saved the reply", async () => {
    const reply = controlledReply(SESSION)
    server.use(
      reply.handler,
      http.patch(
        url(`/sessions/${SESSION}/messages/r1`),
        () => new HttpResponse(null, { status: 204 })
      ),
      http.get(url(`/sessions/${SESSION}/messages`), () => {
        reads += 1
        const status = reads < 3 ? "streaming" : "interrupted"
        return HttpResponse.json([
          message({ id: turn()?.id }),
          message({ role: "assistant", status }),
        ])
      })
    )
    void store.dispatch(sendMessage({ sessionId: SESSION, content: "Hi" }))
    await vi.waitFor(() => expect(reply.requests).toHaveLength(1))
    reply.send({ type: "started", message_id: "r1" })
    await vi.waitFor(() => expect(turn()?.replyId).toBe("r1"))
    await store.dispatch(stopReply(SESSION))
    expect(reads).toBe(3)
  })

  it("gives the text back when it was stopped before the backend had it", async () => {
    server.use(
      http.post(
        url(`/sessions/${SESSION}/messages`),
        () => new Promise<never>(() => {})
      )
    )
    void store.dispatch(sendMessage({ sessionId: SESSION, content: "Hi" }))
    await store.dispatch(stopReply(SESSION))
    expect(turn()).toBeUndefined()
    expect(selectDraft(store.getState(), SESSION)).toBe("Hi")
  })

  it("does nothing when nobody is speaking", async () => {
    await store.dispatch(stopReply(SESSION))
    expect(reads).toBe(0)
  })
})
