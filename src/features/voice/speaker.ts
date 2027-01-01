import type { Clip, Player } from "./player"
import { findEnd, findWordStart } from "./sentences"

/** Loading ahead leaves no silence between two sentences. */
const LOAD_AHEAD = 2
/** After an interruption that was none, repeat a little, so that no word is lost. */
const REPEAT_SECONDS = 0.4

type Piece = {
  /** Its place in the reply. */
  start: number
  end: number
  text: string
  /** Null when it has no words, or cannot be read aloud. The user can still read it. */
  clip?: Promise<Clip | null>
}

type Playing = { piece: Piece; clip: Clip }
type Played = { text: string; endedAt: number }

export type Caption = { text: string; spokenChars: number }

type Options = {
  player: Player
  load: (
    text: string,
    language: string | null,
    signal: AbortSignal
  ) => Promise<ArrayBuffer>
  onChange: () => void
  onProblem: (error: unknown) => void
}

/** Reads a reply aloud while it is still being written, piece by piece. */
export class Speaker {
  #options: Options
  #text = ""
  #language: string | null = null
  #isComplete = true
  /** Cancels what is being loaded for this reply. */
  #loading = new AbortController()
  #queue: Piece[] = []
  /** Everything before this is in the queue, or was said. */
  #cutTo = 0
  #saidTo = 0
  #isNexting = false
  #playing: Playing | null = null
  #isHeld = false
  #resumeAt = 0
  #hasProblem = false
  #history: Played[] = []

  constructor(options: Options) {
    this.#options = options
  }

  /** Forget the last reply and wait for the next one. */
  begin() {
    this.#reset()
    this.#text = ""
    this.#language = null
    this.#cutTo = this.#saidTo = 0
    this.#hasProblem = false
    this.#isComplete = false
  }

  setLanguage(name: string) {
    this.#language = name
  }

  append(text: string) {
    if (this.#isComplete) return // stopped, and the rest was still on its way
    this.#text += text
    this.#advance()
  }

  /** The reply is all there, so its last sentence can be said too. */
  complete() {
    if (this.#isComplete) return
    this.#isComplete = true
    this.#advance()
  }

  stop() {
    const heardTo = this.#heardTo
    this.#reset()
    this.#isComplete = true
    this.#saidTo = heardTo
    this.#text = this.#text.slice(0, heardTo)
    this.#cutTo = heardTo
  }

  /** Be quiet until `release`, which goes on from about the same word. */
  hold() {
    this.#isHeld = true
    if (!this.#playing) return
    const { piece } = this.#playing
    this.#saidTo = this.#heardTo
    this.#resumeAt = Math.max(0, this.#position - REPEAT_SECONDS)
    this.#silence()
    this.#queue.unshift(piece)
  }

  release() {
    this.#isHeld = false
    this.#advance()
  }

  get isAudible() {
    return this.#playing !== null
  }

  /** The reply has begun, and there is more to say or to come. */
  get isReading() {
    return this.isAudible || (this.#saidTo > 0 && this.isBusy)
  }

  /** Something of the reply has not been said yet. */
  get isBusy() {
    return (
      this.isAudible || !this.#isComplete || this.#saidTo < this.#text.length
    )
  }

  /** How many characters were said. The backend counts an emoji as one. */
  get heardChars() {
    return [...this.#text.slice(0, this.#heardTo)].length
  }

  /** The sentence that can be heard now, and how much of it was said. */
  get caption(): Caption | null {
    if (!this.#playing) return null
    const { piece } = this.#playing
    return { text: piece.text, spokenChars: this.#heardTo - piece.start }
  }

  /**
   * The sentences that came out of the loudspeakers in the last seconds. Whole ones: which words
   * exactly is a guess, and a wrong one where a number is short to write but long to say.
   */
  getRecentText(seconds: number): string {
    const since = this.#options.player.now() - seconds
    const texts = this.#history
      .filter(({ endedAt }) => endedAt > since)
      .map(({ text }) => text)
    if (this.#playing) texts.push(this.#playing.piece.text)
    return texts.join(" ")
  }

  get #position() {
    return this.#playing ? this.#options.player.position() : 0
  }

  /** Estimated: people and voices speak at a nearly steady pace within a sentence. */
  get #heardTo() {
    if (!this.#playing) return this.#saidTo
    const { piece, clip } = this.#playing
    const share = Math.min(1, this.#position / clip.duration)
    return (
      piece.start +
      findWordStart(piece.text, Math.floor(share * piece.text.length))
    )
  }

  #silence() {
    if (!this.#playing) return
    const { text } = this.#playing.piece
    const endedAt = this.#options.player.now()
    this.#history = [...this.#history.slice(-4), { text, endedAt }]
    this.#playing = null
    this.#options.player.stop()
  }

  #reset() {
    this.#loading.abort()
    this.#loading = new AbortController()
    this.#silence()
    this.#queue = []
    this.#resumeAt = 0
    this.#isNexting = false
  }

  #advance() {
    this.#cut()
    for (const piece of this.#queue.slice(0, LOAD_AHEAD)) {
      piece.clip ??= this.#load(piece.text)
    }
    void this.#next()
  }

  #cut() {
    while (this.#cutTo < this.#text.length) {
      const start = this.#cutTo
      const length = findEnd(
        this.#text.slice(start),
        this.#isComplete,
        start === 0
      )
      if (length === null) return
      this.#cutTo = start + length
      const text = this.#text.slice(start, this.#cutTo)
      this.#queue.push({ start, end: this.#cutTo, text })
    }
  }

  async #load(text: string): Promise<Clip | null> {
    // Small models sometimes write markdown, which a voice would read out.
    const spoken = text.replace(/[*_#`]/g, "").trim()
    if (!/[\p{L}\p{N}]/u.test(spoken)) return null
    const { signal } = this.#loading
    const { load, player, onProblem } = this.#options
    try {
      return await player.prepare(await load(spoken, this.#language, signal))
    } catch (error) {
      if (!signal.aborted && !this.#hasProblem) {
        this.#hasProblem = true // once is enough for one reply
        onProblem(error)
      }
      return null
    }
  }

  async #next() {
    const [piece] = this.#queue
    if (!piece || this.#isHeld || this.#playing || this.#isNexting) return
    this.#isNexting = true
    const { signal } = this.#loading
    const clip = await piece.clip!
    if (signal.aborted) return // another reply has begun
    this.#isNexting = false
    if (this.#isHeld) return
    this.#queue.shift()
    if (clip) {
      const from = Math.min(this.#resumeAt, clip.duration)
      this.#playing = { piece, clip }
      this.#options.player.play(clip, from, () => this.#finish(piece))
    } else {
      this.#saidTo = piece.end
    }
    this.#resumeAt = 0
    this.#advance()
    this.#options.onChange()
  }

  #finish(piece: Piece) {
    this.#silence()
    this.#saidTo = piece.end
    this.#advance()
    this.#options.onChange()
  }
}
