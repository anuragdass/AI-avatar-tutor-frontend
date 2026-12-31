import { Link } from "react-router"
import { useVerifyEmailMutation } from "@/api"
import { FormError } from "@/components/app/form-error"
import { SubmitButton } from "@/components/app/submit-button"
import { Button } from "@/components/ui/button"
import { AuthCard } from "./auth-card"
import { IncompleteLink } from "./incomplete-link"
import { useLinkToken } from "./use-link-token"

export function VerifyEmailPage() {
  const token = useLinkToken()
  const [verify, { isLoading, isSuccess, error }] = useVerifyEmailMutation()

  if (!token) return <IncompleteLink />
  if (isSuccess) {
    return (
      <AuthCard
        title="Your email is confirmed"
        description="You can sign in now."
      >
        <Button asChild>
          <Link to="/login">Sign in</Link>
        </Button>
      </AuthCard>
    )
  }
  // A button, because some email programs open every link to check it, and a link works once.
  return (
    <AuthCard
      title="Confirm your email"
      description="One click, and your account is ready."
    >
      <FormError error={error} />
      <SubmitButton
        type="button"
        isBusy={isLoading}
        onClick={() => void verify({ tokenRequest: { token } })}
      >
        Confirm my email
      </SubmitButton>
    </AuthCard>
  )
}
