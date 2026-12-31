import type { ReactNode } from "react"
import { Navigate, useLocation } from "react-router"
import { useGetMeQuery } from "@/api"
import { getErrorMessage, hasStatus } from "@/api/errors"
import { FullPageSpinner } from "@/components/app/full-page-spinner"
import { Problem } from "@/components/app/problem"

export function RequireUser({ children }: { children: ReactNode }) {
  const { data: user, error, refetch } = useGetMeQuery()
  const location = useLocation()

  if (hasStatus(error, 401)) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  if (user) return children // also while a later check fails, for example without a connection
  if (!error) return <FullPageSpinner />
  return (
    <main className="grid min-h-svh place-items-center">
      <Problem
        title="No connection"
        text={getErrorMessage(error)}
        onRetry={() => void refetch()}
      />
    </main>
  )
}
