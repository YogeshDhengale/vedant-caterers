import type { CartLine, PackageSlotSelections } from "@/lib/cart"
import type { MenuData } from "@/lib/menu-store"
import { localized } from "@/lib/menu-text"
import type { Locale } from "@/lib/i18n"
import {
  packageCategoryIdFromKey,
  resolvePackageChoiceName,
  typedSlotsForPackageCategory,
} from "@/lib/package-slot-options"

export function packageSelectionsForLine(line: CartLine): PackageSlotSelections {
  return line.packageSelections ?? {}
}

export function packageChoicesComplete(line: CartLine, menu: MenuData) {
  if (line.kind !== "package") return true
  const categoryId = packageCategoryIdFromKey(line.key)
  if (!categoryId) return true
  const selections = packageSelectionsForLine(line)
  const slots = typedSlotsForPackageCategory(categoryId, menu)
  return slots.every((slot) => {
    const picks = (selections[slot.packageItemId] ?? []).filter(Boolean)
    if (picks.length !== slot.pickCount) return false
    if (new Set(picks).size !== picks.length) return false
    return picks.every((id) => slot.options.some((opt) => opt.id === id))
  })
}

export function cartPackageChoicesComplete(lines: CartLine[], menu: MenuData) {
  return lines.every((line) => packageChoicesComplete(line, menu))
}

export function formatCartLineForEnquiry(line: CartLine, menu: MenuData, locale: Locale) {
  const base = `${localized(line.name, locale)} × ${line.quantity}`
  if (line.kind !== "package") return base
  const categoryId = packageCategoryIdFromKey(line.key)
  if (!categoryId) return base
  const slots = typedSlotsForPackageCategory(categoryId, menu)
  if (slots.length === 0) return base
  const selections = packageSelectionsForLine(line)
  const detail = slots
    .flatMap((slot) => {
      const picks = (selections[slot.packageItemId] ?? []).filter(Boolean)
      if (picks.length === 0) return []
      const names = picks.map((id) => resolvePackageChoiceName(id, menu, locale)).join(", ")
      return [`  ${localized(slot.slotLabel, locale)}: ${names}`]
    })
    .join("\n")
  return detail ? `${base}\n${detail}` : base
}