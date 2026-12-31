import { zodResolver } from "@hookform/resolvers/zod"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { Link } from "react-router"
import { z } from "zod"
import { useRegisterMutation, useResendVerificationMutation } from "@/api"
import { getErrorCode } from "@/api/errors"
import { FormError } from "@/components/app/form-error"
import { SubmitButton } from "@/components/app/submit-button"
import { TextField } from "@/components/app/text-field"
import { AuthCard } from "./auth-card"
import { email, newPassword } from "./schemas"
import { useSignIn } from "./use-sign-in"

const schema = z.object({ email, password: newPassword })

export function RegisterPage() {
  const [createAccount] = useRegisterMutation()
  const signIn = useSignIn()
  const [error, setError] = useState<unknown>(null)
  const [unconfirmed, setUnconfirmed] = useState<string | null>(null)
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  })

  const submit = handleSubmit(async (values) => {
    try {
      await createAccount({ registerRequest: values }).unwrap()
      await signIn(values)
    } catch (failure) {
      if (getErrorCode(failure) === "email_not_verified")
        setUnconfirmed(values.email)
      else setError(failure)
    }
  })

  if (unconfirmed) return <CheckEmail email={unconfirmed} />
  return (
    <AuthCard
      title="Create an account"
      description="Study with a tutor that uses only your own files."
      footer={
        <p>
          Already have one?{" "}
          <Link
            to="/login"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </p>
      }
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
        <TextField
          label="Password"
          type="password"
          autoComplete="new-password"
          hint="At least 12 characters."
          field={register("password")}
          error={formState.errors.password}
        />
        <SubmitButton isBusy={formState.isSubmitting}>
          Create account
        </SubmitButton>
      </form>
    </AuthCard>
  )
}

function CheckEmail({ email }: { email: string }) {
  const [resend, { isLoading, isSuccess, error }] =
    useResendVerificationMutation()
  return (
    <AuthCard
      title="Check your email"
      description={`We sent a link to ${email}. Open it to finish creating your account.`}
    >
      <FormError error={error} />
      <SubmitButton
        type="button"
        variant="outline"
        isBusy={isLoading}
        disabled={isLoading || isSuccess}
        onClick={() => void resend({ emailRequest: { email } })}
      >
        {isSuccess ? "Sent again" : "Send it again"}
      </SubmitButton>
    </AuthCard>
  )
}
