import { ArrowUpRightIcon, DownloadIcon, FileTextIcon } from "lucide-react"
import { useState } from "react"
import {
  useGetDocumentQuery,
  useListPassagesQuery,
  type DocumentRead,
  type SourceRead,
} from "@/api"
import { getUrl } from "@/api/base"
import { getErrorMessage } from "@/api/errors"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { FileTile } from "./file-tile"
import { getLink, getSeconds, tidyPassage } from "./sources"

/** What an answer is based on. Each one opens the words that the tutor used. */
export function SourceList({ sources }: { sources: SourceRead[] }) {
  const [open, setOpen] = useState<SourceRead | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  return (
    <>
      <ul aria-label="Sources" className="flex flex-wrap gap-1.5">
        {sources.map((source) => (
          <li
            key={`${source.document_id} ${source.location}`}
            className="max-w-full"
          >
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => {
                setOpen(source)
                setIsOpen(true)
              }}
              className="flex h-8 max-w-full items-center gap-1.5 rounded-full border bg-card px-3 text-sm text-muted-foreground transition-colors outline-none hover:border-ring hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              <FileTextIcon className="size-3.5 shrink-0" aria-hidden />
              <span className="truncate">
                {[source.filename, source.location].filter(Boolean).join(", ")}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {/* The source stays while the sheet slides out. */}
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetContent className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-lg">
          {open && <SourceDetails source={open} />}
        </SheetContent>
      </Sheet>
    </>
  )
}

function SourceDetails({ source }: { source: SourceRead }) {
  const { document_id: documentId, filename, location } = source
  const document = useGetDocumentQuery({ documentId })
  return (
    <>
      <SheetHeader className="flex-row items-center gap-3 border-b p-5 pr-14">
        <FileTile kind={document.data?.kind ?? "text"} />
        <div className="min-w-0">
          <SheetTitle className="truncate text-lg font-semibold">
            {filename}
          </SheetTitle>
          <SheetDescription>
            {location
              ? `What the tutor used, ${getSeconds(location) === null ? "from" : "at"} ${location}`
              : "What the tutor used"}
          </SheetDescription>
        </div>
      </SheetHeader>
      {document.error ? (
        <p role="alert" className="p-5 text-base text-muted-foreground">
          {"status" in document.error && document.error.status === 404
            ? "This file was deleted from the space."
            : getErrorMessage(document.error)}
        </p>
      ) : (
        <SourceContent source={source} document={document.data} />
      )}
    </>
  )
}

function SourceContent({
  source,
  document,
}: {
  source: SourceRead
  document?: DocumentRead
}) {
  const { document_id: documentId, location, passages: position = [] } = source
  const passages = useListPassagesQuery(
    { documentId, position },
    { skip: position.length === 0 }
  )
  const file = getUrl(`/documents/${documentId}/file`).href
  const link = getLink(source)
  const start = (location && getSeconds(location)) || 0
  const Player = document?.kind === "video" ? "video" : "audio"
  return (
    <>
      <div className="grid flex-1 content-start gap-4 overflow-y-auto p-5">
        {document && document.kind !== "text" && (
          <Player
            controls
            preload="metadata"
            src={`${file}#t=${start}`}
            aria-label={source.filename}
            className="w-full rounded-xl"
          />
        )}
        {position.length === 0 && (
          <p className="text-base text-muted-foreground">
            The exact words were not saved with this older answer. You can still
            open the file.
          </p>
        )}
        {passages.isLoading && <Skeleton className="h-40" />}
        {passages.error && (
          <p role="alert" className="text-destructive">
            {getErrorMessage(passages.error)}
          </p>
        )}
        {passages.data?.map(({ position, text }) => (
          <blockquote
            key={position}
            dir="auto"
            className="rounded-xl border-s-3 border-primary bg-muted px-4 py-3.5 text-base leading-relaxed break-words whitespace-pre-wrap"
          >
            {tidyPassage(text, location)}
          </blockquote>
        ))}
      </div>
      {document && (
        <footer className="border-t p-5">
          <Button asChild size="lg" variant="outline" className="w-full">
            <a href={`${file}${link.hash}`} target="_blank" rel="noreferrer">
              {link.label}
              {link.isDownload ? <DownloadIcon /> : <ArrowUpRightIcon />}
            </a>
          </Button>
        </footer>
      )}
    </>
  )
}
