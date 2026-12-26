import type { LocalizedText } from "@/lib/menu-text"

/** Selected option ids per package line item (e.g. Welcome Drink — 1 type). */
export type PackageSlotSelections = Record<string, string[]>

export type CartLine = {
  key: string
  kind: "package" | "dish"
  name: LocalizedText
  section: string
  quantity: number
  packageSelections?: PackageSlotSelections
}

export function packageKey(categoryId: string) {
  return `package:${categoryId}`
}

export function dishKey(itemId: string) {
  return `dish:${itemId}`
}

function isPackageSlotSelections(value: unknown): value is PackageSlotSelections {
  if (!value || typeof value !== "object") return false
  for (const [key, picks] of Object.entries(value)) {
    if (typeof key !== "string" || !Array.isArray(picks)) return false
    if (!picks.every((pick) => typeof pick === "string")) return false
  }
  return true
}

export function isCartLine(value: unknown): value is CartLine {
  if (!value || typeof value !== "object") return false
  const line = value as CartLine
  return (
    typeof line.key === "string" &&
    (line.kind === "package" || line.kind === "dish") &&
    typeof line.section === "string" &&
    typeof line.quantity === "number" &&
    Boolean(line.name) &&
    typeof line.name.en === "string" &&
    (line.packageSelections === undefined || isPackageSlotSelections(line.packageSelections))
  )
}
