import { CircleAlertIcon } from "lucide-react"
import { getErrorMessage } from "@/api/errors"
import { Alert, AlertDescription } from "@/components/ui/alert"

/** What the backend had against a form. Shows nothing without an error. */
export function FormError({ error }: { error: unknown }) {
  if (!error) return null
  return (
    <Alert variant="destructive">
      <CircleAlertIcon />
      <AlertDescription>{getErrorMessage(error)}</AlertDescription>
    </Alert>
  )
}
