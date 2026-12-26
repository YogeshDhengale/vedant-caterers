import { Suspense } from "react"

import { MenuItemsEditor } from "@/components/admin/menu-items-editor"
import { readMenu } from "@/lib/menu-store"

type PageProps = {
  searchParams: Promise<{ category?: string }>
}

export default function AdminMenuItemsPage(props: PageProps) {
  return (
    <Suspense fallback={<AdminLoading message="Loading dishes…" />}>
      <AdminMenuItemsContent searchParams={props.searchParams} />
    </Suspense>
  )
}

async function AdminMenuItemsContent({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const [menu, params] = await Promise.all([readMenu(), searchParams])
  const categoryParam = params.category?.trim()
  const initialCategoryId =
    categoryParam && menu.categories.some((category) => category.id === categoryParam)
      ? categoryParam
      : (menu.categories[0]?.id ?? "")

  return (
    <MenuItemsEditor
      categories={menu.categories}
      items={menu.items}
      initialCategoryId={initialCategoryId}
    />
  )
}

function AdminLoading({ message }: { message: string }) {
  return <p className="text-muted-foreground text-sm">{message}</p>
}