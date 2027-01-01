import { useState } from "react"
import { useListDocumentsQuery } from "@/api"
import { getErrorMessage } from "@/api/errors"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { DocumentItem } from "./document-item"
import { UploadArea } from "./upload-area"
import { useUploads } from "./use-uploads"

const POLL_MS = 2000

export function DocumentsPanel({ spaceId }: { spaceId: string }) {
  const [isReading, setIsReading] = useState(false)
  const { data: documents, error } = useListDocumentsQuery(
    { spaceId },
    { pollingInterval: isReading ? POLL_MS : 0, skipPollingIfUnfocused: true }
  )
  const { start, waiting, problems } = useUploads(spaceId)

  // Derived from the answer, and adjusted while rendering, as React recommends over an effect.
  const shouldPoll = !!documents?.some(
    ({ status }) => status === "pending" || status === "processing"
  )
  if (shouldPoll !== isReading) setIsReading(shouldPoll)

  return (
    <section
      aria-labelledby="files-title"
      className="grid min-w-0 grid-cols-1 content-start gap-4"
    >
      <h2 id="files-title" className="font-heading text-lg font-semibold">
        Files
      </h2>
      <UploadArea onFiles={(files) => void start(files)} />
      <div role="status" className="grid gap-1 text-sm empty:hidden">
        {waiting.length > 0 && (
          <p className="flex items-center gap-2 text-muted-foreground">
            <Spinner /> Uploading {waiting[0]}
            {waiting.length > 1 && ` and ${waiting.length - 1} more`}
          </p>
        )}
        {problems.map((problem) => (
          <p key={problem} className="break-words text-destructive">
            {problem}
          </p>
        ))}
      </div>
      {error && !documents && (
        <p role="alert" className="text-sm text-destructive">
          {getErrorMessage(error)}
        </p>
      )}
      {!error && !documents && <Skeleton className="h-16" />}
      <ul className="grid grid-cols-1 gap-1">
        {documents?.map((document) => (
          <DocumentItem key={document.id} document={document} />
        ))}
      </ul>
    </section>
  )
}
