import { useState } from "react"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { FormError } from "./form-error"
import { SubmitButton } from "./submit-button"

type Props = {
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  name: string
  consequence: string
  /** Rejects with the backend's error when it did not work. */
  onDelete: () => Promise<unknown>
}

export function ConfirmDelete({
  isOpen,
  onOpenChange,
  name,
  consequence,
  onDelete,
}: Props) {
  const [isBusy, setIsBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)

  async function confirm() {
    setIsBusy(true)
    setError(null)
    try {
      await onDelete()
      onOpenChange(false)
    } catch (failure) {
      setError(failure)
    }
    setIsBusy(false)
  }

  return (
    <AlertDialog open={isOpen} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="break-words">
            Delete “{name}”?
          </AlertDialogTitle>
          <AlertDialogDescription>
            {consequence} This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <FormError error={error} />
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <SubmitButton
            type="button"
            variant="destructive"
            isBusy={isBusy}
            onClick={() => void confirm()}
          >
            Delete
          </SubmitButton>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
