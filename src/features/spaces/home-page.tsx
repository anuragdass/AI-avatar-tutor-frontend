import { ArrowUpRightIcon, PlusIcon } from "lucide-react"
import { Link } from "react-router"
import { useListSpacesQuery } from "@/api"
import { Button } from "@/components/ui/button"
import { Orb } from "@/features/voice/orb"
import { formatWhen } from "@/lib/dates"
import { getHues } from "./colors"
import { CreateSpace } from "./create-space"
import { SpaceTile } from "./space-tile"

export function HomePage() {
  const { data: spaces } = useListSpacesQuery()
  if (!spaces?.length) return <Welcome isNew={!!spaces} />
  const hues = getHues(spaces)
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto grid max-w-5xl gap-8 px-4 pt-20 pb-12 md:px-9">
        <div className="grid gap-2">
          <h1 className="font-heading text-3xl font-semibold md:text-4xl">
            Pick up where you stopped
          </h1>
          <p className="text-muted-foreground">
            Each space has its own files and conversations.
          </p>
        </div>
        <ul
          aria-label="Your spaces"
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {spaces.map((space) => (
            <li key={space.id}>
              <Link
                to={`/spaces/${space.id}`}
                className="group flex h-40 flex-col justify-between rounded-2xl border bg-card p-5 transition-[border-color,box-shadow] hover:border-ring hover:shadow-lg hover:shadow-black/5"
              >
                <span className="flex items-start justify-between">
                  <SpaceTile
                    name={space.name}
                    hue={hues.get(space.id)}
                    className="size-10 rounded-xl text-lg"
                  />
                  <ArrowUpRightIcon
                    className="size-5 shrink-0 text-muted-foreground transition-colors group-hover:text-primary"
                    aria-hidden
                  />
                </span>
                <span className="grid gap-1">
                  <span className="truncate font-heading text-xl leading-tight font-semibold">
                    {space.name}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    Last used {formatWhen(space.last_active_at)}
                  </span>
                </span>
              </Link>
            </li>
          ))}
          <li>
            <CreateSpace>
              {(open) => (
                <button
                  type="button"
                  onClick={open}
                  className="flex h-40 w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-input font-medium text-muted-foreground transition-colors hover:border-ring hover:bg-accent/50 hover:text-foreground"
                >
                  <PlusIcon className="size-5" aria-hidden />
                  Create a space
                </button>
              )}
            </CreateSpace>
          </li>
        </ul>
      </div>
    </div>
  )
}

function Welcome({ isNew }: { isNew: boolean }) {
  if (!isNew) return null // the list on the side says that it is loading
  return (
    <div className="grid h-full place-items-center overflow-y-auto p-6">
      <div className="grid max-w-lg justify-items-center gap-4 text-center">
        <Orb phase="listening" className="w-64" />
        <h1 className="font-heading text-4xl font-semibold md:text-5xl">
          What do you want to learn?
        </h1>
        <p className="text-lg text-balance text-muted-foreground">
          Create a space, add your notes, slides or recordings, and talk them
          through with a tutor that knows only your files.
        </p>
        <CreateSpace>
          {(open) => (
            <Button
              className="mt-3 h-12 rounded-full px-6 text-base has-data-[icon=inline-start]:pl-5"
              onClick={open}
            >
              <PlusIcon data-icon="inline-start" /> Create a space
            </Button>
          )}
        </CreateSpace>
      </div>
    </div>
  )
}
