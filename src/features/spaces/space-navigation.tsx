import { FolderIcon, PlusIcon } from "lucide-react"
import { NavLink, useMatch } from "react-router"
import { useListSpacesQuery } from "@/api"
import { getErrorMessage } from "@/api/errors"
import {
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  useSidebar,
} from "@/components/ui/sidebar"
import { SessionNavigation } from "@/features/sessions/session-navigation"
import { CreateSpace } from "./create-space"

export function SpaceNavigation() {
  const { data: spaces, error } = useListSpacesQuery()
  const activeId = useMatch("/spaces/:spaceId/*")?.params.spaceId
  const { setOpenMobile } = useSidebar()

  return (
    <SidebarGroup>
      <SidebarGroupLabel>Spaces</SidebarGroupLabel>
      <CreateSpace>
        {(open) => (
          <SidebarGroupAction
            aria-label="New space"
            title="New space"
            onClick={open}
          >
            <PlusIcon />
          </SidebarGroupAction>
        )}
      </CreateSpace>
      <SidebarGroupContent>
        <nav aria-label="Spaces">
          <SidebarMenu>
            {error && !spaces && (
              <li className="px-2 text-sm text-muted-foreground">
                {getErrorMessage(error)}
              </li>
            )}
            {!error && !spaces && <SidebarMenuSkeleton showIcon />}
            {spaces?.map((space) => (
              <SidebarMenuItem key={space.id}>
                <SidebarMenuButton asChild isActive={space.id === activeId}>
                  <NavLink
                    to={`/spaces/${space.id}`}
                    end
                    onClick={() => setOpenMobile(false)}
                  >
                    <FolderIcon />
                    <span className="truncate">{space.name}</span>
                  </NavLink>
                </SidebarMenuButton>
                {space.id === activeId && (
                  <SessionNavigation spaceId={space.id} />
                )}
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </nav>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}
