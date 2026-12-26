"use client"

import Link from "next/link"
import {
  ImagesIcon,
  LayoutDashboardIcon,
  ListIcon,
  MessageSquareQuoteIcon,
  UtensilsCrossedIcon,
} from "lucide-react"

import { AdminSignOutButton } from "@/components/admin/admin-sign-out-button"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@/components/ui/sidebar"

export type AdminNavId =
  | "overview"
  | "menu-categories"
  | "menu-items"
  | "gallery"
  | "testimonials"

const navItems: Array<{
  id: AdminNavId
  href: string
  label: string
  icon: typeof LayoutDashboardIcon
}> = [
  { id: "overview", href: "/admin", label: "Overview", icon: LayoutDashboardIcon },
  { id: "menu-categories", href: "/admin/menu", label: "Categories", icon: UtensilsCrossedIcon },
  { id: "menu-items", href: "/admin/menu/items", label: "Dishes", icon: ListIcon },
  { id: "gallery", href: "/admin/gallery", label: "Gallery", icon: ImagesIcon },
  {
    id: "testimonials",
    href: "/admin/testimonials",
    label: "Testimonials",
    icon: MessageSquareQuoteIcon,
  },
]

export function AdminShell({
  active,
  title,
  description,
  children,
}: {
  active: AdminNavId
  title: string
  description?: string
  children: React.ReactNode
}) {
  return (
    <SidebarProvider>
      <Sidebar collapsible="icon" variant="inset">
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton size="lg" asChild>
                <Link href="/admin">
                  <span className="flex size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                    <UtensilsCrossedIcon />
                  </span>
                  <span className="flex flex-col gap-0.5 leading-none">
                    <span className="font-medium">Vedant Caterers</span>
                    <span className="text-xs text-muted-foreground">Site admin</span>
                  </span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Content</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {navItems.map((item) => (
                  <SidebarMenuItem key={item.id}>
                    <SidebarMenuButton asChild isActive={active === item.id} tooltip={item.label}>
                      <Link href={item.href}>
                        <item.icon />
                        <span>{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip="Public menu">
                <Link href="/en/menu">View public menu</Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>
      <SidebarInset>
        <header className="flex shrink-0 flex-col gap-3 border-b px-4 py-4 md:px-6">
          <div className="flex items-center gap-2">
            <SidebarTrigger />
            <Separator orientation="vertical" className="mr-1 hidden h-4 md:block" />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <h1 className="font-heading truncate text-2xl font-normal">{title}</h1>
              {description ? (
                <p className="text-muted-foreground text-sm">{description}</p>
              ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button asChild variant="outline" size="sm" className="hidden sm:inline-flex">
                <Link href="/en/menu">View menu</Link>
              </Button>
              <AdminSignOutButton />
            </div>
          </div>
        </header>
        <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  )
}