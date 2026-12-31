import { createSlice, type PayloadAction } from "@reduxjs/toolkit"
import type { ChatEvent, Source } from "@/api/events"
import { signedOut } from "@/features/auth/actions"

/** A message that is being answered. Once the backend has saved both, the history shows them. */
export type Turn = {
  id: string
  /** Null when the tutor opens the session. */
  content: string | null
  replyId: string | null
  reply: string
  sources: Source[]
  phase: "waiting" | "answering" | "failed"
  error: string | null
}

type State = {
  turns: Record<string, Turn>
  /** Text that was typed but not sent, so that looking at another session does not lose it. */
  drafts: Record<string, string>
}

const initialState: State = { turns: {}, drafts: {} }

type InSession<T> = PayloadAction<{ sessionId: string } & T>

export const sessionsSlice = createSlice({
  name: "sessions",
  initialState,
  reducers: {
    turnStarted: (
      state,
      { payload }: InSession<Pick<Turn, "id" | "content">>
    ) => {
      state.turns[payload.sessionId] = {
        id: payload.id,
        content: payload.content,
        replyId: null,
        reply: "",
        sources: [],
        phase: "waiting",
        error: null,
      }
    },
    eventReceived: (state, { payload }: InSession<{ event: ChatEvent }>) => {
      const turn = state.turns[payload.sessionId]
      if (!turn) return
      const { event } = payload
      if (event.type === "started") turn.replyId = event.message_id
      if (event.type === "sources") turn.sources = event.sources
      if (event.type === "token") {
        turn.reply += event.text
        turn.phase = "answering"
      }
    },
    turnFailed: (state, { payload }: InSession<{ error: string }>) => {
      const turn = state.turns[payload.sessionId]
      if (!turn) return
      turn.phase = "failed"
      turn.error = payload.error
    },
    turnEnded: (state, { payload: sessionId }: PayloadAction<string>) => {
      delete state.turns[sessionId]
    },
    draftChanged: (state, { payload }: InSession<{ text: string }>) => {
      state.drafts[payload.sessionId] = payload.text
    },
  },
  extraReducers: (builder) => builder.addCase(signedOut, () => initialState),
  selectors: {
    selectTurn: (state, sessionId: string): Turn | undefined =>
      state.turns[sessionId],
    selectDraft: (state, sessionId: string) => state.drafts[sessionId] ?? "",
  },
})

export const {
  turnStarted,
  eventReceived,
  turnFailed,
  turnEnded,
  draftChanged,
} = sessionsSlice.actions
export const { selectTurn, selectDraft } = sessionsSlice.selectors
