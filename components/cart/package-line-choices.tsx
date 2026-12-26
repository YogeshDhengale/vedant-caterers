"use client"

import { Field, FieldLabel } from "@/components/ui/field"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { Dictionary } from "@/content/dictionaries/en"
import type { PackageSlotSelections } from "@/lib/cart"
import type { Locale } from "@/lib/i18n"
import type { MenuData } from "@/lib/menu-store"
import { localized } from "@/lib/menu-text"
import { typedSlotsForPackageCategory } from "@/lib/package-slot-options"

type PackageChoicesCopy = Dictionary["cartPage"]["packageChoices"]

export function PackageLineChoices({
  categoryId,
  locale,
  menu,
  selections,
  onChange,
  copy,
}: {
  categoryId: string
  locale: Locale
  menu: MenuData
  selections: PackageSlotSelections
  onChange: (next: PackageSlotSelections) => void
  copy: PackageChoicesCopy
}) {
  const slots = typedSlotsForPackageCategory(categoryId, menu)
  if (slots.length === 0) return null

  return (
    <div className="border-border/60 bg-muted/30 flex flex-col gap-4 rounded-lg border p-3">
      <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">{copy.heading}</p>
      {slots.map((slot) => {
        const picks = selections[slot.packageItemId] ?? []
        return (
          <div key={slot.packageItemId} className="flex flex-col gap-2">
            <p className="text-sm font-medium">{localized(slot.slotLabel, locale)}</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {Array.from({ length: slot.pickCount }, (_, index) => {
                const selectId = `${slot.packageItemId}-${index}`
                const value = picks[index] ?? ""
                const usedElsewhere = new Set(picks.filter((_, pickIndex) => pickIndex !== index))
                return (
                  <Field key={selectId}>
                    <FieldLabel htmlFor={selectId} className="text-muted-foreground text-xs font-normal">
                      {copy.choiceLabel.replace("{n}", String(index + 1))}
                    </FieldLabel>
                    <Select
                      value={value || undefined}
                      onValueChange={(next) => {
                        const updated = Array.from({ length: slot.pickCount }, (_, pickIndex) => picks[pickIndex] ?? "")
                        updated[index] = next
                        onChange({
                          ...selections,
                          [slot.packageItemId]: updated,
                        })
                      }}
                    >
                      <SelectTrigger id={selectId} className="w-full">
                        <SelectValue placeholder={copy.placeholder} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {slot.options.map((option) => (
                            <SelectItem
                              key={option.id}
                              value={option.id}
                              disabled={usedElsewhere.has(option.id)}
                            >
                              {localized(option.name, locale)}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}