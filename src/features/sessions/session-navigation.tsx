import { NavLink, useMatch } from "react-router"
import { useListSessionsQuery } from "@/api"
import {
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { getTitle } from "./title"

export function SessionNavigation({ spaceId }: { spaceId: string }) {
  const { data: sessions } = useListSessionsQuery({ spaceId })
  const activeId = useMatch("/spaces/:spaceId/sessions/:sessionId")?.params
    .sessionId
  const { setOpenMobile } = useSidebar()
  if (!sessions?.length) return null
  return (
    <SidebarMenuSub>
      {sessions.map((session) => (
        <SidebarMenuSubItem key={session.id}>
          <SidebarMenuSubButton asChild isActive={session.id === activeId}>
            <NavLink
              to={`/spaces/${spaceId}/sessions/${session.id}`}
              onClick={() => setOpenMobile(false)}
            >
              <span className="truncate">{getTitle(session)}</span>
            </NavLink>
          </SidebarMenuSubButton>
        </SidebarMenuSubItem>
      ))}
    </SidebarMenuSub>
  )
}
