"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"

import { useDeleteConfirm } from "@/components/admin/delete-confirm-dialog"
import {
  draftFromItem,
  emptyMenuDraft,
  menuItemBody,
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
import { Field, FieldLabel } from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { MenuCategory, MenuItem } from "@/lib/menu-store"

export function MenuItemsEditor({
  categories,
  items,
  initialCategoryId,
}: {
  categories: MenuCategory[]
  items: MenuItem[]
  initialCategoryId: string
}) {
  const router = useRouter()
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)
  const [categoryId, setCategoryId] = useState(initialCategoryId || (categories[0]?.id ?? ""))
  const [editingItemId, setEditingItemId] = useState<string | null>(null)
  const { confirmDelete, deleteConfirmDialog } = useDeleteConfirm(pending)
  const [itemDraft, setItemDraft] = useState({
    ...emptyMenuDraft,
    categoryId: initialCategoryId || (categories[0]?.id ?? ""),
  })

  useEffect(() => {
    if (initialCategoryId) setCategoryId(initialCategoryId)
  }, [initialCategoryId])

  useEffect(() => {
    setItemDraft((current) => ({ ...current, categoryId: categoryId || current.categoryId }))
    setEditingItemId(null)
  }, [categoryId])

  const activeCategory = categories.find((category) => category.id === categoryId)
  const visibleItems = items
    .filter((item) => item.categoryId === categoryId)
    .toSorted((left, right) => left.sort - right.sort)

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

  function askDeleteItem(id: string, name: string) {
    confirmDelete({
      title: `Delete “${name}”?`,
      description: "This dish will be removed from the menu.",
      onConfirm: async () => {
        const saved = await send("DELETE", "/api/menu/items", { id })
        if (saved) setEditingItemId(null)
      },
    })
  }

  if (categories.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>No categories yet</CardTitle>
          <CardDescription>Add a menu category before you can add dishes.</CardDescription>
        </CardHeader>
        <CardFooter>
          <Button asChild>
            <Link href="/admin/menu">Go to categories</Link>
          </Button>
        </CardFooter>
      </Card>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {deleteConfirmDialog}
      {error ? <p className="text-destructive text-sm">{error}</p> : null}

      <Card>
        <CardHeader>
          <CardTitle>Category</CardTitle>
          <CardDescription>Choose which group of dishes you are editing.</CardDescription>
        </CardHeader>
        <CardContent>
          <Field>
            <FieldLabel htmlFor="items-category-filter">Show dishes in</FieldLabel>
            <Select value={categoryId || undefined} onValueChange={setCategoryId}>
              <SelectTrigger id="items-category-filter" className="w-full max-w-md">
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name.en}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Add dish</CardTitle>
          <CardDescription>
            {activeCategory
              ? `New items are added to “${activeCategory.name.en}”.`
              : "Select a category above."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <MenuDraftForm
            draft={itemDraft}
            onChange={setItemDraft}
            pending={pending}
            categories={categories}
            includeDescription
            submitLabel="Add dish"
            onSubmit={async () => {
              const saved = await send("POST", "/api/menu/items", menuItemBody(itemDraft))
              if (saved) {
                setItemDraft({
                  ...emptyMenuDraft,
                  categoryId: categoryId || (categories[0]?.id ?? ""),
                })
              }
            }}
          />
        </CardContent>
      </Card>

      <div className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-muted-foreground">
          {visibleItems.length} {visibleItems.length === 1 ? "dish" : "dishes"}
          {activeCategory ? ` in ${activeCategory.name.en}` : null}
        </h2>
        {visibleItems.length === 0 ? (
          <Card size="sm">
            <CardContent className="py-6 text-center text-muted-foreground text-sm">
              No dishes in this category yet. Use the form above to add one.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleItems.map((item) => {
              if (editingItemId === item.id) {
                return (
                  <Card key={item.id} className="sm:col-span-2 lg:col-span-3">
                    <CardHeader>
                      <CardTitle>Edit dish</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <MenuRecordEditor
                        title={item.name.en}
                        draft={draftFromItem(item)}
                        categories={categories}
                        includeDescription
                        pending={pending}
                        onSave={async (draft) => {
                          const saved = await send("PATCH", "/api/menu/items", {
                            id: item.id,
                            ...menuItemBody(draft),
                          })
                          if (saved) setEditingItemId(null)
                          return saved
                        }}
                        onCancel={() => setEditingItemId(null)}
                        onDelete={() => {
                          askDeleteItem(item.id, item.name.en)
                          return Promise.resolve(false)
                        }}
                      />
                    </CardContent>
                  </Card>
                )
              }

              return (
                <Card key={item.id} size="sm">
                  <CardHeader>
                    <CardTitle>{item.name.en}</CardTitle>
                    <CardDescription>
                      {item.description.en.trim() || "No English description"} · sort {item.sort}
                    </CardDescription>
                  </CardHeader>
                  <CardFooter className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={pending}
                      onClick={() => setEditingItemId(item.id)}
                    >
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={pending}
                      onClick={() => askDeleteItem(item.id, item.name.en)}
                    >
                      Delete
                    </Button>
                  </CardFooter>
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}