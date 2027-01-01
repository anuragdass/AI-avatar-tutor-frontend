import { findLanguage, pickVoice } from "./voices"

const RECENT_CHARS = 80
const sentences = new Intl.Segmenter(undefined, { granularity: "sentence" })

type Options = {
  onChange: () => void
  onProblem: (message: string) => void
}

type Utterance = {
  speech: SpeechSynthesisUtterance
  start: number
  end: number
  /** Where the word that is being said starts. */
  word: number
}

/** Reads a reply aloud while it is still being written, one sentence at a time. */
export class Speaker {
  #options: Options
  #text = ""
  #language: string | null = null
  #isComplete = true
  /** Everything before this has been said. */
  #position = 0
  #current: Utterance | null = null
  #isHeld = false

  constructor(options: Options) {
    this.#options = options
  }

  /** Forget the last reply and wait for the next one. */
  begin() {
    this.#silence()
    this.#text = ""
    this.#language = null
    this.#position = 0
    this.#isComplete = false
  }

  setLanguage(name: string) {
    this.#language = name
  }

  append(text: string) {
    if (this.#isComplete) return // stopped, and the rest was still on its way
    this.#text += text
    this.#next()
  }

  /** The reply is all there, so its last sentence can be said too. */
  complete() {
    if (this.#isComplete) return
    this.#isComplete = true
    this.#next()
  }

  stop() {
    this.#silence()
    this.#isComplete = true
    this.#text = this.#text.slice(0, this.#position)
  }

  /** Be quiet until `release`, which goes on from the same word. */
  hold() {
    this.#isHeld = true
    this.#silence()
  }

  release() {
    this.#isHeld = false
    this.#next()
  }

  get isAudible() {
    return this.#current !== null
  }

  /** The reply has begun, and there is more to say or to come. */
  get isReading() {
    if (this.#current) return true
    const isOver = this.#isComplete && this.#position >= this.#text.length
    return this.#position > 0 && !isOver
  }

  /** Something of the reply has not been said yet. */
  get isBusy() {
    return this.#current !== null || this.#position < this.#text.length
  }

  /** How many characters were said. The backend counts an emoji as one. */
  get heardChars() {
    return [...this.#text.slice(0, this.#current?.word ?? this.#position)]
      .length
  }

  /** What could be heard just now. */
  get recentText() {
    if (!this.#current) return ""
    const { word, end } = this.#current
    return this.#text.slice(Math.max(0, word - RECENT_CHARS), end)
  }

  #silence() {
    if (!this.#current) return
    this.#position = this.#current.word
    this.#current = null // first, so that its events are ignored
    speechSynthesis.cancel()
  }

  #next() {
    while (!this.#isHeld && !this.#current) {
      const [sentence, another] = sentences.segment(
        this.#text.slice(this.#position)
      )
      // The last sentence may still be growing.
      if (!sentence || (!another && !this.#isComplete)) return
      const end = this.#position + sentence.segment.length
      if (!/[\p{L}\p{N}]/u.test(sentence.segment) || !this.#say(end)) {
        this.#position = end
      }
      this.#options.onChange()
    }
  }

  /** Returns false when this device cannot. The user can still read the text. */
  #say(end: number): boolean {
    const start = this.#position
    // Small models sometimes write markdown. Each mark becomes a space, so positions stay right.
    const text = this.#text.slice(start, end).replace(/[*_#`]/g, " ")
    const voices = speechSynthesis.getVoices()
    const language = findLanguage(text, this.#language, voices)
    const voice = pickVoice(voices, language)
    if (!voice && voices.length > 0) {
      const name = new Intl.DisplayNames(["en"], { type: "language" })
      this.#options.onProblem(
        `This device has no voice for ${name.of(language)}, so please read the answer.`
      )
      return false
    }
    const speech = new SpeechSynthesisUtterance(text)
    speech.lang = voice?.lang ?? language
    if (voice) speech.voice = voice
    const utterance: Utterance = { speech, start, end, word: start }
    speech.onboundary = ({ name, charIndex }) => {
      if (name !== "sentence") utterance.word = start + charIndex
    }
    const finish = () => {
      if (this.#current !== utterance) return
      this.#current = null
      this.#position = end
      this.#next()
      this.#options.onChange()
    }
    speech.onend = finish
    speech.onerror = () => {
      if (this.#current !== utterance) return
      this.#options.onProblem("This browser could not read the answer aloud.")
      finish()
    }
    this.#current = utterance
    speechSynthesis.speak(speech)
    return true
  }
}
