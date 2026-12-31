import { zodResolver } from "@hookform/resolvers/zod"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { Link } from "react-router"
import { z } from "zod"
import { FormError } from "@/components/app/form-error"
import { SubmitButton } from "@/components/app/submit-button"
import { TextField } from "@/components/app/text-field"
import { AuthCard } from "./auth-card"
import { email, password } from "./schemas"
import { useSignIn } from "./use-sign-in"

const schema = z.object({ email, password })

export function LoginPage() {
  const signIn = useSignIn()
  const [error, setError] = useState<unknown>(null)
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  })
  const submit = handleSubmit((values) => signIn(values).catch(setError))

  return (
    <AuthCard
      title="Sign in"
      description="Continue where you stopped."
      footer={
        <p>
          New here?{" "}
          <Link
            to="/register"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Create an account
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
          autoComplete="current-password"
          field={register("password")}
          error={formState.errors.password}
        />
        <SubmitButton isBusy={formState.isSubmitting}>Sign in</SubmitButton>
      </form>
      <Link
        to="/forgot-password"
        className="text-center text-sm text-muted-foreground underline-offset-4 hover:underline"
      >
        Forgot your password?
      </Link>
    </AuthCard>
  )
}
