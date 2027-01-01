import { vi } from "vitest"

type Spoken = {
  text: string
  lang: string
  voice: SpeechSynthesisVoice | null
  onend: (() => void) | null
  onerror: (() => void) | null
  onboundary: ((event: { name: string; charIndex: number }) => void) | null
}

export function voice(
  name: string,
  lang: string,
  values: Partial<SpeechSynthesisVoice> = {}
): SpeechSynthesisVoice {
  const voiceURI = name
  return { name, lang, voiceURI, localService: true, default: false, ...values }
}

/** Stands in for the browser's voice, which tests cannot hear. Say when it finishes. */
export function fakeSpeech(
  voices = [voice("Samantha", "en-US"), voice("Lekha", "hi-IN")]
) {
  const started: Spoken[] = []
  let current: Spoken | null = null
  vi.stubGlobal(
    "SpeechSynthesisUtterance",
    class {
      text: string
      voice = null
      constructor(text: string) {
        this.text = text
      }
    }
  )
  vi.stubGlobal("speechSynthesis", {
    getVoices: () => voices,
    speak: (utterance: Spoken) => {
      started.push(utterance)
      current = utterance
    },
    // Real browsers report a cancelled utterance as an error.
    cancel: () => {
      const cancelled = current
      current = null
      cancelled?.onerror?.()
    },
    addEventListener: () => {},
  })
  return {
    started,
    texts: () => started.map(({ text }) => text.trim()),
    isSpeaking: () => current !== null,
    /** The voice reaches this word. */
    reach: (word: string) => {
      const charIndex = current!.text.indexOf(word)
      current!.onboundary?.({ name: "word", charIndex })
    },
    finish: () => {
      const finished = current
      current = null
      finished?.onend?.()
    },
    fail: () => {
      const failed = current
      current = null
      failed?.onerror?.()
    },
  }
}
