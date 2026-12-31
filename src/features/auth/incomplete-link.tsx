import { AuthCard } from "./auth-card"

export function IncompleteLink() {
  return (
    <AuthCard
      title="This link is not complete"
      description="Open the link from the email again, or copy all of it."
    />
  )
}
