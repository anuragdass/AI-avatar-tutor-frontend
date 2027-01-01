import type { ReactNode } from "react"
import type { MessageRead, SourceRead } from "@/api"
import { LogoMark } from "@/components/app/logo"
import { Button } from "@/components/ui/button"
import { SourceList } from "@/features/documents/source-viewer"
import type { Turn } from "./slice"

export function SavedMessage({ message }: { message: MessageRead }) {
  if (message.role === "user")
    return <UserMessage>{message.content}</UserMessage>
  // The backend counts characters, and an emoji is one of them.
  const letters = [...message.content]
  const heard = letters.slice(0, message.heard_chars ?? undefined).join("")
  const wasStopped =
    message.status === "interrupted" || heard.length < message.content.length
  return (
    <TutorMessage sources={message.sources}>
      {heard}
      {message.status === "failed" && (
        <Note>The tutor could not finish this answer.</Note>
      )}
      {wasStopped && <Note>Stopped</Note>}
    </TutorMessage>
  )
}

/** The message that is being answered. */
export function LiveTurn({
  turn,
  onRetry,
}: {
  turn: Turn
  onRetry: () => void
}) {
  return (
    <>
      {turn.content !== null && <UserMessage>{turn.content}</UserMessage>}
      {turn.phase === "waiting" && (
        <p className="flex items-center gap-3.5 text-muted-foreground">
          <LogoMark className="motion-safe:animate-pulse" />
          <span className="motion-safe:animate-pulse">Thinking</span>
        </p>
      )}
      {turn.reply && (
        <TutorMessage sources={turn.sources}>{turn.reply}</TutorMessage>
      )}
      {turn.phase === "failed" && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 text-sm text-destructive"
        >
          {turn.error}
          <Button variant="outline" size="sm" onClick={onRetry}>
            Try again
          </Button>
        </div>
      )}
    </>
  )
}

function UserMessage({ children }: { children: string }) {
  return (
    <div className="max-w-[85%] self-end rounded-3xl rounded-br-lg bg-secondary px-4.5 py-2.5 leading-relaxed break-words whitespace-pre-wrap text-secondary-foreground">
      <span className="sr-only">You: </span>
      <span dir="auto">{children}</span>
    </div>
  )
}

function TutorMessage({
  sources,
  children,
}: {
  sources: SourceRead[]
  children: ReactNode
}) {
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3.5 gap-y-3">
      <LogoMark />
      <div
        dir="auto"
        className="pt-0.5 leading-relaxed break-words whitespace-pre-wrap"
      >
        <span className="sr-only">Tutor: </span>
        {children}
      </div>
      {sources.length > 0 && (
        <div className="col-start-2 min-w-0">
          <SourceList sources={sources} />
        </div>
      )}
    </div>
  )
}

function Note({ children }: { children: string }) {
  return (
    <span className="mt-1 block text-sm text-muted-foreground">{children}</span>
  )
}
