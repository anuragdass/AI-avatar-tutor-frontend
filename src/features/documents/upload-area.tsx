import { UploadIcon } from "lucide-react"
import { useState } from "react"
import { cn } from "@/lib/utils"
import { EXTENSIONS } from "./files"

export function UploadArea({ onFiles }: { onFiles: (files: File[]) => void }) {
  const [isOver, setIsOver] = useState(false)
  return (
    <label
      className={cn(
        "flex cursor-pointer flex-col items-center gap-1 rounded-2xl border border-dashed border-input bg-card px-4 py-7 text-center transition-colors hover:bg-accent/50 has-focus-visible:border-ring has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
        isOver && "border-primary bg-accent"
      )}
      onDragOver={(event) => {
        event.preventDefault()
        setIsOver(true)
      }}
      onDragLeave={() => setIsOver(false)}
      onDrop={(event) => {
        event.preventDefault()
        setIsOver(false)
        onFiles([...event.dataTransfer.files])
      }}
    >
      <span
        aria-hidden
        className="mb-2 grid size-10 place-items-center rounded-full bg-accent text-accent-foreground"
      >
        <UploadIcon className="size-5" />
      </span>
      <span className="font-medium">Add files</span>
      <span className="text-sm text-muted-foreground">
        Drop them here or choose them: documents, slides, notes, audio or video
      </span>
      <input
        type="file"
        multiple
        aria-label="Upload files"
        accept={EXTENSIONS.join(",")}
        className="sr-only"
        onChange={(event) => {
          onFiles([...(event.target.files ?? [])])
          event.target.value = "" // so that the same file can be chosen again
        }}
      />
    </label>
  )
}
