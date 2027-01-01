import { ArrowUpIcon, AudioLinesIcon, SquareIcon } from "lucide-react"
import type { KeyboardEvent, SubmitEvent } from "react"
import { useAppDispatch, useAppSelector } from "@/app/store"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { sendMessage, stopReply } from "./conversation"
import { ModelPicker } from "./model-picker"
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
    <div className="mx-auto w-full max-w-3xl px-3 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-6">
      <form
        onSubmit={(event) => void submit(event)}
        className="grid gap-1 rounded-3xl border border-input bg-card p-2 shadow-[0_8px_30px_-12px] shadow-black/15 transition-colors focus-within:border-ring"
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
          className="max-h-48 min-h-11 resize-none border-0 bg-transparent px-3 py-2.5 text-base shadow-none focus-visible:ring-0 md:text-base dark:bg-transparent"
        />
        <div className="flex items-center gap-2">
          <ModelPicker />
          <Button
            type="button"
            variant="secondary"
            className="ml-auto h-10 rounded-full px-4 has-data-[icon=inline-start]:pl-3.5"
            onClick={onTalk}
          >
            <AudioLinesIcon data-icon="inline-start" aria-hidden />
            Talk
          </Button>
          {isAnswering && !content ? (
            <Button
              type="button"
              aria-label="Stop"
              className="size-10 rounded-full"
              onClick={() => void dispatch(stopReply(sessionId))}
            >
              <SquareIcon className="size-3.5 fill-current" />
            </Button>
          ) : (
            <Button
              type="submit"
              aria-label="Send"
              disabled={!content}
              className="size-10 rounded-full"
            >
              <ArrowUpIcon className="size-5" />
            </Button>
          )}
        </div>
      </form>
    </div>
  )
}
