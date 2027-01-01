import { Trash2Icon } from "lucide-react"
import { useState } from "react"
import {
  useDeleteDocumentMutation,
  type DocumentRead,
  type DocumentStatus,
} from "@/api"
import { ConfirmDelete } from "@/components/app/confirm-delete"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { FileTile } from "./file-tile"
import { formatSize } from "./files"

export function DocumentItem({ document }: { document: DocumentRead }) {
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteDocument] = useDeleteDocumentMutation()
  return (
    <li className="-mx-2 flex items-start gap-3 rounded-xl p-2 hover:bg-muted">
      <FileTile kind={document.kind} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium" title={document.filename}>
          {document.filename}
        </p>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Status status={document.status} />
          <span aria-hidden>·</span>
          {formatSize(document.size_bytes)}
        </p>
        {document.error && (
          <p className="mt-1 text-sm text-pretty text-muted-foreground">
            {document.error}
          </p>
        )}
      </div>
      <Button
        variant="ghost"
        size="icon-lg"
        className="text-muted-foreground"
        aria-label={`Delete ${document.filename}`}
        onClick={() => setIsDeleting(true)}
      >
        <Trash2Icon />
      </Button>
      <ConfirmDelete
        isOpen={isDeleting}
        onOpenChange={setIsDeleting}
        name={document.filename}
        consequence="The tutor can no longer look things up in it."
        onDelete={() => deleteDocument({ documentId: document.id }).unwrap()}
      />
    </li>
  )
}

function Status({ status }: { status: DocumentStatus }) {
  if (status === "ready") return <span>Ready</span>
  if (status === "failed")
    return <span className="font-medium text-destructive">Not readable</span>
  return (
    <span className="flex items-center gap-1.5 text-primary">
      <Spinner className="size-3.5" aria-hidden />
      Reading
    </span>
  )
}
