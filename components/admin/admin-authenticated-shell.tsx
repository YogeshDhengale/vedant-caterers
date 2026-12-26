import { AdminLogin } from "@/components/admin/admin-login"
import { AdminSidebarLayout } from "@/components/admin/admin-sidebar-layout"
import { adminConfigured, isAdmin } from "@/lib/admin-session"

export async function AdminAuthenticatedShell({ children }: { children: React.ReactNode }) {
  if (!(await isAdmin())) {
    return <AdminLogin configured={adminConfigured()} />
  }

  return <AdminSidebarLayout>{children}</AdminSidebarLayout>
}