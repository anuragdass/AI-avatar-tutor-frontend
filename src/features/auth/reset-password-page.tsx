import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { Link } from "react-router"
import { z } from "zod"
import { useResetPasswordMutation } from "@/api"
import { FormError } from "@/components/app/form-error"
import { SubmitButton } from "@/components/app/submit-button"
import { TextField } from "@/components/app/text-field"
import { Button } from "@/components/ui/button"
import { AuthCard } from "./auth-card"
import { IncompleteLink } from "./incomplete-link"
import { newPassword } from "./schemas"
import { useLinkToken } from "./use-link-token"

const schema = z.object({ password: newPassword })

export function ResetPasswordPage() {
  const token = useLinkToken()
  const [reset, { isSuccess, error }] = useResetPasswordMutation()
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { password: "" },
  })

  if (!token) return <IncompleteLink />
  if (isSuccess) {
    return (
      <AuthCard
        title="Your password is changed"
        description="Every device was signed out."
      >
        <Button asChild>
          <Link to="/login">Sign in</Link>
        </Button>
      </AuthCard>
    )
  }
  const submit = handleSubmit(({ password }) =>
    reset({ resetPasswordRequest: { token, password } })
  )
  return (
    <AuthCard
      title="Choose a new password"
      description="You will sign in with it from now on."
    >
      <form
        onSubmit={(event) => void submit(event)}
        className="grid gap-4"
        noValidate
      >
        <FormError error={error} />
        <TextField
          label="New password"
          type="password"
          autoComplete="new-password"
          hint="At least 12 characters."
          field={register("password")}
          error={formState.errors.password}
        />
        <SubmitButton isBusy={formState.isSubmitting}>
          Change password
        </SubmitButton>
      </form>
    </AuthCard>
  )
}
