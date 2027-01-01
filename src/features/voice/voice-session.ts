import { addListener, isAnyOf } from "@reduxjs/toolkit"
import { api } from "@/api"
import { getErrorMessage } from "@/api/errors"
import type { ChatEvent } from "@/api/events"
import { loadSpeech } from "@/api/speech"
import type { AppDispatch, AppStore, RootState } from "@/app/store"
import {
  cutReply,
  sendMessage,
  stopReply,
} from "@/features/sessions/conversation"
import {
  eventReceived,
  selectTurn,
  turnEnded,
  turnFailed,
  turnStarted,
} from "@/features/sessions/slice"
import { isEcho } from "./echo"
import { MicrophoneError, openMicrophone, type Microphone } from "./microphone"
import { openPlayer, type Player } from "./player"
import { Speaker, type Caption } from "./speaker"

const MAX_CHARS = 8000
/** One can be a coincidence: the user may repeat the tutor's words. */
const MAX_ECHOES = 2
/** The microphone also records this much from before somebody began to speak. */
const ECHO_SECONDS = 3
const DETECTION_SECONDS = 0.5

export type VoicePhase =
  "starting" | "listening" | "hearing" | "thinking" | "speaking"

export type VoiceState = {
  phase: VoicePhase
  isMuted: boolean
  /** Something the user should know. The conversation goes on. */
  notice: string | null
  /** Why there is no conversation. `start` tries again. */
  error: string | null
}

const addAppListener = addListener.withTypes<RootState, AppDispatch>()

/**
 * A spoken conversation in a study session: hear the user, send what they said like a typed
 * message, and read the reply aloud. The user can interrupt at any time.
 */
export class VoiceSession {
  #store: AppStore
  #sessionId: string
  #userLevel = 0
  #subscribers = new Set<() => void>()
  #state: VoiceState = {
    phase: "starting",
    isMuted: false,
    notice: null,
    error: null,
  }
  #player: Player | null = null
  #speaker: Speaker | null = null
  #microphone: Microphone | null = null
  /** Ends this start. Whatever still arrives from before is ignored. */
  #running: AbortController | null = null

  #replyId: string | null = null
  #isReplyComplete = false

  #isHearing = false
  #transcribing = Promise.resolve()
  #transcribingCount = 0
  /** What the user has said since the last message was sent. */
  #said: string[] = []
  /** What the tutor was saying when the user, or the tutor's echo, began to speak. */
  #spokenOver = ""
  #echoes = 0

  constructor(store: AppStore, sessionId: string) {
    this.#store = store
    this.#sessionId = sessionId
  }

  subscribe = (subscriber: () => void) => {
    this.#subscribers.add(subscriber)
    return () => this.#subscribers.delete(subscriber)
  }

  getState = () => this.#state

  /** How loud the user and the tutor are, from 0 to 1. Too often for the state. */
  getLevels = () => ({
    user: this.#state.isMuted ? 0 : this.#userLevel,
    tutor: this.#speaker?.isAudible ? (this.#player?.level() ?? 0) : 0,
  })

  /** What the tutor is saying, for captions that follow the voice. */
  getCaption = (): Caption | null => this.#speaker?.caption ?? null

  start = async () => {
    this.end()
    const running = new AbortController()
    this.#running = running
    this.#update({ isMuted: false, notice: null, error: null })
    const player = openPlayer()
    this.#player = player
    this.#speaker = new Speaker({
      player,
      load: loadSpeech,
      onChange: () => this.#update(),
      onProblem: (error) => this.#update({ notice: getErrorMessage(error) }),
    })
    this.#followReplies(running.signal)
    try {
      const microphone = await openMicrophone({
        onSpeechStart: this.#onSpeechStart,
        onSpeechEnd: this.#onSpeechEnd,
        onLevel: (level) => {
          this.#userLevel = level
        },
        onLost: () => this.#fail("The microphone was disconnected."),
      })
      if (running.signal.aborted) {
        microphone.close()
        return
      }
      this.#microphone = microphone
      this.#update()
    } catch (error) {
      if (running.signal.aborted) return
      this.#fail(
        error instanceof MicrophoneError
          ? error.message
          : getErrorMessage(error)
      )
    }
  }

  /** Hang up. A reply that is still being written goes on as text. */
  end = () => {
    this.#running?.abort()
    this.#running = null
    this.#microphone?.close()
    this.#microphone = null
    this.#speaker?.stop()
    this.#speaker = null
    this.#player?.close()
    this.#player = null
    this.#isHearing = false
    this.#said = []
    this.#echoes = 0
    this.#userLevel = 0
  }

  setMuted = (isMuted: boolean) => {
    this.#update({ isMuted })
  }

  /** Stop the tutor without saying something. */
  interrupt = async () => {
    await this.#stopTutor()
    this.#update()
  }

  #fail(error: string) {
    this.end()
    this.#update({ error })
  }

  #update(changes: Partial<VoiceState> = {}) {
    this.#state = { ...this.#state, ...changes, phase: this.#getPhase() }
    const isReading = !!this.#speaker?.isReading
    this.#microphone?.setCautious(isReading)
    // When the browser cannot remove the tutor's voice, take turns instead.
    const isDeaf = isReading && this.#echoes >= MAX_ECHOES
    this.#microphone?.setMuted(this.#state.isMuted || isDeaf)
    this.#subscribers.forEach((notify) => notify())
  }

  #getPhase(): VoicePhase {
    if (!this.#microphone) return "starting"
    if (this.#isHearing) return "hearing"
    if (this.#transcribingCount > 0) return "thinking"
    if (this.#speaker?.isReading) return "speaking"
    const turn = selectTurn(this.#store.getState(), this.#sessionId)
    const isAnswering = !!turn && turn.phase !== "failed"
    return isAnswering ? "thinking" : "listening"
  }

  // The tutor

  #followReplies(signal: AbortSignal) {
    // The tutor may already be answering, for example when it opens the session.
    const turn = selectTurn(this.#store.getState(), this.#sessionId)
    if (turn && turn.phase !== "failed") {
      this.#beginReply(turn.replyId)
      this.#speaker?.append(turn.reply)
    }
    const unsubscribe = this.#store.dispatch(
      addAppListener({
        matcher: isAnyOf(turnStarted, eventReceived, turnFailed, turnEnded),
        effect: (action) => {
          const isMine = (found: { payload: { sessionId: string } }) =>
            found.payload.sessionId === this.#sessionId
          if (turnStarted.match(action) && isMine(action)) {
            this.#beginReply(null)
          } else if (eventReceived.match(action) && isMine(action)) {
            this.#onReplyEvent(action.payload.event)
          } else if (turnFailed.match(action) && isMine(action)) {
            this.#sayProblem(action.payload.error)
          }
          this.#update()
        },
      })
    )
    signal.addEventListener("abort", () => unsubscribe())
  }

  #beginReply(replyId: string | null) {
    this.#replyId = replyId
    this.#isReplyComplete = false
    this.#speaker?.begin()
  }

  #onReplyEvent(event: ChatEvent) {
    if (event.type === "started") this.#replyId = event.message_id
    if (event.type === "language") this.#speaker?.setLanguage(event.language)
    if (event.type === "token") this.#speaker?.append(event.text)
    if (event.type === "done") {
      this.#isReplyComplete = true
      this.#speaker?.complete()
    }
    if (event.type === "error") this.#sayProblem(event.message)
  }

  /** Somebody who listens does not see it on the screen. */
  #sayProblem(text: string) {
    this.#beginReply(null)
    this.#speaker?.append(text)
    this.#speaker?.complete()
  }

  /** The tutor remembers only what the user has heard of the reply. */
  async #stopTutor() {
    if (!this.#speaker) return
    const { heardChars, isBusy: wasCut } = this.#speaker
    const replyId = this.#replyId
    this.#speaker?.stop()
    this.#speaker?.release()
    await this.#store.dispatch(stopReply(this.#sessionId, heardChars))
    if (wasCut && replyId && this.#isReplyComplete) {
      await this.#store.dispatch(
        cutReply({ sessionId: this.#sessionId, replyId, heardChars })
      )
    }
  }

  // The user

  #onSpeechStart = () => {
    const speaker = this.#speaker
    // Not only while the tutor can be heard: the detector needs a moment to notice speech.
    const isOver =
      speaker?.isReading || speaker?.getRecentText(DETECTION_SECONDS)
    this.#spokenOver = isOver ? speaker!.getRecentText(ECHO_SECONDS) : ""
    this.#isHearing = true
    this.#speaker?.hold()
    this.#update({ notice: null })
  }

  #onSpeechEnd = (recording: File) => {
    const running = this.#running
    const spokenOver = this.#spokenOver
    this.#isHearing = false
    this.#transcribingCount += 1
    // One after the other, so that the words stay in order.
    this.#transcribing = this.#transcribing.then(async () => {
      const text = await this.#transcribe(recording)
      this.#transcribingCount -= 1
      if (!running || running !== this.#running) return
      if (text && !this.#checkEcho(text, spokenOver)) this.#said.push(text)
      await this.#answerWhenFinished()
      this.#update()
    })
    this.#update()
  }

  async #transcribe(recording: File): Promise<string> {
    const { data, error } = await this.#store.dispatch(
      api.endpoints.transcribe.initiate(recording, { track: false })
    )
    if (error && this.#running) this.#update({ notice: getErrorMessage(error) })
    return data?.text.trim() ?? ""
  }

  #checkEcho(text: string, spokenOver: string): boolean {
    if (!spokenOver) return false
    if (!isEcho(text, spokenOver)) {
      this.#echoes = 0
      return false
    }
    this.#echoes += 1
    if (this.#echoes >= MAX_ECHOES) {
      this.#update({
        notice:
          "Your microphone picks up my voice, so I won't listen while I speak. Press Interrupt to stop me, or use headphones.",
      })
    }
    return true
  }

  async #answerWhenFinished() {
    // The user went on speaking, so this was only the first part.
    if (this.#isHearing || this.#transcribingCount > 0) return
    if (this.#said.length === 0) {
      this.#speaker?.release()
      return
    }
    const content = this.#said.join(" ").slice(0, MAX_CHARS)
    this.#said = []
    await this.#stopTutor()
    // Not awaited: the user may interrupt the reply.
    void this.#store.dispatch(
      sendMessage({ sessionId: this.#sessionId, content })
    )
  }
}
