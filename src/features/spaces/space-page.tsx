import { useNavigate, useParams } from "react-router"
import {
  useDeleteSpaceMutation,
  useGetSpaceQuery,
  useRenameSpaceMutation,
} from "@/api"
import { getErrorMessage } from "@/api/errors"
import { FullPageSpinner } from "@/components/app/full-page-spinner"
import { OptionsMenu } from "@/components/app/options-menu"
import { Page } from "@/components/app/page"
import { Problem } from "@/components/app/problem"
import { DocumentsPanel } from "@/features/documents/documents-panel"
import { SessionsPanel } from "@/features/sessions/sessions-panel"

export function SpacePage() {
  const spaceId = useParams().spaceId!
  const { currentData: space, error, refetch } = useGetSpaceQuery({ spaceId })
  const [renameSpace] = useRenameSpaceMutation()
  const [deleteSpace] = useDeleteSpaceMutation()
  const navigate = useNavigate()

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
    <Page
      title={space.name}
      actions={
        <OptionsMenu
          kind="space"
          name={space.name}
          deleteConsequence="All files and sessions in it are deleted too."
          onRename={(name) =>
            renameSpace({ spaceId, spaceWrite: { name } }).unwrap()
          }
          onDelete={async () => {
            await deleteSpace({ spaceId }).unwrap()
            await navigate("/", { replace: true })
          }}
        />
      }
    >
      <div className="flex-1 overflow-y-auto">
        {/* The key keeps the state of one space from showing in another. */}
        <div
          key={spaceId}
          className="mx-auto grid max-w-3xl gap-10 px-4 py-6 md:px-6 md:py-8"
        >
          <SessionsPanel spaceId={spaceId} />
          <DocumentsPanel spaceId={spaceId} />
        </div>
      </div>
    </Page>
  )
}
