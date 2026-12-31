import { ChevronRightIcon, PlusIcon } from "lucide-react"
import { Link } from "react-router"
import { useListSessionsQuery } from "@/api"
import { getErrorMessage } from "@/api/errors"
import { SubmitButton } from "@/components/app/submit-button"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item"
import { Skeleton } from "@/components/ui/skeleton"
import { getTitle } from "./title"
import { useStartSession } from "./use-start-session"

const dateFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
})

export function SessionsPanel({ spaceId }: { spaceId: string }) {
  const { data: sessions, error } = useListSessionsQuery({ spaceId })
  const { start, isStarting } = useStartSession(spaceId)
  return (
    <section aria-labelledby="sessions-title" className="grid gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 id="sessions-title" className="font-heading font-medium">
          Sessions
        </h2>
        <SubmitButton
          type="button"
          isBusy={isStarting}
          onClick={() => void start()}
        >
          {!isStarting && <PlusIcon data-icon="inline-start" />}
          New session
        </SubmitButton>
      </div>
      {error && !sessions && (
        <p role="alert" className="text-sm text-destructive">
          {getErrorMessage(error)}
        </p>
      )}
      {!error && !sessions && <Skeleton className="h-16" />}
      {sessions?.length === 0 && (
        <p className="text-sm text-muted-foreground">
          Start a session to talk with the tutor about your files. You can
          return to it at any time.
        </p>
      )}
      <ItemGroup className="gap-2">
        {sessions?.map((session) => (
          <Item key={session.id} variant="outline" asChild>
            <Link to={`/spaces/${spaceId}/sessions/${session.id}`}>
              <ItemContent className="min-w-0">
                <ItemTitle className="w-full">
                  <span className="truncate">{getTitle(session)}</span>
                </ItemTitle>
                <ItemDescription>
                  {dateFormat.format(new Date(session.last_active_at))}
                </ItemDescription>
              </ItemContent>
              <ChevronRightIcon
                className="size-4 text-muted-foreground"
                aria-hidden
              />
            </Link>
          </Item>
        ))}
      </ItemGroup>
    </section>
  )
}
