import { useMatch, useNavigate } from "react-router"
import {
  useDeleteSpaceMutation,
  useRenameSpaceMutation,
  type SpaceRead,
} from "@/api"
import { OptionsMenu } from "@/components/app/options-menu"

export function SpaceOptions({
  space: { id: spaceId, name },
  className,
}: {
  space: SpaceRead
  className?: string
}) {
  const [renameSpace] = useRenameSpaceMutation()
  const [deleteSpace] = useDeleteSpaceMutation()
  const navigate = useNavigate()
  const isOpen = useMatch("/spaces/:spaceId/*")?.params.spaceId === spaceId
  return (
    <OptionsMenu
      kind="space"
      name={name}
      className={className}
      deleteConsequence="All files and sessions in it are deleted too."
      onRename={(name) =>
        renameSpace({ spaceId, spaceWrite: { name } }).unwrap()
      }
      onDelete={async () => {
        await deleteSpace({ spaceId }).unwrap()
        if (isOpen) await navigate("/", { replace: true })
      }}
    />
  )
}
