import { useMatch, useNavigate } from "react-router"
import {
  useDeleteSessionMutation,
  useRenameSessionMutation,
  type StudySessionRead,
} from "@/api"
import { OptionsMenu } from "@/components/app/options-menu"
import { getTitle } from "./title"

export function SessionOptions({
  session,
  className,
}: {
  session: StudySessionRead
  className?: string
}) {
  const { id: sessionId, space_id: spaceId } = session
  const [renameSession] = useRenameSessionMutation()
  const [deleteSession] = useDeleteSessionMutation()
  const navigate = useNavigate()
  const isOpen =
    useMatch("/spaces/:spaceId/sessions/:sessionId")?.params.sessionId ===
    sessionId
  return (
    <OptionsMenu
      kind="session"
      name={getTitle(session)}
      className={className}
      deleteConsequence="The conversation is deleted. Your files stay in the space."
      onRename={(title) =>
        renameSession({ sessionId, studySessionRename: { title } }).unwrap()
      }
      onDelete={async () => {
        await deleteSession({ sessionId }).unwrap()
        if (isOpen) await navigate(`/spaces/${spaceId}`, { replace: true })
      }}
    />
  )
}
