import { act, screen, waitFor, within } from "@testing-library/react"
import { http, HttpResponse } from "msw"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { session, space, startBackend } from "@/test/backend"
import { openApp } from "@/test/render"
import { controlledReply, failure, message, server, url } from "@/test/server"
import { fakePlayer } from "@/test/player"
import {
  MicrophoneError,
  openMicrophone,
  type MicrophoneEvents,
} from "./microphone"
import { openPlayer } from "./player"

vi.mock(import("./microphone"), async (original) => ({
  ...(await original()),
  openMicrophone: vi.fn(),
}))

vi.mock(import("./player"), async (original) => ({
  ...(await original()),
  openPlayer: vi.fn(),
}))

const PATH = "/spaces/space1/sessions/s1"
const past = [
  message({ position: 1, content: "Hi" }),
  message({ position: 2, role: "assistant", content: "Hello!" }),
]
const scene = { spaces: [space()], sessions: [session()], messages: past }

let speech: ReturnType<typeof fakePlayer>
let spoken: { text: string; language: string | null }[]
let microphone: MicrophoneEvents
const setMuted = vi.fn()
const setCautious = vi.fn()
const close = vi.fn()
/** What the backend understands, one for each recording. */
let transcripts: (string | Promise<string>)[]
let heard: { id: string; heard_chars: number }[]

beforeEach(() => {
  speech = fakePlayer()
  vi.mocked(openPlayer).mockReturnValue(speech.player)
  spoken = []
  setCautious.mockClear()
  transcripts = []
  heard = []
  setMuted.mockClear()
  close.mockClear()
  vi.mocked(openMicrophone).mockReset()
  vi.mocked(openMicrophone).mockImplementation((events) => {
    microphone = events
    return Promise.resolve({ setMuted, setCautious, close })
  })
})

function answerRequests() {
  server.use(
    http.post(url("/tutor/transcriptions"), async ({ request }) => {
      const file = (await request.formData()).get("file") as File
      expect(file.type).toBe("audio/wav")
      return HttpResponse.json({ text: await transcripts.shift() })
    }),
    http.post(url("/tutor/speech"), async ({ request }) => {
      const body = (await request.json()) as (typeof spoken)[number]
      spoken.push(body)
      return new HttpResponse(body.text) // the fake player shows it
    }),
    http.patch(
      url("/sessions/s1/messages/:id"),
      async ({ params, request }) => {
        const body = (await request.json()) as { heard_chars: number }
        heard.push({ id: String(params.id), ...body })
        return new HttpResponse(null, { status: 204 })
      }
    )
  )
}

async function talk(initial: Partial<Parameters<typeof startBackend>[0]> = {}) {
  const data = startBackend({ ...scene, messages: [...past], ...initial })
  answerRequests()
  const reply = controlledReply("s1")
  server.use(reply.handler)
  const app = openApp(PATH)
  await app.user.click(await screen.findByRole("button", { name: "Talk" }))
  return { ...app, data, reply }
}

const status = (text: string) => screen.findByText(text)
const startSpeaking = () => act(() => microphone.onSpeechStart())
const stopSpeaking = () =>
  act(() =>
    microphone.onSpeechEnd(
      new File(["wav"], "speech.wav", { type: "audio/wav" })
    )
  )
function say(text: string) {
  transcripts.push(text)
  startSpeaking()
  stopSpeaking()
}
const requests = (reply: ReturnType<typeof controlledReply>, count: number) =>
  waitFor(() => expect(reply.requests).toHaveLength(count))

/** Ask something and hear the tutor say the first sentence of the reply. */
async function askAndListen(reply: ReturnType<typeof controlledReply>) {
  await status("Listening")
  say("How hot is lava?")
  await requests(reply, 1)
  reply.send({ type: "started", message_id: "r1" })
  reply.send({ type: "token", text: "It is very hot. It glows" })
  await waitFor(() => expect(speech.texts()).toEqual(["It is very hot."]))
}

it("sends what the user says and reads the answer aloud", async () => {
  const { reply, user } = await talk()
  await status("Listening")
  expect(screen.queryByLabelText("Your message")).not.toBeInTheDocument()
  transcripts.push("How hot is lava?")
  startSpeaking()
  await status("Hearing you")
  stopSpeaking()
  await status("Thinking")
  await requests(reply, 1)
  expect(reply.requests[0]).toMatchObject({ content: "How hot is lava?" })
  expect(screen.getByText("“How hot is lava?”")).toBeVisible()
  await user.click(screen.getByRole("button", { name: "Transcript" }))
  expect(
    within(screen.getByRole("log")).getByText("How hot is lava?")
  ).toBeVisible()

  reply.send({ type: "started", message_id: "r1" })
  reply.send({ type: "language", language: "Hindi" })
  reply.send({ type: "token", text: "Bahut garam. Haan" })
  await status("Speaking")
  expect(spoken[0].language).toBe("Hindi")
  reply.finish()
  await waitFor(() => act(() => speech.finish()))
  await waitFor(() => expect(speech.texts()).toEqual(["Bahut garam.", "Haan"]))
  act(() => speech.finish())
  await status("Listening")
  expect(heard).toEqual([])
})

it("reads the opening of a new session", async () => {
  const { reply } = await talk({ messages: [] })
  await requests(reply, 1)
  reply.send({ type: "token", text: "Welcome! Your files" })
  await waitFor(() => expect(speech.texts()).toEqual(["Welcome!"]))
})

describe("interrupting", () => {
  it("stops the tutor, who remembers only what was heard", async () => {
    const { reply } = await talk()
    await askAndListen(reply)
    act(() => speech.reach("very"))
    const next = controlledReply("s1")
    server.use(next.handler)
    transcripts.push("Wait, what is lava?")
    startSpeaking()
    expect(speech.isPlaying()).toBe(false) // at once, before the words are known
    stopSpeaking()
    expect(screen.getByText("Thinking")).toBeVisible()
    await requests(next, 1)
    expect(next.requests[0]).toMatchObject({ content: "Wait, what is lava?" })
    expect(heard).toEqual([{ id: "r1", heard_chars: "It is ".length }])
  })

  it("also cuts a reply that is complete but not yet read to the end", async () => {
    const { reply, data, user } = await talk()
    await askAndListen(reply)
    await user.click(screen.getByRole("button", { name: "Transcript" }))
    data.messages.push(
      message({ position: 3, content: "How hot is lava?" }),
      message({
        id: "r1",
        position: 4,
        role: "assistant",
        content: "It is very hot. It glows",
      })
    )
    reply.finish()
    await waitFor(() =>
      expect(screen.getAllByText("How hot is lava?")).toHaveLength(1)
    )
    const next = controlledReply("s1")
    server.use(next.handler)
    say("Why?")
    await requests(next, 1)
    expect(heard).toEqual([{ id: "r1", heard_chars: 0 }])
  })

  it("works with the button", async () => {
    const { reply, user } = await talk()
    await askAndListen(reply)
    await user.click(screen.getByRole("button", { name: "Interrupt" }))
    await status("Listening")
    expect(speech.isPlaying()).toBe(false)
    expect(heard).toEqual([{ id: "r1", heard_chars: 0 }])
    expect(reply.requests).toHaveLength(1)
  })

  it("goes on when it was only a noise", async () => {
    const { reply } = await talk()
    await askAndListen(reply)
    act(() => speech.reach("hot"))
    say("")
    await waitFor(() =>
      expect(speech.texts()).toEqual(["It is very hot.", "It is very hot."])
    )
    expect(reply.requests).toHaveLength(1)
    expect(heard).toEqual([])
  })

  it("hears the end of its own voice, and does not answer it", async () => {
    const { reply } = await talk()
    await askAndListen(reply)
    reply.finish()
    await waitFor(() => act(() => speech.finish()))
    await waitFor(() => expect(speech.texts().at(-1)).toBe("It glows"))
    act(() => speech.finish())
    say("It glows")
    await status("Listening")
    expect(reply.requests).toHaveLength(1)
    act(() => speech.wait(2)) // later, the same words are the user's
    const next = controlledReply("s1")
    server.use(next.handler)
    say("It glows")
    await requests(next, 1)
  })

  it("does not take the tutor's own voice for the user's", async () => {
    const { reply, user } = await talk()
    await askAndListen(reply)
    act(() => speech.reach("hot"))
    say("is very")
    await waitFor(() => expect(speech.texts()).toHaveLength(2))
    say("It is very")
    await waitFor(() => expect(speech.texts()).toHaveLength(3))
    expect(await screen.findByText(/picks up my voice/)).toBeVisible()

    expect(reply.requests).toHaveLength(1)
    expect(heard).toEqual([])

    // From now on they take turns.
    expect(setMuted).toHaveBeenLastCalledWith(true)
    expect(screen.getByRole("button", { name: "Mute" })).toBeVisible()
    await user.click(screen.getByRole("button", { name: "Interrupt" }))
    await status("Listening")
    expect(setMuted).toHaveBeenLastCalledWith(false)
    const next = controlledReply("s1")
    server.use(next.handler)
    say("And now?")
    await requests(next, 1)
  })
})

it("sends one message when the user pauses between two sentences", async () => {
  const { reply } = await talk()
  await status("Listening")
  let understand: (text: string) => void = () => {}
  transcripts.push(
    new Promise((resolve) => {
      understand = resolve
    }),
    "What about magma?"
  )
  startSpeaking()
  stopSpeaking()
  startSpeaking()
  understand("Lava is hot.")
  await waitFor(() => expect(transcripts).toHaveLength(1))
  stopSpeaking()
  await requests(reply, 1)
  expect(reply.requests[0]).toMatchObject({
    content: "Lava is hot. What about magma?",
  })
})

describe("problems", () => {
  it("shows why something was not understood, and keeps listening", async () => {
    const { reply } = await talk()
    await status("Listening")
    server.use(
      http.post(
        url("/tutor/transcriptions"),
        () => failure(422, "content_extraction_failed", "Not supported: ja"),
        { once: true }
      )
    )
    say("こんにちは")
    expect(await screen.findByText("Not supported: ja")).toBeVisible()
    transcripts = ["Hello"]
    startSpeaking()
    stopSpeaking()
    await requests(reply, 1)
    expect(screen.queryByText("Not supported: ja")).not.toBeInTheDocument()
  })

  it("says it aloud when the tutor cannot answer", async () => {
    const { reply } = await talk()
    await askAndListen(reply)
    reply.send({
      type: "error",
      code: "reply_withdrawn",
      message: "I can't help with that.",
    })
    await waitFor(() =>
      expect(speech.texts().at(-1)).toBe("I can't help with that.")
    )
  })

  it("explains a refused microphone and tries again", async () => {
    vi.mocked(openMicrophone).mockRejectedValueOnce(
      new MicrophoneError("Allow the microphone.")
    )
    const { user } = await talk()
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Allow the microphone."
    )
    await user.click(screen.getByRole("button", { name: "Try again" }))
    await status("Listening")
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })

  it("stops when the microphone is unplugged", async () => {
    await talk()
    await status("Listening")
    act(() => microphone.onLost())
    expect(await screen.findByRole("alert")).toHaveTextContent(/disconnected/)
    expect(close).toHaveBeenCalledOnce()
  })
})

it("mutes the microphone", async () => {
  const { user } = await talk()
  await status("Listening")
  await user.click(screen.getByRole("button", { name: "Mute" }))
  expect(setMuted).toHaveBeenLastCalledWith(true)
  await status("Your microphone is off")
  await user.click(screen.getByRole("button", { name: "Unmute" }))
  expect(setMuted).toHaveBeenLastCalledWith(false)
  await status("Listening")
})

describe("ending", () => {
  it("turns everything off, and the reply goes on as text", async () => {
    const { reply, user } = await talk()
    await askAndListen(reply)
    await user.click(screen.getByRole("button", { name: "End" }))
    expect(close).toHaveBeenCalledOnce()
    expect(speech.isPlaying()).toBe(false)
    reply.send({ type: "token", text: " red." })
    expect(
      await screen.findByText("It is very hot. It glows red.")
    ).toBeVisible()
    expect(speech.texts()).toHaveLength(1)
    expect(heard).toEqual([])
    expect(screen.getByLabelText("Your message")).toBeVisible()
  })

  it("happens when the user opens another page", async () => {
    const { user } = await talk()
    await status("Listening")
    await user.click(screen.getAllByRole("link", { name: "Biology" })[0])
    await waitFor(() => expect(close).toHaveBeenCalledOnce())
  })

  it("forgets words that arrive too late", async () => {
    const { reply, user } = await talk()
    await status("Listening")
    let understand: (text: string) => void = () => {}
    transcripts.push(
      new Promise((resolve) => {
        understand = resolve
      })
    )
    startSpeaking()
    stopSpeaking()
    await user.click(screen.getByRole("button", { name: "End" }))
    understand("Too late")
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(reply.requests).toHaveLength(0)
  })

  it("closes a microphone that opens too late", async () => {
    let open = () => {}
    vi.mocked(openMicrophone).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          open = () => resolve({ setMuted, setCautious, close })
        })
    )
    const { user } = await talk()
    await user.click(await screen.findByRole("button", { name: "End" }))
    open()
    await waitFor(() => expect(close).toHaveBeenCalledOnce())
  })
})
