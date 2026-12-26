"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { ArrowRightIcon } from "lucide-react"

import { useDeleteConfirm } from "@/components/admin/delete-confirm-dialog"
import {
  categoryNames,
  draftFromCategory,
  emptyMenuDraft,
  MenuDraftForm,
  MenuRecordEditor,
} from "@/components/admin/menu-form"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { MenuCategory, MenuItem } from "@/lib/menu-store"

export function MenuCategoriesEditor({
  categories,
  items,
}: {
  categories: MenuCategory[]
  items: MenuItem[]
}) {
  const router = useRouter()
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)
  const [categoryDraft, setCategoryDraft] = useState(emptyMenuDraft)
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null)
  const { confirmDelete, deleteConfirmDialog } = useDeleteConfirm(pending)

  const dishCountByCategory = new Map<string, number>()
  for (const item of items) {
    dishCountByCategory.set(item.categoryId, (dishCountByCategory.get(item.categoryId) ?? 0) + 1)
  }

  async function send(method: string, url: string, body: unknown) {
    setPending(true)
    setError("")
    const response = await fetch(url, {
      method,
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    })
    const result = (await response.json()) as { ok: boolean; errors?: string[] }
    setPending(false)
    if (!result.ok) {
      setError(result.errors?.[0] ?? "Could not save.")
      return false
    }
    router.refresh()
    return true
  }

  async function removeCategory(id: string) {
    const removed = await send("DELETE", "/api/menu/categories", { id })
    if (removed && editingCategoryId === id) setEditingCategoryId(null)
    return removed
  }

  function askDeleteCategory(id: string, name: string) {
    confirmDelete({
      title: `Delete “${name}”?`,
      description: "This category and all dishes inside it will be permanently removed.",
      onConfirm: () => removeCategory(id),
    })
  }

  return (
    <div className="flex flex-col gap-6">
      {deleteConfirmDialog}
      {error ? <p className="text-destructive text-sm">{error}</p> : null}

      <Card>
        <CardHeader>
          <CardTitle>Add category</CardTitle>
          <CardDescription>
            Categories group dishes on the public menu. Create one, then open Dishes to add items.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <MenuDraftForm
            draft={categoryDraft}
            onChange={setCategoryDraft}
            pending={pending}
            submitLabel="Add category"
            onSubmit={async () => {
              const saved = await send("POST", "/api/menu/categories", categoryNames(categoryDraft))
              if (saved) setCategoryDraft(emptyMenuDraft)
            }}
          />
        </CardContent>
      </Card>

      <div className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-muted-foreground">
          {categories.length} {categories.length === 1 ? "category" : "categories"}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {categories.map((category) => {
            const dishCount = dishCountByCategory.get(category.id) ?? 0
            if (editingCategoryId === category.id) {
              return (
                <Card key={category.id} className="sm:col-span-2 xl:col-span-3">
                  <CardHeader>
                    <CardTitle>Edit category</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <MenuRecordEditor
                      title={category.name.en}
                      draft={draftFromCategory(category)}
                      pending={pending}
                      onSave={async (draft) => {
                        const saved = await send("PATCH", "/api/menu/categories", {
                          id: category.id,
                          ...categoryNames(draft),
                          sort: draft.sort,
                        })
                        if (saved) setEditingCategoryId(null)
                        return saved
                      }}
                      onCancel={() => setEditingCategoryId(null)}
                      onDelete={() => {
                        askDeleteCategory(category.id, category.name.en)
                        return Promise.resolve(false)
                      }}
                    />
                  </CardContent>
                </Card>
              )
            }

            return (
              <Card key={category.id} size="sm">
                <CardHeader>
                  <CardTitle>{category.name.en}</CardTitle>
                  <CardDescription>
                    {dishCount} {dishCount === 1 ? "dish" : "dishes"} · sort {category.sort}
                  </CardDescription>
                </CardHeader>
                <CardFooter className="flex flex-wrap gap-2">
                  <Button asChild variant="secondary" size="sm">
                    <Link href={`/admin/menu/items?category=${category.id}`}>
                      Manage dishes
                      <ArrowRightIcon data-icon="inline-end" />
                    </Link>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={pending}
                    onClick={() => setEditingCategoryId(category.id)}
                  >
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={pending}
                    onClick={() => askDeleteCategory(category.id, category.name.en)}
                  >
                    Delete
                  </Button>
                </CardFooter>
              </Card>
            )
          })}
        </div>
      </div>
    </div>
  )
}