import { describe, expect, it, vi } from "vitest"
import { fakePlayer } from "@/test/player"
import { Speaker } from "./speaker"

const bytes = (text: string) =>
  new TextEncoder().encode(text).buffer as ArrayBuffer
const settle = () => new Promise((resolve) => setTimeout(resolve))

function setUp(
  load = vi.fn((text: string) => Promise.resolve(bytes(text))) as (
    text: string,
    language: string | null,
    signal: AbortSignal
  ) => Promise<ArrayBuffer>
) {
  const voice = fakePlayer()
  const onProblem = vi.fn()
  const speaker = new Speaker({
    player: voice.player,
    load,
    onChange: () => {},
    onProblem,
  })
  speaker.begin()
  return { voice, speaker, onProblem, load }
}

describe("reading", () => {
  it("starts with the first full sentence and goes on in order", async () => {
    const { voice, speaker } = setUp()
    speaker.append("Lava is ho")
    await settle()
    expect(voice.texts()).toEqual([])
    speaker.append("t. It glows")
    await settle()
    expect(voice.texts()).toEqual(["Lava is hot."])
    voice.finish()
    await settle()
    expect(speaker.isAudible).toBe(false)
    expect(speaker.isReading).toBe(true) // waits for the rest
    speaker.append(" red")
    speaker.complete()
    await settle()
    expect(voice.texts()).toEqual(["Lava is hot.", "It glows red"])
    voice.finish()
    expect(speaker.isReading).toBe(false)
    expect(speaker.isBusy).toBe(false)
  })

  it("loads two sentences ahead, in the language of the reply", async () => {
    const { voice, speaker, load } = setUp()
    speaker.setLanguage("Hindi")
    speaker.append("One. Two. Three. Four. Five")
    await settle()
    const loaded = () => vi.mocked(load).mock.calls.map(([text]) => text)
    expect(loaded()).toEqual(["One.", "Two.", "Three."])
    expect(vi.mocked(load).mock.calls[0][1]).toBe("Hindi")
    voice.finish()
    await settle()
    expect(loaded()).toHaveLength(4)
  })

  it("leaves out marks and skips what has no words", async () => {
    const { voice, speaker } = setUp()
    speaker.append("**Lava** is `hot`. 🌋! Yes.")
    speaker.complete()
    await settle()
    voice.finish()
    await settle()
    expect(voice.texts()).toEqual(["Lava is hot.", "Yes."])
  })

  it("says nothing for an empty reply", async () => {
    const { voice, speaker } = setUp()
    speaker.complete()
    await settle()
    expect(voice.texts()).toEqual([])
    expect(speaker.isBusy).toBe(false)
  })

  it("skips what cannot be loaded, and reports it once for each reply", async () => {
    const { voice, speaker, onProblem } = setUp((text) =>
      text === "Three."
        ? Promise.resolve(bytes(text))
        : Promise.reject(new Error(text))
    )
    speaker.append("One. Two. Three.")
    speaker.complete()
    await settle()
    expect(voice.texts()).toEqual(["Three."])
    expect(onProblem).toHaveBeenCalledOnce()
  })
})

describe("interrupting", () => {
  it("knows how much was heard, and counts an emoji once", async () => {
    const { voice, speaker } = setUp()
    speaker.append("🌋 Lava is hot. More.")
    await settle()
    expect(speaker.heardChars).toBe(0)
    voice.reach("hot")
    expect(speaker.caption).toEqual({
      text: "🌋 Lava is hot. ",
      spokenChars: "🌋 Lava is ".length,
    })
    speaker.stop()
    expect(speaker.heardChars).toBe([..."🌋 Lava is "].length)
    expect(voice.isPlaying()).toBe(false)
    expect(speaker.isBusy).toBe(false)
  })

  it("is quiet while held, and then goes on a little earlier", async () => {
    const { voice, speaker, load } = setUp()
    speaker.append("Lava is very hot. It")
    await settle()
    voice.reach("very")
    const reached = voice.player.position()
    speaker.hold()
    speaker.append(" glows.")
    speaker.complete()
    await settle()
    expect(voice.isPlaying()).toBe(false)
    expect(speaker.isBusy).toBe(true)
    expect(speaker.isReading).toBe(true)
    expect(speaker.heardChars).toBe("Lava is ".length)
    speaker.release()
    await settle()
    expect(voice.started[1]).toEqual({
      text: "Lava is very hot.",
      from: reached - 0.4,
    })
    voice.finish()
    await settle()
    expect(voice.texts().at(-1)).toBe("It glows.")
    expect(load).toHaveBeenCalledTimes(2) // the first one was kept
  })

  it("can be held while the first sentence is still loading", async () => {
    const { voice, speaker } = setUp()
    speaker.append("One. Two")
    speaker.hold()
    await settle()
    expect(voice.texts()).toEqual([])
    speaker.release()
    await settle()
    expect(voice.texts()).toEqual(["One."])
  })

  it("ignores what still arrives after it was stopped", async () => {
    const { voice, speaker } = setUp()
    speaker.append("One. Two")
    await settle()
    speaker.stop()
    speaker.append(" three. Four.")
    speaker.complete()
    await settle()
    expect(voice.texts()).toEqual(["One."])
  })

  it("cancels loading, without a problem, when another reply begins", async () => {
    const signals: AbortSignal[] = []
    const { voice, speaker, onProblem } = setUp((text, _, signal) => {
      signals.push(signal)
      if (text === "New.") return Promise.resolve(bytes(text))
      return new Promise((_, reject) =>
        signal.addEventListener("abort", () => reject(new Error("aborted")))
      )
    })
    speaker.append("Old. One")
    speaker.begin()
    speaker.append("New. One")
    await settle()
    expect(signals[0].aborted).toBe(true)
    expect(voice.texts()).toEqual(["New."])
    expect(onProblem).not.toHaveBeenCalled()
  })
})

describe("what could be heard just now", () => {
  it("covers the last seconds, also across sentences", async () => {
    const { voice, speaker } = setUp()
    speaker.append("Lava flows down the hill. It is hot. And")
    await settle()
    voice.finish()
    await settle()
    voice.reach("hot")
    expect(speaker.getRecentText(7)).toBe(
      "Lava flows down the hill.  It is hot. "
    )
    expect(speaker.getRecentText(1).trim()).toBe("It is hot.")
  })

  it("is over soon after the voice", async () => {
    const { voice, speaker } = setUp()
    speaker.append("Yes.")
    speaker.complete()
    await settle()
    voice.finish()
    expect(speaker.getRecentText(0.5)).not.toBe("")
    voice.wait(1)
    expect(speaker.getRecentText(0.5)).toBe("")
  })
})
