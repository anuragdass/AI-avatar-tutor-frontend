import type { CSSProperties } from "react"
import { Link, Outlet } from "react-router"
import {
  Sidebar,
  SidebarContent,
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { Logo } from "@/components/app/logo"
import { UserMenu } from "@/features/auth/user-menu"
import { SpaceNavigation } from "@/features/spaces/space-navigation"

export function AppLayout() {
  return (
    <SidebarProvider style={{ "--sidebar-width": "18rem" } as CSSProperties}>
      <Sidebar>
        <header className="px-5 pt-4.5 pb-3">
          <Link to="/" className="inline-block rounded-lg">
            <Logo />
          </Link>
        </header>
        <SidebarContent>
          <SpaceNavigation />
        </SidebarContent>
        <footer className="border-t p-3">
          <UserMenu />
        </footer>
      </Sidebar>
      <SidebarInset className="h-svh min-w-0 overflow-hidden">
        <SidebarTrigger className="absolute top-3 left-3 z-10 size-9 md:hidden" />
        <Outlet />
      </SidebarInset>
    </SidebarProvider>
  )
}
