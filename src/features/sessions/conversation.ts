import { api, API_URL } from "@/api"
import { getErrorMessage } from "@/api/errors"
import { readEvents } from "@/api/events"
import type { AppThunk } from "@/app/store"
import { selectModel } from "@/features/preferences/slice"
import {
  draftChanged,
  eventReceived,
  selectTurn,
  turnEnded,
  turnFailed,
  turnStarted,
} from "./slice"

const CHECK_AGAIN_MS = 250
const MAX_CHECKS = 20

/** A reply that is arriving. It goes on when the user looks at another page. */
export type RunningReply = {
  controller: AbortController
  done: Promise<void>
  /** When it is read aloud, the user has heard less than is shown. */
  heardChars?: number
}

type Message = {
  sessionId: string
  /** Null asks the tutor to open the session. */
  content: string | null
  /** Reuse the ID to try again: the backend then replaces the reply. */
  id?: string
}

export const sendMessage =
  ({
    sessionId,
    content,
    id = crypto.randomUUID(),
  }: Message): AppThunk<Promise<void>> =>
  async (dispatch, _, { running }) => {
    if (running.has(sessionId)) return
    const controller = new AbortController()
    dispatch(turnStarted({ sessionId, id, content }))
    const done = dispatch(
      runTurn({ sessionId, content, id }, controller.signal)
    )
    running.set(sessionId, { controller, done })
    try {
      await done
    } finally {
      running.delete(sessionId)
    }
  }

/** Interrupt the tutor, and wait until the backend has saved what was said. */
export const stopReply =
  (sessionId: string, heardChars?: number): AppThunk<Promise<void>> =>
  async (_, __, { running }) => {
    const turn = running.get(sessionId)
    if (!turn) return
    turn.heardChars = heardChars
    turn.controller.abort()
    await turn.done
  }

/** Cut a reply that is complete, but that the user has not heard to the end. */
export const cutReply =
  ({
    sessionId,
    replyId,
    heardChars,
  }: {
    sessionId: string
    replyId: string
    heardChars: number
  }): AppThunk<Promise<void>> =>
  async (dispatch) => {
    await dispatch(
      api.endpoints.setHeard.initiate({
        sessionId,
        messageId: replyId,
        messageHeard: { heard_chars: heardChars },
      })
    )
    await dispatch(waitUntilSaved(sessionId))
  }

const runTurn =
  (
    { sessionId, content, id }: Required<Message>,
    signal: AbortSignal
  ): AppThunk<Promise<void>> =>
  async (dispatch, getState) => {
    try {
      const response = await fetch(
        new URL(
          `/api/v1/sessions/${sessionId}/messages`,
          API_URL || window.location.origin
        ),
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id,
            content: content ?? undefined,
            model: selectModel(getState()) ?? undefined,
          }),
          signal,
        }
      )
      if (!response.ok || !response.body) {
        const data: unknown = await response.json().catch(() => null)
        const error = getErrorMessage({ status: response.status, data })
        dispatch(turnFailed({ sessionId, error }))
        return
      }
      let isComplete = false
      for await (const event of readEvents(response.body)) {
        dispatch(eventReceived({ sessionId, event }))
        isComplete = event.type === "done" || event.type === "error"
      }
      if (!isComplete) throw new Error("The connection was lost")
    } catch {
      if (!signal.aborted) {
        dispatch(
          turnFailed({
            sessionId,
            error: getErrorMessage({ status: "FETCH_ERROR" }),
          })
        )
        return
      }
      await dispatch(reportHeard(sessionId))
    }
    const savedIds = await dispatch(waitUntilSaved(sessionId))
    if (signal.aborted && content !== null && !savedIds.includes(id)) {
      dispatch(draftChanged({ sessionId, text: content }))
    }
    dispatch(turnEnded(sessionId))
    // The first message names the session, and each one moves it to the top of the list.
    dispatch(
      api.util.invalidateTags([
        { type: "Session", id: "LIST" },
        { type: "Session", id: sessionId },
      ])
    )
  }

/** The tutor remembers only what was shown, or read aloud, before the user stopped it. */
const reportHeard =
  (sessionId: string): AppThunk<Promise<void>> =>
  async (dispatch, getState, { running }) => {
    const turn = selectTurn(getState(), sessionId)
    if (!turn?.replyId) return
    // The backend counts characters. `length` would count an emoji twice.
    const shownChars = [...turn.reply].length
    await dispatch(
      api.endpoints.setHeard.initiate({
        sessionId,
        messageId: turn.replyId,
        messageHeard: {
          heard_chars: running.get(sessionId)?.heardChars ?? shownChars,
        },
      })
    )
  }

/** Load the history once no reply in it is unfinished. Returns the IDs in it. */
const waitUntilSaved =
  (sessionId: string): AppThunk<Promise<string[]>> =>
  async (dispatch) => {
    for (let check = 1; ; check += 1) {
      const { data } = await dispatch(
        api.endpoints.readHistory.initiate(sessionId, {
          forceRefetch: true,
          subscribe: false,
        })
      )
      const messages = data?.pages.flat() ?? []
      if (
        check === MAX_CHECKS ||
        !messages.some((message) => message.status === "streaming")
      ) {
        return messages.map((message) => message.id)
      }
      await new Promise((resolve) => setTimeout(resolve, CHECK_AGAIN_MS))
    }
  }
