import { Link, useNavigate, useParams } from "react-router"
import {
  useDeleteSessionMutation,
  useGetSessionQuery,
  useGetSpaceQuery,
  useRenameSessionMutation,
} from "@/api"
import { getErrorMessage } from "@/api/errors"
import { FullPageSpinner } from "@/components/app/full-page-spinner"
import { OptionsMenu } from "@/components/app/options-menu"
import { Page } from "@/components/app/page"
import { Problem } from "@/components/app/problem"
import { Conversation } from "./conversation-view"
import { ModelPicker } from "./model-picker"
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
  const [renameSession] = useRenameSessionMutation()
  const [deleteSession] = useDeleteSessionMutation()
  const navigate = useNavigate()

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
      actions={
        <>
          <ModelPicker />
          <OptionsMenu
            kind="session"
            name={title}
            deleteConsequence="The conversation is deleted. Your files stay in the space."
            onRename={(name) =>
              renameSession({
                sessionId,
                studySessionRename: { title: name },
              }).unwrap()
            }
            onDelete={async () => {
              await deleteSession({ sessionId }).unwrap()
              await navigate(`/spaces/${spaceId}`, { replace: true })
            }}
          />
        </>
      }
    >
      <Conversation key={sessionId} sessionId={sessionId} />
    </Page>
  )
}
