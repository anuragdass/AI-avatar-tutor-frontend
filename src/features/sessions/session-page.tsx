import { Link, useParams } from "react-router"
import { useGetSessionQuery, useGetSpaceQuery } from "@/api"
import { getErrorMessage } from "@/api/errors"
import { FullPageSpinner } from "@/components/app/full-page-spinner"
import { Page } from "@/components/app/page"
import { Problem } from "@/components/app/problem"
import { Conversation } from "./conversation-view"
import { SessionOptions } from "./session-options"
import { getTitle } from "./title"

export function SessionPage() {
  const { spaceId, sessionId } = useParams() as {
    spaceId: string
    sessionId: string
  }
  const {
    currentData: session,
    error,
    refetch,
  } = useGetSessionQuery({ sessionId })
  const { currentData: space } = useGetSpaceQuery({ spaceId })

  if (!session) {
    if (!error) return <FullPageSpinner />
    return (
      <Problem
        title="This session cannot be shown"
        text={getErrorMessage(error)}
        onRetry={() => void refetch()}
      />
    )
  }
  const title = getTitle(session)
  return (
    <Page
      title={title}
      above={
        space && (
          <Link
            to={`/spaces/${spaceId}`}
            className="block truncate text-sm text-muted-foreground underline-offset-4 hover:underline"
          >
            {space.name}
          </Link>
        )
      }
      actions={<SessionOptions session={session} />}
    >
      <Conversation key={sessionId} sessionId={sessionId} title={title} />
    </Page>
  )
}
