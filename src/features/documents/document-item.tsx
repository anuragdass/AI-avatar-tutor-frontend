import {
  AudioLinesIcon,
  FileTextIcon,
  FilmIcon,
  Trash2Icon,
} from "lucide-react"
import { useState } from "react"
import {
  useDeleteDocumentMutation,
  type DocumentRead,
  type DocumentStatus,
} from "@/api"
import { ConfirmDelete } from "@/components/app/confirm-delete"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { Spinner } from "@/components/ui/spinner"
import { formatSize } from "./files"

const ICONS = { text: FileTextIcon, audio: AudioLinesIcon, video: FilmIcon }

export function DocumentItem({ document }: { document: DocumentRead }) {
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteDocument] = useDeleteDocumentMutation()
  const Icon = ICONS[document.kind]
  return (
    <Item variant="outline" role="listitem">
      <ItemMedia variant="icon">
        <Icon />
      </ItemMedia>
      <ItemContent className="min-w-0">
        <ItemTitle className="w-full">
          <span className="truncate">{document.filename}</span>
        </ItemTitle>
        <ItemDescription>
          {document.error ?? formatSize(document.size_bytes)}
        </ItemDescription>
      </ItemContent>
      <ItemActions>
        <StatusBadge status={document.status} />
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Delete ${document.filename}`}
          onClick={() => setIsDeleting(true)}
        >
          <Trash2Icon />
        </Button>
      </ItemActions>
      <ConfirmDelete
        isOpen={isDeleting}
        onOpenChange={setIsDeleting}
        name={document.filename}
        consequence="The tutor can no longer look things up in it."
        onDelete={() => deleteDocument({ documentId: document.id }).unwrap()}
      />
    </Item>
  )
}

function StatusBadge({ status }: { status: DocumentStatus }) {
  if (status === "ready") return <Badge variant="secondary">Ready</Badge>
  if (status === "failed")
    return <Badge variant="destructive">Not readable</Badge>
  return (
    <Badge variant="outline">
      <Spinner data-icon="inline-start" aria-hidden />
      Reading
    </Badge>
  )
}
