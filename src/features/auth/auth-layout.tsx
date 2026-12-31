import { Outlet } from "react-router"

export function AuthLayout() {
  return (
    <main className="grid min-h-svh place-items-center bg-muted/40 p-4">
      <div className="grid w-full max-w-sm gap-6">
        <p className="text-center font-heading text-xl font-semibold tracking-tight">
          Tutor
        </p>
        <Outlet />
      </div>
    </main>
  )
}
