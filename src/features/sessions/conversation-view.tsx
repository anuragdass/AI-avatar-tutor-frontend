import { useEffect, useState } from "react"
import { useReadHistoryInfiniteQuery } from "@/api"
import { getErrorMessage } from "@/api/errors"
import { useAppDispatch, useAppSelector } from "@/app/store"
import { Problem } from "@/components/app/problem"
import { SubmitButton } from "@/components/app/submit-button"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { VoiceBar } from "@/features/voice/voice-bar"
import { Composer } from "./composer"
import { sendMessage } from "./conversation"
import { LiveTurn, SavedMessage } from "./message"
import { selectTurn } from "./slice"
import { useStickToEnd } from "./use-stick-to-end"

export function Conversation({ sessionId }: { sessionId: string }) {
  const history = useReadHistoryInfiniteQuery(sessionId)
  const turn = useAppSelector((state) => selectTurn(state, sessionId))
  const [isTalking, setIsTalking] = useState(false)
  const dispatch = useAppDispatch()

  const all = history.data?.pages.toReversed().flat()
  const isEmpty = all?.length === 0
  useEffect(() => {
    if (isEmpty && !turn)
      void dispatch(sendMessage({ sessionId, content: null }))
  }, [isEmpty, turn, sessionId, dispatch])

  const scroller = useStickToEnd(
    `${all?.at(-1)?.id} ${turn?.id} ${turn?.reply.length}`
  )

  if (!all) {
    if (!history.error)
      return <Spinner className="m-auto size-6 text-muted-foreground" />
    return (
      <Problem
        title="The conversation cannot be shown"
        text={getErrorMessage(history.error)}
        onRetry={() => void history.refetch()}
      />
    )
  }

  // While a message is being answered, also again, the live version of it replaces the saved one.
  const liveFrom = turn
    ? all.findIndex(({ id }) => turn.content === null || id === turn.id)
    : -1
  const saved = liveFrom === -1 ? all : all.slice(0, liveFrom)
  const last = saved.at(-1)
  const question = saved.findLast(({ role }) => role === "user")
  const canRetry =
    !turn && last?.role === "assistant" && last.status === "failed"

  return (
    <>
      <div ref={scroller} className="flex-1 overflow-y-auto overscroll-contain">
        <div
          role="log"
          aria-label="Conversation"
          // The voice already says it.
          aria-live={isTalking ? "off" : "polite"}
          aria-busy={!!turn && turn.phase !== "failed"}
          className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-6 md:px-6"
        >
          {history.hasNextPage && (
            <SubmitButton
              type="button"
              variant="ghost"
              size="sm"
              className="self-center"
              isBusy={history.isFetchingNextPage}
              onClick={() => void history.fetchNextPage()}
            >
              Show older messages
            </SubmitButton>
          )}
          {saved.map((message) => (
            <SavedMessage key={message.id} message={message} />
          ))}
          {canRetry && (
            <Button
              variant="outline"
              className="self-start"
              onClick={() =>
                void dispatch(
                  sendMessage({
                    sessionId,
                    content: question?.content ?? null,
                    id: question?.id,
                  })
                )
              }
            >
              Try again
            </Button>
          )}
          {turn && (
            <LiveTurn
              turn={turn}
              onRetry={() =>
                void dispatch(
                  sendMessage({ sessionId, content: turn.content, id: turn.id })
                )
              }
            />
          )}
        </div>
      </div>
      {isTalking ? (
        <VoiceBar sessionId={sessionId} onEnd={() => setIsTalking(false)} />
      ) : (
        <Composer sessionId={sessionId} onTalk={() => setIsTalking(true)} />
      )}
    </>
  )
}
