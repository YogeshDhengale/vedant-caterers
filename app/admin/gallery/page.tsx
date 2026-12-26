import { Suspense } from "react"

import { GalleryEditor } from "@/components/admin/gallery-editor"
import { readGallery } from "@/lib/gallery-store"

export default function AdminGalleryPage() {
  return (
    <Suspense fallback={<AdminLoading message="Loading gallery…" />}>
      <AdminGalleryContent />
    </Suspense>
  )
}

async function AdminGalleryContent() {
  const gallery = await readGallery()
  return <GalleryEditor categories={gallery.categories} embedded />
}

function AdminLoading({ message }: { message: string }) {
  return <p className="text-muted-foreground text-sm">{message}</p>
}