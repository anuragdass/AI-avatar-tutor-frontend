import { useState } from "react"
import { NavLink, useMatch } from "react-router"
import { useListSessionsQuery } from "@/api"
import { Button } from "@/components/ui/button"
import { useSidebar } from "@/components/ui/sidebar"
import { cn } from "@/lib/utils"
import { SessionOptions } from "./session-options"
import { getTitle } from "./title"

/** The others are one click away, so that the spaces below stay in sight. */
const SHOWN = 6

export function SessionNavigation({ spaceId }: { spaceId: string }) {
  const { data: sessions } = useListSessionsQuery({ spaceId })
  const activeId = useMatch("/spaces/:spaceId/sessions/:sessionId")?.params
    .sessionId
  const { setOpenMobile } = useSidebar()
  const [hasAll, setHasAll] = useState(false)
  if (!sessions?.length) return null
  const shown = sessions.filter(
    ({ id }, index) => hasAll || index < SHOWN || id === activeId
  )
  return (
    <>
      <ul aria-label="Sessions" className="mt-1 grid gap-0.5">
        {shown.map((session) => {
          const isActive = session.id === activeId
          return (
            <li
              key={session.id}
              className={cn(
                "group/row flex min-w-0 items-center rounded-lg pr-1 transition-colors hover:bg-sidebar-accent",
                isActive && "bg-accent text-accent-foreground hover:bg-accent"
              )}
            >
              <NavLink
                to={`/spaces/${spaceId}/sessions/${session.id}`}
                className={cn(
                  "min-w-0 flex-1 truncate rounded-lg py-1.5 pl-11 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isActive ? "font-medium" : "text-muted-foreground"
                )}
                title={getTitle(session)}
                onClick={() => setOpenMobile(false)}
              >
                {getTitle(session)}
              </NavLink>
              <SessionOptions
                session={session}
                className={cn(
                  "size-7 text-muted-foreground",
                  !isActive &&
                    "group-hover/row:opacity-100 focus-visible:opacity-100 aria-expanded:opacity-100 md:opacity-0"
                )}
              />
            </li>
          )
        })}
      </ul>
      {sessions.length > SHOWN && (
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start pl-11 font-normal text-muted-foreground"
          aria-expanded={hasAll}
          onClick={() => setHasAll(!hasAll)}
        >
          {hasAll ? "Show fewer" : `Show all ${sessions.length}`}
        </Button>
      )}
    </>
  )
}
