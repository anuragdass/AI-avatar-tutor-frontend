import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { Link } from "react-router"
import { z } from "zod"
import { useForgotPasswordMutation } from "@/api"
import { FormError } from "@/components/app/form-error"
import { SubmitButton } from "@/components/app/submit-button"
import { TextField } from "@/components/app/text-field"
import { AuthCard } from "./auth-card"
import { email } from "./schemas"

const schema = z.object({ email })

export function ForgotPasswordPage() {
  const [sendLink, { isSuccess, error }] = useForgotPasswordMutation()
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
  })
  const submit = handleSubmit((emailRequest) => sendLink({ emailRequest }))
  const signInLink = (
    <Link to="/login" className="underline-offset-4 hover:underline">
      Back to sign in
    </Link>
  )

  if (isSuccess) {
    return (
      <AuthCard
        title="Check your email"
        description="If that account exists, we sent a link to choose a new password."
        footer={signInLink}
      />
    )
  }
  return (
    <AuthCard
      title="Forgot your password?"
      description="We will email you a link to choose a new one."
      footer={signInLink}
    >
      <form
        onSubmit={(event) => void submit(event)}
        className="grid gap-4"
        noValidate
      >
        <FormError error={error} />
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          field={register("email")}
          error={formState.errors.email}
        />
        <SubmitButton isBusy={formState.isSubmitting}>Send link</SubmitButton>
      </form>
    </AuthCard>
  )
}
