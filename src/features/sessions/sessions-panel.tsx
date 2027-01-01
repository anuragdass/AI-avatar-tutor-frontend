import { AudioLinesIcon, MessageSquareTextIcon, PlusIcon } from "lucide-react"
import { Link } from "react-router"
import { useListSessionsQuery } from "@/api"
import { getErrorMessage } from "@/api/errors"
import { SubmitButton } from "@/components/app/submit-button"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Orb } from "@/features/voice/orb"
import { formatWhen } from "@/lib/dates"
import { getTitle } from "./title"
import { useStartSession } from "./use-start-session"

export function SessionsPanel({ spaceId }: { spaceId: string }) {
  const { data: sessions, error } = useListSessionsQuery({ spaceId })
  const { start, isStarting } = useStartSession(spaceId)
  return (
    <div className="grid min-w-0 grid-cols-1 content-start gap-10">
      <div className="dark relative flex min-h-56 items-center overflow-hidden rounded-3xl bg-[radial-gradient(ellipse_at_85%_50%,oklch(0.34_0.05_185),oklch(0.2_0.025_190)_70%)] p-6 sm:p-8">
        <Orb
          phase="listening"
          className="absolute -right-24 w-72 sm:-right-6 sm:w-80"
        />
        <div className="relative grid max-w-64 gap-5 sm:max-w-xs">
          <p className="font-heading text-2xl leading-tight font-semibold tracking-tight text-balance sm:text-3xl">
            Talk it through with your tutor
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              className="h-11 rounded-full px-5 has-data-[icon=inline-start]:pl-4"
              disabled={isStarting}
              onClick={() => void start({ talk: true })}
            >
              <AudioLinesIcon data-icon="inline-start" aria-hidden />
              Start talking
            </Button>
            <SubmitButton
              type="button"
              variant="ghost"
              className="h-11 rounded-full px-5"
              isBusy={isStarting}
              onClick={() => void start()}
            >
              {!isStarting && <PlusIcon data-icon="inline-start" />}
              New session
            </SubmitButton>
          </div>
        </div>
      </div>

      <section
        aria-labelledby="sessions-title"
        className="grid min-w-0 grid-cols-1 gap-3"
      >
        <h2 id="sessions-title" className="font-heading text-lg font-semibold">
          Sessions
        </h2>
        {error && !sessions && (
          <p role="alert" className="text-sm text-destructive">
            {getErrorMessage(error)}
          </p>
        )}
        {!error && !sessions && <Skeleton className="h-16" />}
        {sessions?.length === 0 && (
          <p className="max-w-md text-muted-foreground">
            Your conversations appear here. You can return to each one at any
            time, and the tutor remembers what you talked about.
          </p>
        )}
        <ul className="grid grid-cols-1">
          {sessions?.map((session) => (
            <li key={session.id} className="border-b last:border-0">
              <Link
                to={`/spaces/${spaceId}/sessions/${session.id}`}
                className="-mx-3 flex items-center gap-3.5 rounded-xl px-3 py-3.5 transition-colors hover:bg-muted"
              >
                <MessageSquareTextIcon
                  className="size-4.5 shrink-0 text-muted-foreground"
                  aria-hidden
                />
                <span className="min-w-0 flex-1 truncate font-medium">
                  {getTitle(session)}
                </span>
                <time
                  dateTime={session.last_active_at}
                  className="shrink-0 text-sm text-muted-foreground"
                >
                  {formatWhen(session.last_active_at)}
                </time>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
