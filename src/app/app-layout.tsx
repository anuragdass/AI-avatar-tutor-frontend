import { Link, Outlet } from "react-router"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { UserMenu } from "@/features/auth/user-menu"
import { SpaceNavigation } from "@/features/spaces/space-navigation"

export function AppLayout() {
  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader className="px-4 pt-4">
          <Link
            to="/"
            className="font-heading text-lg font-semibold tracking-tight"
          >
            Tutor
          </Link>
        </SidebarHeader>
        <SidebarContent>
          <SpaceNavigation />
        </SidebarContent>
        <SidebarFooter>
          <UserMenu />
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="h-svh min-w-0 overflow-hidden">
        <SidebarTrigger className="absolute top-3 left-3 z-10 size-9 md:hidden" />
        <Outlet />
      </SidebarInset>
    </SidebarProvider>
  )
}
