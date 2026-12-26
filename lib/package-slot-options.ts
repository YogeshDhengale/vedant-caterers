import { categoryLabel, categorySection, type MenuSection } from "@/lib/menu-sections"
import type { MenuData, MenuItem } from "@/lib/menu-store"
import { localized, type LocalizedText } from "@/lib/menu-text"
import type { Locale } from "@/lib/i18n"

export type PackageChoiceOption = {
  id: string
  name: LocalizedText
}

const staticChoiceId = (slug: string) => `choice:${slug}`

function staticName(en: string): LocalizedText {
  return { en, hi: "", mr: "" }
}

const staticSlotOptions: Record<string, PackageChoiceOption[]> = {
  papad: [
    { id: staticChoiceId("papad-plain"), name: staticName("Plain Papad") },
    { id: staticChoiceId("papad-roasted"), name: staticName("Roasted Papad") },
    { id: staticChoiceId("papad-fried"), name: staticName("Fried Papad") },
    { id: staticChoiceId("papad-masala"), name: staticName("Masala Papad") },
  ],
  "green salad": [
    { id: staticChoiceId("salad-green"), name: staticName("Green Salad") },
    { id: staticChoiceId("salad-russian"), name: staticName("Russian Salad") },
    { id: staticChoiceId("salad-raita"), name: staticName("Raita") },
    { id: staticChoiceId("salad-kachumber"), name: staticName("Kachumber Salad") },
  ],
  "fruit counter (seasonal)": [
    { id: staticChoiceId("fruit-watermelon"), name: staticName("Watermelon") },
    { id: staticChoiceId("fruit-papaya"), name: staticName("Papaya") },
    { id: staticChoiceId("fruit-grapes"), name: staticName("Grapes") },
    { id: staticChoiceId("fruit-pineapple"), name: staticName("Pineapple") },
    { id: staticChoiceId("fruit-apple"), name: staticName("Apple") },
    { id: staticChoiceId("fruit-mango"), name: staticName("Mango (seasonal)") },
    { id: staticChoiceId("fruit-banana"), name: staticName("Banana") },
  ],
}

const staticByPrefix: Array<{ prefix: string; key: string }> = [
  { prefix: "papad", key: "papad" },
  { prefix: "green salad", key: "green salad" },
  { prefix: "fruit counter", key: "fruit counter (seasonal)" },
]

export function packageSlotBaseName(nameEn: string) {
  const parts = nameEn.split("—")
  return parts[0]?.trim() ?? nameEn.trim()
}

export function parsePackageSlotPickCount(nameEn: string) {
  const match = nameEn.match(/—\s*(\d+)\s+types?\b/i) ?? nameEn.match(/(\d+)\s+types?\b/i)
  return match ? Number(match[1]) : 0
}

function normalizeSlot(nameEn: string) {
  return packageSlotBaseName(nameEn).toLowerCase().replace(/\s+/g, " ")
}

function staticOptionsForSlot(slotNorm: string): PackageChoiceOption[] | null {
  for (const { prefix, key } of staticByPrefix) {
    if (slotNorm.startsWith(prefix) || slotNorm.includes(prefix)) {
      return staticSlotOptions[key] ?? null
    }
  }
  return null
}

function isPackageDefinitionCategory(categoryName: string) {
  const section = categorySection(categoryName)
  return section === "Thali Packages" || section === "Breakfast Packages"
}

function categoryMatchesSlot(slotNorm: string, categoryName: string): boolean {
  const section = categorySection(categoryName)
  const label = categoryLabel(categoryName).toLowerCase()
  const full = categoryName.toLowerCase()

  if (slotNorm.includes("welcome drink")) return section === "Beverages"
  if (slotNorm.includes("chaat") || slotNorm.includes("bhel"))
    return section === "Starters & Chaat" && /(chaat|bhel|panipuri|farsan)/i.test(label)
  if (slotNorm.includes("starter"))
    return section === "Starters & Chaat" && !/(chaat|bhel|panipuri|farsan)/i.test(label)
  if (slotNorm.includes("soup")) return section === "Soups"
  if (slotNorm.includes("sweet") && !slotNorm.includes("bhaji")) return section === "Sweets & Desserts"
  if (slotNorm.includes("bhaji") || slotNorm.includes("vegetable")) return section === "Main Course"
  if (slotNorm.includes("roti")) return section === "Rice & Breads" && /(roti|kulchya|tandoor)/i.test(full)
  if (slotNorm.includes("rice") && !slotNorm.includes("chinese"))
    return section === "Rice & Breads" && /(rice|pulao|khichdi|biryani)/i.test(full)
  if (slotNorm.includes("dal")) return section === "Main Course" && /dal/i.test(full)
  if (slotNorm.includes("mukhwas") || slotNorm.includes("paan counter") || slotNorm === "masala paan counter")
    return section === "Paan & Live Counters" && label.includes("paan")
  if (slotNorm.includes("chinese")) return section === "Chinese & Italian"
  if (slotNorm.includes("barbeque") || slotNorm.includes("sizzler"))
    return /barbeque|sizzler/i.test(full)
  if (slotNorm.includes("south indian")) return section === "Breakfast & South Indian"
  if (slotNorm.includes("cut fruit"))
    return section === "Sweets & Desserts" && /fruit/i.test(full)
  if (slotNorm.includes("cookie")) return /cookie/i.test(full)
  if (slotNorm.includes("italian")) return section === "Chinese & Italian" && /italian/i.test(full)
  if (slotNorm.includes("punjabi")) return section === "Breakfast & South Indian" && /punjabi/i.test(full)
  if (slotNorm.includes("paratha")) return section === "Breakfast & South Indian" && /paratha/i.test(full)

  return false
}

function isSelectableMenuItem(item: MenuItem, menu: MenuData) {
  if (parsePackageSlotPickCount(item.name.en) > 0) return false
  const category = menu.categories.find((entry) => entry.id === item.categoryId)
  if (!category || isPackageDefinitionCategory(category.name.en)) return false
  return true
}

export function optionsForPackageSlot(slotNameEn: string, menu: MenuData): PackageChoiceOption[] {
  const pickCount = parsePackageSlotPickCount(slotNameEn)
  if (pickCount === 0) return []

  const slotNorm = normalizeSlot(slotNameEn)
  const staticOpts = staticOptionsForSlot(slotNorm)
  if (staticOpts) return staticOpts

  if (slotNorm.includes("cookie")) {
    const cookieItems = menu.items.filter(
      (item) => isSelectableMenuItem(item, menu) && /cookie/i.test(item.name.en) && !/shake/i.test(item.name.en),
    )
    if (cookieItems.length > 0) {
      return cookieItems
        .sort((left, right) => left.sort - right.sort)
        .map((item) => ({ id: item.id, name: item.name }))
    }
  }

  const items = menu.items
    .filter((item) => {
      if (!isSelectableMenuItem(item, menu)) return false
      const category = menu.categories.find((entry) => entry.id === item.categoryId)
      if (!category) return false
      return categoryMatchesSlot(slotNorm, category.name.en)
    })
    .sort((left, right) => {
      if (left.sort !== right.sort) return left.sort - right.sort
      return left.name.en.localeCompare(right.name.en)
    })

  return items.map((item) => ({ id: item.id, name: item.name }))
}

const staticOptionLookup = new Map<string, LocalizedText>(
  Object.values(staticSlotOptions).flatMap((group) => group.map((opt) => [opt.id, opt.name] as const)),
)

export function resolvePackageChoiceName(
  optionId: string,
  menu: MenuData,
  locale: Locale = "en",
): string {
  const staticName = staticOptionLookup.get(optionId)
  if (staticName) return localized(staticName, locale)
  const item = menu.items.find((entry) => entry.id === optionId)
  return item ? localized(item.name, locale) : optionId
}

export type PackageTypedSlot = {
  packageItemId: string
  slotLabel: LocalizedText
  pickCount: number
  options: PackageChoiceOption[]
}

export function typedSlotsForPackageCategory(categoryId: string, menu: MenuData): PackageTypedSlot[] {
  return menu.items
    .filter((item) => item.categoryId === categoryId)
    .sort((left, right) => left.sort - right.sort)
    .flatMap((item) => {
      const pickCount = parsePackageSlotPickCount(item.name.en)
      if (pickCount === 0) return []
      const options = optionsForPackageSlot(item.name.en, menu)
      if (options.length === 0) return []
      return [
        {
          packageItemId: item.id,
          slotLabel: item.name,
          pickCount,
          options,
        },
      ]
    })
}

export function packageCategoryIdFromKey(key: string) {
  return key.startsWith("package:") ? key.slice("package:".length) : null
}

export function sectionForPackage(menu: MenuData, categoryId: string): MenuSection | null {
  const category = menu.categories.find((entry) => entry.id === categoryId)
  return category ? categorySection(category.name.en) : null
}