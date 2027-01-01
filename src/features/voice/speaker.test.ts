import { afterEach, describe, expect, it, vi } from "vitest"
import { fakeSpeech, voice } from "@/test/speech"
import { Speaker } from "./speaker"

function setUp(voices?: SpeechSynthesisVoice[]) {
  const speech = fakeSpeech(voices)
  const onProblem = vi.fn()
  const speaker = new Speaker({ onChange: () => {}, onProblem })
  speaker.begin()
  return { speech, speaker, onProblem }
}

afterEach(() => vi.unstubAllGlobals())

describe("reading", () => {
  it("starts with the first full sentence and goes on in order", () => {
    const { speech, speaker } = setUp()
    speaker.append("Lava is ho")
    expect(speech.texts()).toEqual([])
    speaker.append("t. It glows")
    expect(speech.texts()).toEqual(["Lava is hot."])
    speech.finish()
    expect(speaker.isAudible).toBe(false)
    expect(speaker.isReading).toBe(true) // waits for the rest
    speaker.append(" red")
    speaker.complete()
    expect(speech.texts()).toEqual(["Lava is hot.", "It glows red"])
    speech.finish()
    expect(speaker.isReading).toBe(false)
    expect(speaker.isBusy).toBe(false)
  })

  it("does not split numbers, and ends Hindi sentences", () => {
    const { speech, speaker } = setUp()
    speaker.append("It is 3.")
    speaker.append("5 km. ")
    speaker.append("यह गरम है। और")
    speech.finish()
    expect(speech.texts()).toEqual(["It is 3.5 km.", "यह गरम है।"])
    expect(speech.started.map(({ lang }) => lang)).toEqual(["en-US", "hi-IN"])
  })

  it("leaves out marks and skips what has no words", () => {
    const { speech, speaker } = setUp()
    speaker.append("**Lava** is `hot`. ")
    speaker.append("🌋! ")
    speaker.append("Yes.")
    speaker.complete()
    speech.finish()
    expect(speech.texts()).toEqual(["Lava   is  hot .", "Yes."])
  })

  it("says nothing for an empty reply", () => {
    const { speech, speaker } = setUp()
    speaker.complete()
    expect(speech.texts()).toEqual([])
    expect(speaker.isReading).toBe(false)
  })

  it("goes on after the voice has failed", () => {
    const { speech, speaker, onProblem } = setUp()
    speaker.append("One. Two.")
    speaker.complete()
    speech.fail()
    expect(onProblem).toHaveBeenCalledOnce()
    expect(speech.texts()).toEqual(["One.", "Two."])
  })

  it("says so when the device has no voice for the language", () => {
    const { speech, speaker, onProblem } = setUp([voice("Samantha", "en-US")])
    speaker.append("यह गरम है।")
    speaker.complete()
    expect(speech.texts()).toEqual([])
    expect(onProblem).toHaveBeenCalledWith(expect.stringContaining("Hindi"))
    expect(speaker.isBusy).toBe(false)
  })

  it("lets the browser choose while it does not list its voices", () => {
    const { speech, speaker } = setUp([])
    speaker.append("Yes.")
    speaker.complete()
    expect(speech.started[0]).toMatchObject({ lang: "en", voice: null })
  })
})

describe("interrupting", () => {
  it("knows how much was heard, and counts an emoji once", () => {
    const { speech, speaker } = setUp()
    speaker.append("🌋 Lava is hot. More.")
    expect(speaker.heardChars).toBe(0)
    speech.reach("hot")
    expect(speaker.recentText).toContain("Lava is hot.")
    speaker.stop()
    expect(speaker.heardChars).toBe([..."🌋 Lava is "].length)
    expect(speech.isSpeaking()).toBe(false)
    expect(speaker.isBusy).toBe(false)
  })

  it("is quiet while held, and then goes on from the same word", () => {
    const { speech, speaker, onProblem } = setUp()
    speaker.append("Lava is very hot. It")
    speech.reach("very")
    speaker.hold()
    speaker.append(" glows.")
    speaker.complete()
    expect(speech.isSpeaking()).toBe(false)
    expect(speaker.isBusy).toBe(true)
    speaker.release()
    speech.finish()
    expect(speech.texts()).toEqual([
      "Lava is very hot.",
      "very hot.",
      "It glows.",
    ])
    expect(onProblem).not.toHaveBeenCalled() // being cancelled is not a failure
  })

  it("ignores what still arrives after it was stopped", () => {
    const { speech, speaker } = setUp()
    speaker.append("One. Two")
    speaker.stop()
    speaker.append(" three. Four.")
    speaker.complete()
    expect(speech.texts()).toEqual(["One."])
  })
})
