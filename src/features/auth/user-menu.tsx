import {
  ChevronsUpDownIcon,
  LogOutIcon,
  MonitorIcon,
  MoonIcon,
  SunIcon,
  UserXIcon,
} from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { useGetMeQuery, useLogOutMutation } from "@/api"
import { getErrorMessage } from "@/api/errors"
import { useTheme } from "@/components/theme-provider"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { DeleteAccountDialog } from "./delete-account-dialog"
import { useLeave } from "./use-leave"

const THEMES = [
  { value: "light", label: "Light", Icon: SunIcon },
  { value: "dark", label: "Dark", Icon: MoonIcon },
  { value: "system", label: "Same as device", Icon: MonitorIcon },
] as const

export function UserMenu() {
  const { data: user } = useGetMeQuery()
  const [logOut] = useLogOutMutation()
  const { theme, setTheme } = useTheme()
  const [isDeleting, setIsDeleting] = useState(false)
  const leave = useLeave()

  async function signOut() {
    try {
      await logOut().unwrap()
      await leave()
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton className="h-11 gap-2.5 rounded-lg px-1.5">
              <span
                aria-hidden
                className="grid size-8 shrink-0 place-items-center rounded-full bg-primary font-heading text-sm font-semibold text-primary-foreground uppercase"
              >
                {user?.email[0]}
              </span>
              <span className="font-medium">Account</span>
              <ChevronsUpDownIcon className="ml-auto text-muted-foreground" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            side="top"
            className="w-(--radix-dropdown-menu-trigger-width)"
          >
            <DropdownMenuLabel className="font-normal">
              <span className="block">Signed in as</span>
              <span className="block truncate font-medium text-foreground">
                {user?.email}
              </span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Appearance</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={theme}
              onValueChange={(value) => setTheme(value as typeof theme)}
            >
              {THEMES.map(({ value, label, Icon }) => (
                <DropdownMenuRadioItem key={value} value={value}>
                  <Icon /> {label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => void signOut()}>
              <LogOutIcon /> Sign out
            </DropdownMenuItem>
            <DropdownMenuItem
              variant="destructive"
              onSelect={() => setIsDeleting(true)}
            >
              <UserXIcon /> Delete account
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
      <DeleteAccountDialog isOpen={isDeleting} onOpenChange={setIsDeleting} />
    </SidebarMenu>
  )
}
