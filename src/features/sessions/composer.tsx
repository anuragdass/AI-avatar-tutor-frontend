import { ArrowUpIcon, AudioLinesIcon, SquareIcon } from "lucide-react"
import type { KeyboardEvent, SubmitEvent } from "react"
import { useAppDispatch, useAppSelector } from "@/app/store"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { sendMessage, stopReply } from "./conversation"
import { draftChanged, selectDraft, selectTurn } from "./slice"

const MAX_CHARS = 8000

export function Composer({
  sessionId,
  onTalk,
}: {
  sessionId: string
  onTalk: () => void
}) {
  const dispatch = useAppDispatch()
  const text = useAppSelector((state) => selectDraft(state, sessionId))
  const isAnswering = useAppSelector((state) => {
    const turn = selectTurn(state, sessionId)
    return !!turn && turn.phase !== "failed"
  })
  const content = text.trim()

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!content) return
    dispatch(draftChanged({ sessionId, text: "" }))
    await dispatch(stopReply(sessionId)) // writing something new interrupts the tutor
    await dispatch(sendMessage({ sessionId, content }))
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey) return
    // Enter also confirms a word in Japanese, Chinese and some Indian keyboards.
    if (event.nativeEvent.isComposing) return
    event.preventDefault()
    if (!event.repeat) event.currentTarget.form?.requestSubmit()
  }

  return (
    <div className="border-t bg-background pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <form
        onSubmit={(event) => void submit(event)}
        className="mx-auto flex max-w-2xl items-end gap-2 px-4 md:px-6"
      >
        <Textarea
          aria-label="Your message"
          placeholder="Ask about your files"
          dir="auto"
          rows={1}
          maxLength={MAX_CHARS}
          value={text}
          onChange={(event) =>
            dispatch(draftChanged({ sessionId, text: event.target.value }))
          }
          onKeyDown={onKeyDown}
          className="max-h-48 min-h-11 resize-none py-2.5 text-base md:text-base"
        />
        <Button
          type="button"
          variant="outline"
          className="h-11"
          onClick={onTalk}
        >
          <AudioLinesIcon data-icon="inline-start" aria-hidden />
          Talk
        </Button>
        {isAnswering && !content ? (
          <Button
            type="button"
            variant="outline"
            aria-label="Stop"
            className="size-11"
            onClick={() => void dispatch(stopReply(sessionId))}
          >
            <SquareIcon className="fill-current" />
          </Button>
        ) : (
          <Button
            type="submit"
            aria-label="Send"
            disabled={!content}
            className="size-11"
          >
            <ArrowUpIcon />
          </Button>
        )}
      </form>
    </div>
  )
}
