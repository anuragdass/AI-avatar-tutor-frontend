import { Link } from "react-router"
import { Problem } from "@/components/app/problem"
import { Button } from "@/components/ui/button"

/** Shown when a page breaks, or when its code cannot be loaded. */
export function ErrorPage() {
  return (
    <main className="grid min-h-svh place-items-center">
      <Problem
        title="Something went wrong"
        text="Reload the page to try again."
        onRetry={() => window.location.reload()}
      />
    </main>
  )
}

export function NotFoundPage() {
  return (
    <Problem title="Nothing here" text="This page does not exist.">
      <Button asChild variant="outline">
        <Link to="/">Go to your spaces</Link>
      </Button>
    </Problem>
  )
}
