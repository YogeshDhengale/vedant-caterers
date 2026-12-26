import type { AdminNavId } from "@/components/admin/admin-shell"

export type AdminPageMeta = {
  active: AdminNavId
  title: string
  description: string
}

const adminRoutes: Array<{ path: string; meta: AdminPageMeta }> = [
  {
    path: "/admin/menu/items",
    meta: {
      active: "menu-items",
      title: "Menu dishes",
      description: "Add and edit individual items within a category.",
    },
  },
  {
    path: "/admin/menu",
    meta: {
      active: "menu-categories",
      title: "Menu categories",
      description: "Create and organize the groups shown on the public menu.",
    },
  },
  {
    path: "/admin/gallery",
    meta: {
      active: "gallery",
      title: "Gallery",
      description: "Manage gallery categories and upload photos.",
    },
  },
  {
    path: "/admin/testimonials",
    meta: {
      active: "testimonials",
      title: "Testimonials",
      description: "Edit quotes and attribution for the home page.",
    },
  },
  {
    path: "/admin",
    meta: {
      active: "overview",
      title: "Overview",
      description: "Pick a section from the sidebar or open a card below.",
    },
  },
]

const fallbackMeta: AdminPageMeta = {
  active: "overview",
  title: "Site admin",
  description: "Manage menu, gallery, and testimonials.",
}

export function resolveAdminPageMeta(pathname: string): AdminPageMeta {
  const normalized = pathname.replace(/\/$/, "") || "/admin"
  for (const route of adminRoutes) {
    if (normalized === route.path) {
      return route.meta
    }
  }
  return fallbackMeta
}