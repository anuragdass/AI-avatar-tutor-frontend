import { EllipsisIcon, PencilIcon, Trash2Icon } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ConfirmDelete } from "./confirm-delete"
import { NameDialog } from "./name-dialog"

type Props = {
  kind: "space" | "session"
  name: string
  deleteConsequence: string
  /** For the button. */
  className?: string
  onRename: (name: string) => Promise<unknown>
  onDelete: () => Promise<unknown>
}

/** Rename and delete, for spaces and sessions. */
export function OptionsMenu({
  kind,
  name,
  deleteConsequence,
  className,
  onRename,
  onDelete,
}: Props) {
  const [open, setOpen] = useState<"rename" | "delete" | null>(null)
  const onOpenChange = (isOpen: boolean) => {
    if (!isOpen) setOpen(null)
  }
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className={className}
            aria-label={`Options for ${name}`}
          >
            <EllipsisIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => setOpen("rename")}>
            <PencilIcon /> Rename
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => setOpen("delete")}
          >
            <Trash2Icon /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <NameDialog
        isOpen={open === "rename"}
        onOpenChange={onOpenChange}
        title={`Rename ${kind}`}
        description="Pick a name that helps you find it again."
        submitLabel="Save"
        initialName={name}
        onSubmit={onRename}
      />
      <ConfirmDelete
        isOpen={open === "delete"}
        onOpenChange={onOpenChange}
        name={name}
        consequence={deleteConsequence}
        onDelete={onDelete}
      />
    </>
  )
}
