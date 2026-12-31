import { zodResolver } from "@hookform/resolvers/zod"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { FormError } from "./form-error"
import { SubmitButton } from "./submit-button"
import { TextField } from "./text-field"

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter a name.")
    .max(120, "Use at most 120 characters."),
})

type FormProps = {
  title: string
  description: string
  submitLabel: string
  initialName?: string
  /** Rejects with the backend's error when it did not work. */
  onSubmit: (name: string) => Promise<unknown>
}

type Props = FormProps & {
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
}

export function NameDialog({ isOpen, onOpenChange, ...props }: Props) {
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <NameForm {...props} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

/** Apart from the dialog, so that it starts fresh each time the dialog opens. */
function NameForm(props: FormProps & { onDone: () => void }) {
  const {
    title,
    description,
    submitLabel,
    initialName = "",
    onSubmit,
    onDone,
  } = props
  const [error, setError] = useState<unknown>(null)
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: initialName },
  })

  const submit = form.handleSubmit(async ({ name }) => {
    try {
      await onSubmit(name)
      onDone()
    } catch (failure) {
      setError(failure)
    }
  })

  return (
    <form
      onSubmit={(event) => void submit(event)}
      className="grid gap-4"
      noValidate
    >
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>
      <FormError error={error} />
      <TextField
        label="Name"
        autoComplete="off"
        field={form.register("name")}
        error={form.formState.errors.name}
      />
      <DialogFooter>
        <SubmitButton isBusy={form.formState.isSubmitting}>
          {submitLabel}
        </SubmitButton>
      </DialogFooter>
    </form>
  )
}
