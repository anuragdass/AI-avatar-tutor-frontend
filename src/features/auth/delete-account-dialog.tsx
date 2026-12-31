import { zodResolver } from "@hookform/resolvers/zod"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { useDeleteAccountMutation } from "@/api"
import { FormError } from "@/components/app/form-error"
import { SubmitButton } from "@/components/app/submit-button"
import { TextField } from "@/components/app/text-field"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { password } from "./schemas"
import { useLeave } from "./use-leave"

const schema = z.object({ password })

type Props = { isOpen: boolean; onOpenChange: (isOpen: boolean) => void }

export function DeleteAccountDialog(props: Props) {
  return (
    <Dialog open={props.isOpen} onOpenChange={props.onOpenChange}>
      <DialogContent>
        <DeleteAccountForm />
      </DialogContent>
    </Dialog>
  )
}

function DeleteAccountForm() {
  const [deleteAccount] = useDeleteAccountMutation()
  const leave = useLeave()
  const [error, setError] = useState<unknown>(null)
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { password: "" },
  })
  const submit = handleSubmit(async (passwordRequest) => {
    try {
      await deleteAccount({ passwordRequest }).unwrap()
      await leave()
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
        <DialogTitle>Delete your account?</DialogTitle>
        <DialogDescription>
          All your spaces, files and sessions are deleted with it. This cannot
          be undone.
        </DialogDescription>
      </DialogHeader>
      <FormError error={error} />
      <TextField
        label="Password"
        type="password"
        autoComplete="current-password"
        field={register("password")}
        error={formState.errors.password}
      />
      <DialogFooter>
        <SubmitButton variant="destructive" isBusy={formState.isSubmitting}>
          Delete everything
        </SubmitButton>
      </DialogFooter>
    </form>
  )
}
