"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { ChevronsUpDown, Eye, EyeOff, ListChecks, LogOut, Moon, Store, Sun, UserRound } from "lucide-react"
import { useTheme } from "next-themes"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
} from "aperia-ds5"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "aperia-ds5"
import { CURRENT_USER } from "@/lib/data"
import { useTitan } from "@/lib/store"
import { Avatar, AvatarFallback } from "aperia-ds5"
import { initials } from "aperia-ds5/format"
import { avatarColors } from "@/lib/avatar-colors"
import { sectionOf } from "@/lib/routes"

/** The Aperia Risk logo with "on the Ask Nanci platform" under it, one 146×32 artwork from the Figma logo component
 *  (Logo-AperiaRisk, Type=Risk W), level with the sidebar trigger beside it. */
function AppLogo() {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/brand/aperia-risk.svg" alt="Aperia Risk on the Ask Nanci platform" className="h-8 w-auto" />
}

const NAV = [
  { href: "/queues", label: "Queues", icon: ListChecks },
  { href: "/merchants", label: "Alerted Merchants", icon: Store },
]

/**
 * Stands in for the user's VisionWeb role, which decides whether account numbers show in full or masked (the doc's
 * change requests): the demo switches between the two from here, to show both (owner, 2026-12-21). One item that names
 * the other state, as the theme item does, and the menu stays open.
 */
function AccountNumbersItem() {
  const { fullAccountNumbers, setFullAccountNumbers } = useTitan()
  return (
    <DropdownMenuItem
      onSelect={(event) => {
        event.preventDefault()
        setFullAccountNumbers(!fullAccountNumbers)
      }}
    >
      {fullAccountNumbers ? <EyeOff /> : <Eye />}
      {fullAccountNumbers ? "Mask Account Numbers" : "Show Full Account Numbers"}
    </DropdownMenuItem>
  )
}

/**
 * The account menu's theme item, as ds5's account-menu recipe has it: one item that switches to the other theme, "Dark
 * Theme" in Light and "Light Theme" in Dark. Light and Dark only, no System. The menu stays open, so users see the change.
 * The label is read from the html class by CSS, so it renders the same on the server.
 */
function ThemeItem() {
  const { resolvedTheme, setTheme } = useTheme()
  return (
    <DropdownMenuItem
      onSelect={(event) => {
        event.preventDefault()
        setTheme(resolvedTheme === "dark" ? "light" : "dark")
      }}
    >
      <Moon className="dark:hidden" />
      <Sun className="hidden dark:block" />
      <span className="dark:hidden">Dark Theme</span>
      <span className="hidden dark:inline">Light Theme</span>
    </DropdownMenuItem>
  )
}

export function AppSidebar() {
  const pathname = usePathname()

  return (
    <Sidebar
      variant="inset"
      collapsible="icon"
      className="inset-shadow-none group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4)))]"
    >
      {/* The library's header recipe: the logo, which leads home, then the sidebar's trigger. On the rail only the
          trigger shows. */}
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem className="flex items-center">
            {/* The header's row is 40px (a 48px band), so the 32px logo has room around it, as the Sidebar spec sets. */}
            <SidebarMenuButton asChild className="h-10 hover:bg-transparent active:bg-transparent">
              <Link href="/queues">
                <AppLogo />
              </Link>
            </SidebarMenuButton>
            <SidebarTrigger />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      {/* The parts as built: the first entry sits 12px under the header, entries 32px (40px on touch). */}
      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            {NAV.map((item) => {
              // The section the page sits under, by its address: a merchant opened from a queue stays under Queues.
              const active = sectionOf(pathname) === item.href
              return (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    asChild
                    isActive={active}
                    tooltip={item.label}
                  >
                    <Link href={item.href}>
                      <item.icon />
                      <span>{item.label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )
            })}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                {/* Collapsed, the button is the nav buttons' size (32px) and the avatar fills it, so it sits on their
                    centre line. A temporary fix: raised with aperia-ds5, whose collapsed account button is left to apps. */}
                <SidebarMenuButton
                  size="lg"
                  className="data-[state=open]:bg-sidebar-accent group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0!"
                >
                  <Avatar colors={avatarColors(CURRENT_USER.name)}>
                    <AvatarFallback>{initials(CURRENT_USER.name)}</AvatarFallback>
                  </Avatar>
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-left group-data-[collapsible=icon]:hidden">
                    <span className="truncate text-sm leading-none font-semibold">{CURRENT_USER.name}</span>
                    <span className="truncate text-xs leading-none">{CURRENT_USER.email}</span>
                  </div>
                  <ChevronsUpDown className="ml-auto group-data-[collapsible=icon]:hidden" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="start" className="w-(--radix-dropdown-menu-trigger-width) min-w-56">
                <DropdownMenuLabel className="font-normal">
                  <div className="text-sm font-medium">{CURRENT_USER.name}</div>
                  <div className="text-muted-foreground text-xs">{CURRENT_USER.email}</div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {/* The app's items and the theme, then Log Out on its own, as ds5's account-menu recipe groups them. */}
                <DropdownMenuGroup>
                  <DropdownMenuItem>
                    <UserRound /> Account
                  </DropdownMenuItem>
                  <ThemeItem />
                  <AccountNumbersItem />
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem>
                    <LogOut /> Log Out
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
