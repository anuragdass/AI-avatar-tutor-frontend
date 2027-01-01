import { Outlet } from "react-router"
import { Logo } from "@/components/app/logo"
import { Orb } from "@/features/voice/orb"

export function AuthLayout() {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <main className="flex flex-col p-6 md:p-10">
        <Logo />
        <div className="m-auto w-full max-w-sm py-10">
          <Outlet />
        </div>
      </main>
      <aside className="dark relative m-3 hidden flex-col items-center justify-center overflow-hidden rounded-3xl bg-[radial-gradient(ellipse_at_50%_40%,oklch(0.3_0.045_185),oklch(0.17_0.02_190)_70%)] p-12 text-center lg:flex">
        <Orb phase="speaking" className="w-full max-w-md" />
        <p className="max-w-md font-heading text-4xl leading-tight font-semibold tracking-tight text-balance">
          Your notes, explained out loud.
        </p>
        <p className="mt-4 max-w-sm text-balance text-muted-foreground">
          Upload what you study. Then ask, interrupt and go deeper, as you would
          with a real tutor.
        </p>
      </aside>
    </div>
  )
}
