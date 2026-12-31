import { BookOpenIcon, PlusIcon } from "lucide-react"
import { useListSpacesQuery } from "@/api"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { CreateSpace } from "./create-space"

export function HomePage() {
  const { data: spaces } = useListSpacesQuery()
  const isNew = spaces?.length === 0
  return (
    <Empty className="h-full">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <BookOpenIcon />
        </EmptyMedia>
        <EmptyTitle>
          <h1>
            {isNew ? "What do you want to learn?" : "Pick up where you stopped"}
          </h1>
        </EmptyTitle>
        <EmptyDescription>
          {isNew
            ? "Create a space, add your notes, slides or recordings, and ask the tutor about them."
            : "Open a space from the list, or create one for something new."}
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <CreateSpace>
          {(open) => (
            <Button onClick={open}>
              <PlusIcon data-icon="inline-start" /> Create a space
            </Button>
          )}
        </CreateSpace>
      </EmptyContent>
    </Empty>
  )
}
