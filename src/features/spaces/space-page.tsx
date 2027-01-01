import { useParams } from "react-router"
import { useGetSpaceQuery } from "@/api"
import { getErrorMessage } from "@/api/errors"
import { FullPageSpinner } from "@/components/app/full-page-spinner"
import { Page } from "@/components/app/page"
import { Problem } from "@/components/app/problem"
import { DocumentsPanel } from "@/features/documents/documents-panel"
import { SessionsPanel } from "@/features/sessions/sessions-panel"
import { SpaceOptions } from "./space-options"

export function SpacePage() {
  const spaceId = useParams().spaceId!
  const { currentData: space, error, refetch } = useGetSpaceQuery({ spaceId })

  if (!space) {
    if (!error) return <FullPageSpinner />
    return (
      <Problem
        title="This space cannot be shown"
        text={getErrorMessage(error)}
        onRetry={() => void refetch()}
      />
    )
  }
  return (
    <Page title={space.name} actions={<SpaceOptions space={space} />}>
      <div className="flex-1 overflow-y-auto">
        {/* The key keeps the state of one space from showing in another. */}
        <div
          key={spaceId}
          className="mx-auto grid max-w-6xl gap-10 px-4 pt-2 pb-10 md:px-9 lg:grid-cols-[minmax(0,1fr)_22rem]"
        >
          <SessionsPanel spaceId={spaceId} />
          <DocumentsPanel spaceId={spaceId} />
        </div>
      </div>
    </Page>
  )
}
