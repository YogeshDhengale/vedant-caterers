"use client"

import { useId, useState } from "react"

import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { MenuCategory, MenuItem } from "@/lib/menu-store"

export type MenuDraft = {
  nameEn: string
  nameHi: string
  nameMr: string
  descriptionEn: string
  descriptionHi: string
  descriptionMr: string
  categoryId: string
  sort: string
}

export const emptyMenuDraft: MenuDraft = {
  nameEn: "",
  nameHi: "",
  nameMr: "",
  descriptionEn: "",
  descriptionHi: "",
  descriptionMr: "",
  categoryId: "",
  sort: "",
}

export function categoryNames(draft: MenuDraft) {
  return {
    nameEn: draft.nameEn,
    nameHi: draft.nameHi,
    nameMr: draft.nameMr,
    sort: draft.sort,
  }
}

export function menuItemBody(draft: MenuDraft) {
  return {
    ...categoryNames(draft),
    categoryId: draft.categoryId,
    descriptionEn: draft.descriptionEn,
    descriptionHi: draft.descriptionHi,
    descriptionMr: draft.descriptionMr,
  }
}

export function draftFromCategory(category: MenuCategory): MenuDraft {
  return {
    ...emptyMenuDraft,
    nameEn: category.name.en,
    nameHi: category.name.hi,
    nameMr: category.name.mr,
    sort: String(category.sort),
  }
}

export function draftFromItem(item: MenuItem): MenuDraft {
  return {
    nameEn: item.name.en,
    nameHi: item.name.hi,
    nameMr: item.name.mr,
    descriptionEn: item.description.en,
    descriptionHi: item.description.hi,
    descriptionMr: item.description.mr,
    categoryId: item.categoryId,
    sort: String(item.sort),
  }
}

export function MenuDraftForm({
  draft,
  onChange,
  onSubmit,
  pending,
  submitLabel,
  categories,
  includeDescription = false,
}: {
  draft: MenuDraft
  onChange: (draft: MenuDraft) => void
  onSubmit: () => Promise<void>
  pending: boolean
  submitLabel: string
  categories?: MenuCategory[]
  includeDescription?: boolean
}) {
  return (
    <form
      className="border-border flex flex-col gap-3 rounded-xl border bg-muted/30 p-4"
      onSubmit={(event) => {
        event.preventDefault()
        void onSubmit()
      }}
    >
      <MenuFields
        draft={draft}
        onChange={onChange}
        categories={categories}
        includeDescription={includeDescription}
        disabled={pending}
      />
      <Button type="submit" disabled={pending} className="self-start">
        {submitLabel}
      </Button>
    </form>
  )
}

export function MenuRecordEditor({
  title,
  draft,
  categories,
  includeDescription = false,
  pending,
  onSave,
  onDelete,
  onCancel,
}: {
  title: string
  draft: MenuDraft
  categories?: MenuCategory[]
  includeDescription?: boolean
  pending: boolean
  onSave: (draft: MenuDraft) => Promise<boolean>
  onDelete?: () => Promise<boolean>
  onCancel?: () => void
}) {
  const [value, setValue] = useState(draft)

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        void onSave(value)
      }}
    >
      <p className="text-sm font-medium">{title}</p>
      <MenuFields
        draft={value}
        onChange={setValue}
        categories={categories}
        includeDescription={includeDescription}
        disabled={pending}
      />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          Save
        </Button>
        {onCancel ? (
          <Button type="button" variant="outline" disabled={pending} onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
        {onDelete ? (
          <Button type="button" variant="outline" disabled={pending} onClick={() => void onDelete()}>
            Delete
          </Button>
        ) : null}
      </div>
    </form>
  )
}

function MenuFields({
  draft,
  onChange,
  categories,
  includeDescription,
  disabled,
}: {
  draft: MenuDraft
  onChange: (draft: MenuDraft) => void
  categories?: MenuCategory[]
  includeDescription: boolean
  disabled: boolean
}) {
  const categoryFieldId = useId()

  function set(key: keyof MenuDraft, value: string) {
    onChange({ ...draft, [key]: value })
  }

  return (
    <FieldGroup className="md:grid md:grid-cols-3">
      {categories ? (
        <Field className="md:col-span-3" data-disabled={disabled || undefined}>
          <FieldLabel htmlFor={categoryFieldId}>Category</FieldLabel>
          <Select
            value={draft.categoryId || undefined}
            onValueChange={(value) => set("categoryId", value)}
            disabled={disabled}
          >
            <SelectTrigger id={categoryFieldId} className="w-full">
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
      ) : null}
      <TextField
        label="English name"
        value={draft.nameEn}
        onChange={(value) => set("nameEn", value)}
        required
        disabled={disabled}
      />
      <TextField label="Hindi name" value={draft.nameHi} onChange={(value) => set("nameHi", value)} disabled={disabled} />
      <TextField
        label="Marathi name"
        value={draft.nameMr}
        onChange={(value) => set("nameMr", value)}
        disabled={disabled}
      />
      {includeDescription ? (
        <>
          <TextField
            label="English description"
            value={draft.descriptionEn}
            onChange={(value) => set("descriptionEn", value)}
            disabled={disabled}
          />
          <TextField
            label="Hindi description"
            value={draft.descriptionHi}
            onChange={(value) => set("descriptionHi", value)}
            disabled={disabled}
          />
          <TextField
            label="Marathi description"
            value={draft.descriptionMr}
            onChange={(value) => set("descriptionMr", value)}
            disabled={disabled}
          />
        </>
      ) : null}
      <TextField label="Sort" value={draft.sort} onChange={(value) => set("sort", value)} disabled={disabled} />
    </FieldGroup>
  )
}

function TextField({
  label,
  value,
  onChange,
  required = false,
  disabled = false,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  required?: boolean
  disabled?: boolean
}) {
  const id = useId()

  return (
    <Field data-disabled={disabled || undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        value={value}
        required={required}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      />
    </Field>
  )
}