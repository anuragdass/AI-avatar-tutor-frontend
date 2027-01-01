import { PlusIcon, SearchIcon } from "lucide-react"
import { useState } from "react"
import { NavLink, useMatch } from "react-router"
import { useListSpacesQuery, type SpaceRead } from "@/api"
import { getErrorMessage } from "@/api/errors"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { SidebarMenuSkeleton, useSidebar } from "@/components/ui/sidebar"
import { SessionNavigation } from "@/features/sessions/session-navigation"
import { useStartSession } from "@/features/sessions/use-start-session"
import { cn } from "@/lib/utils"
import { getHues } from "./colors"
import { CreateSpace } from "./create-space"
import { SpaceOptions } from "./space-options"
import { SpaceTile } from "./space-tile"

/** With fewer, looking is faster than typing. */
const MANY = 7

/** All spaces, the one used last first. The open one shows its sessions. */
export function SpaceNavigation() {
  const { data: spaces, error } = useListSpacesQuery()
  const activeId = useMatch("/spaces/:spaceId/*")?.params.spaceId
  const [filter, setFilter] = useState("")

  const hues = spaces && getHues(spaces)
  const hasFilter = !!spaces && spaces.length >= MANY
  const words = hasFilter ? filter.trim().toLowerCase() : ""
  const shown = spaces?.filter(({ name }) => name.toLowerCase().includes(words))
  return (
    <nav aria-label="Spaces" className="grid gap-1 px-3 pb-3">
      <div className="flex h-9 items-center justify-between pl-2">
        <h2 className="text-sm font-medium tracking-normal text-muted-foreground">
          Spaces
        </h2>
        <CreateSpace>
          {(open) => (
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-muted-foreground"
              aria-label="New space"
              title="New space"
              onClick={open}
            >
              <PlusIcon />
            </Button>
          )}
        </CreateSpace>
      </div>
      {hasFilter && (
        <div className="relative mb-1">
          <SearchIcon
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            aria-label="Find a space"
            placeholder="Find a space"
            className="h-9 bg-card pl-8.5"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          />
        </div>
      )}
      {error && !spaces && (
        <p className="px-2 text-sm text-muted-foreground">
          {getErrorMessage(error)}
        </p>
      )}
      {!error && !spaces && <SidebarMenuSkeleton showIcon />}
      {spaces?.length === 0 && (
        <p className="px-2 text-sm text-muted-foreground">
          Create one for each thing you want to learn.
        </p>
      )}
      {!!spaces?.length && shown?.length === 0 && (
        <p className="px-2 text-sm text-muted-foreground">
          No space has this name.
        </p>
      )}
      <ul className="grid gap-1">
        {shown?.map((space) => (
          <SpaceEntry
            key={space.id}
            space={space}
            hue={hues?.get(space.id)}
            isActive={space.id === activeId}
          />
        ))}
      </ul>
    </nav>
  )
}

function SpaceEntry({
  space,
  hue,
  isActive,
}: {
  space: SpaceRead
  hue?: number
  isActive: boolean
}) {
  const { setOpenMobile } = useSidebar()
  const { start, isStarting } = useStartSession(space.id)
  return (
    <li
      className={cn(
        "min-w-0 rounded-xl border border-transparent",
        isActive && "border-border bg-card p-1 shadow-xs"
      )}
    >
      <div
        className={cn(
          "group/row flex items-center rounded-lg pr-1 transition-colors hover:bg-sidebar-accent",
          !isActive && "mx-1"
        )}
      >
        <NavLink
          to={`/spaces/${space.id}`}
          end
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg p-1.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onClick={() => setOpenMobile(false)}
        >
          <SpaceTile name={space.name} hue={hue} />
          <span
            className={cn("truncate", isActive && "font-semibold")}
            title={space.name}
          >
            {space.name}
          </span>
        </NavLink>
        {isActive && (
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground"
            aria-label={`New session in ${space.name}`}
            title="New session"
            disabled={isStarting}
            onClick={() => {
              setOpenMobile(false)
              void start()
            }}
          >
            <PlusIcon />
          </Button>
        )}
        <SpaceOptions
          space={space}
          className={cn(
            "size-7 text-muted-foreground",
            !isActive &&
              "group-hover/row:opacity-100 focus-visible:opacity-100 aria-expanded:opacity-100 md:opacity-0"
          )}
        />
      </div>
      {isActive && <SessionNavigation spaceId={space.id} />}
    </li>
  )
}
