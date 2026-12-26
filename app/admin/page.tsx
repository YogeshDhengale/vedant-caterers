import { Suspense } from "react"

import { AdminOverview } from "@/components/admin/admin-overview"
import { readGallery } from "@/lib/gallery-store"
import { readMenu } from "@/lib/menu-store"
import { readTestimonials } from "@/lib/testimonials-store"

export default function AdminPage() {
  return (
    <Suspense fallback={<AdminLoading message="Loading admin…" />}>
      <AdminOverviewPage />
    </Suspense>
  )
}

async function AdminOverviewPage() {
  const [menu, testimonials, gallery] = await Promise.all([
    readMenu(),
    readTestimonials(),
    readGallery(),
  ])

  const photos = gallery.categories.reduce((sum, category) => sum + category.photos.length, 0)

  return (
    <AdminOverview
      stats={{
        categories: menu.categories.length,
        dishes: menu.items.length,
        galleryCategories: gallery.categories.length,
        photos,
        testimonials: testimonials.length,
      }}
    />
  )
}

function AdminLoading({ message }: { message: string }) {
  return <p className="text-muted-foreground text-sm">{message}</p>
}