"use client"

import { usePathname } from "next/navigation"

import { AdminShell } from "@/components/admin/admin-shell"
import { resolveAdminPageMeta } from "@/lib/admin-page-meta"

export function AdminSidebarLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { active, title, description } = resolveAdminPageMeta(pathname)

  return (
    <AdminShell active={active} title={title} description={description}>
      {children}
    </AdminShell>
  )
}