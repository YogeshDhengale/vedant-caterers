import { Suspense } from "react"

import { MenuCategoriesEditor } from "@/components/admin/menu-categories-editor"
import { readMenu } from "@/lib/menu-store"

export default function AdminMenuCategoriesPage() {
  return (
    <Suspense fallback={<AdminLoading message="Loading categories…" />}>
      <AdminMenuCategoriesContent />
    </Suspense>
  )
}

async function AdminMenuCategoriesContent() {
  const menu = await readMenu()
  return <MenuCategoriesEditor categories={menu.categories} items={menu.items} />
}

function AdminLoading({ message }: { message: string }) {
  return <p className="text-muted-foreground text-sm">{message}</p>
}