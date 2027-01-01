import { afterEach, describe, expect, it, vi } from "vitest"
import { fakeSpeech, voice } from "@/test/speech"
import { isEcho } from "./echo"
import { findLanguage, loadVoices, pickVoice } from "./voices"

afterEach(() => vi.unstubAllGlobals())

const voices = [
  voice("Samantha", "en-US"),
  voice("Lekha", "hi_IN"),
  voice("Mónica", "es-ES"),
  voice("Aarohi", "mr-IN"),
]

describe("findLanguage", () => {
  it.each([
    ["Hello", null, "en"],
    ["Hola", "Spanish", "es"],
    ["Yeh garam hai", "Hindi", "hi"],
    ["यह गरम है", null, "hi"],
    ["हे गरम आहे", "Marathi", "mr"],
    ["यह गरम है", "English", "hi"], // the model answered in another language
    ["Bonjour", "French", "en"], // no such voice
    ["これは熱い", null, "ja"],
    ["یہ گرم ہے", null, "ar"],
  ])("%s, said to be %s, is %s", (text, name, code) => {
    expect(findLanguage(text, name, voices)).toBe(code)
  })
})

describe("pickVoice", () => {
  const pick = (...offered: SpeechSynthesisVoice[]) =>
    pickVoice(offered, "en", ["en-GB"])?.name

  it("avoids voices that are jokes", () => {
    expect(pick(voice("Albert", "en-US"), voice("Samantha", "en-US"))).toBe(
      "Samantha"
    )
  })
  it("keeps the text on the device if it can", () => {
    const online = voice("Google UK English", "en-GB", { localService: false })
    expect(pick(online, voice("Samantha", "en-US"))).toBe("Samantha")
    expect(pick(online)).toBe("Google UK English")
  })
  it("prefers better voices, then the user's accent", () => {
    const daniel = voice("Daniel", "en-GB")
    expect(pick(voice("Samantha", "en-US"), daniel)).toBe("Daniel")
    expect(pick(daniel, voice("Ava (Premium)", "en-US"))).toBe("Ava (Premium)")
  })
  it("finds none for other languages", () => {
    expect(pick(voice("Lekha", "hi-IN"))).toBeUndefined()
  })
})

it("does not wait forever for a browser without voices", async () => {
  fakeSpeech([])
  await expect(loadVoices(10)).resolves.toBeUndefined()
})

describe("isEcho", () => {
  const spoken = "Lava is between 700 and 1200 degrees Celsius."
  it.each([
    ["between 700 and", true],
    ["Lava is between seven", true],
    ["wait, what is Celsius?", false],
    ["stop", false],
    ["", false],
  ])("%s: %s", (heard, expected) => {
    expect(isEcho(heard, spoken)).toBe(expected)
  })
  it("knows words in Hindi", () => {
    expect(isEcho("लावा गरम है", "लावा बहुत गरम है।")).toBe(true)
  })
})
