import { FileTextIcon } from "lucide-react"
import type { ReactNode } from "react"
import type { MessageRead, SourceRead } from "@/api"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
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
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Spinner aria-hidden /> Thinking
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
    <div className="max-w-[85%] self-end rounded-2xl rounded-br-md bg-primary px-4 py-2.5 break-words whitespace-pre-wrap text-primary-foreground">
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
    <div className="grid gap-3">
      <span className="sr-only">Tutor: </span>
      <div
        dir="auto"
        className="leading-relaxed break-words whitespace-pre-wrap"
      >
        {children}
      </div>
      {sources.length > 0 && (
        <ul aria-label="Sources" className="flex flex-wrap gap-1.5">
          {sources.map((source) => (
            <li
              key={`${source.document_id} ${source.location}`}
              className="max-w-full"
            >
              <Badge variant="outline" className="max-w-full">
                <FileTextIcon data-icon="inline-start" aria-hidden />
                <span className="truncate">
                  {[source.filename, source.location]
                    .filter(Boolean)
                    .join(", ")}
                </span>
              </Badge>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Note({ children }: { children: string }) {
  return (
    <span className="mt-1 block text-sm text-muted-foreground">{children}</span>
  )
}
