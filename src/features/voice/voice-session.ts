import { addListener, isAnyOf } from "@reduxjs/toolkit"
import { api } from "@/api"
import { getErrorMessage } from "@/api/errors"
import type { ChatEvent } from "@/api/events"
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
import { Speaker } from "./speaker"
import { loadVoices } from "./voices"

const MAX_CHARS = 8000
/** One can be a coincidence: the user may repeat the tutor's words. */
const MAX_ECHOES = 2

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
  #onLevel: (level: number) => void = () => {}
  #subscribers = new Set<() => void>()
  #state: VoiceState = {
    phase: "starting",
    isMuted: false,
    notice: null,
    error: null,
  }
  #speaker = new Speaker({
    onChange: () => this.#update(),
    onProblem: (notice) => this.#update({ notice }),
  })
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
  #isIgnoring = false

  constructor(store: AppStore, sessionId: string) {
    this.#store = store
    this.#sessionId = sessionId
  }

  subscribe = (subscriber: () => void) => {
    this.#subscribers.add(subscriber)
    return () => this.#subscribers.delete(subscriber)
  }

  getState = () => this.#state

  /** How loud the user is, from 0 to 1. Too often for the state. */
  watchLevel(onLevel: (level: number) => void) {
    this.#onLevel = onLevel
  }

  start = async () => {
    this.end()
    const running = new AbortController()
    this.#running = running
    this.#update({ isMuted: false, notice: null, error: null })
    if (!("speechSynthesis" in window)) {
      this.#fail("This browser cannot read aloud. Please try another one.")
      return
    }
    this.#followReplies(running.signal)
    try {
      const [microphone] = await Promise.all([
        openMicrophone({
          onSpeechStart: this.#onSpeechStart,
          onSpeechEnd: this.#onSpeechEnd,
          onLevel: (level) => this.#onLevel(level),
          onLost: () => this.#fail("The microphone was disconnected."),
        }),
        loadVoices(),
      ])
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
    this.#speaker.stop()
    this.#speaker.release()
    this.#isHearing = false
    this.#isIgnoring = false
    this.#said = []
    this.#echoes = 0
    this.#onLevel(0)
  }

  setMuted = (isMuted: boolean) => {
    this.#microphone?.setMuted(isMuted)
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
    this.#subscribers.forEach((notify) => notify())
  }

  #getPhase(): VoicePhase {
    if (!this.#microphone) return "starting"
    if (this.#isHearing) return "hearing"
    if (this.#transcribingCount > 0) return "thinking"
    if (this.#speaker.isReading) return "speaking"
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
      this.#speaker.append(turn.reply)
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
    this.#speaker.begin()
  }

  #onReplyEvent(event: ChatEvent) {
    if (event.type === "started") this.#replyId = event.message_id
    if (event.type === "language") this.#speaker.setLanguage(event.language)
    if (event.type === "token") this.#speaker.append(event.text)
    if (event.type === "done") {
      this.#isReplyComplete = true
      this.#speaker.complete()
    }
    if (event.type === "error") this.#sayProblem(event.message)
  }

  /** Somebody who listens does not see it on the screen. */
  #sayProblem(text: string) {
    this.#beginReply(null)
    this.#speaker.append(text)
    this.#speaker.complete()
  }

  /** The tutor remembers only what the user has heard of the reply. */
  async #stopTutor() {
    const heardChars = this.#speaker.heardChars
    const wasCut = this.#speaker.isBusy
    const replyId = this.#replyId
    this.#speaker.stop()
    this.#speaker.release()
    await this.#store.dispatch(stopReply(this.#sessionId, heardChars))
    if (wasCut && replyId && this.#isReplyComplete) {
      await this.#store.dispatch(
        cutReply({ sessionId: this.#sessionId, replyId, heardChars })
      )
    }
  }

  // The user

  #onSpeechStart = () => {
    this.#spokenOver = this.#speaker.recentText
    if (this.#spokenOver && this.#echoes >= MAX_ECHOES) {
      this.#isIgnoring = true
      return
    }
    this.#isHearing = true
    this.#speaker.hold()
    this.#update({ notice: null })
  }

  #onSpeechEnd = (recording: File) => {
    if (this.#isIgnoring) {
      this.#isIgnoring = false
      return
    }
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
          "Your microphone picks up the tutor's voice. Press Interrupt to stop the tutor, or use headphones to do it by speaking.",
      })
    }
    return true
  }

  async #answerWhenFinished() {
    // The user went on speaking, so this was only the first part.
    if (this.#isHearing || this.#transcribingCount > 0) return
    if (this.#said.length === 0) {
      this.#speaker.release()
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
