import type { Metadata } from "next"
import { Suspense } from "react"

import { AdminAuthenticatedShell } from "@/components/admin/admin-authenticated-shell"
import { TooltipProvider } from "@/components/ui/tooltip"

import "../globals.css"

export const metadata: Metadata = {
  title: "Site admin | Vedant Caterers",
  robots: { index: false, follow: false },
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="bg-background text-foreground min-h-full">
        <TooltipProvider>
          <Suspense fallback={<p className="text-muted-foreground px-4 py-10 text-sm">Loading admin…</p>}>
            <AdminAuthenticatedShell>{children}</AdminAuthenticatedShell>
          </Suspense>
        </TooltipProvider>
      </body>
    </html>
  )
}