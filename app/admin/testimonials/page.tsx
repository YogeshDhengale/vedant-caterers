import { Suspense } from "react"

import { TestimonialsEditor } from "@/components/admin/testimonials-editor"
import { readTestimonials } from "@/lib/testimonials-store"

export default function AdminTestimonialsPage() {
  return (
    <Suspense fallback={<AdminLoading message="Loading testimonials…" />}>
      <AdminTestimonialsContent />
    </Suspense>
  )
}

async function AdminTestimonialsContent() {
  const testimonials = await readTestimonials()
  return <TestimonialsEditor testimonials={testimonials} embedded />
}

function AdminLoading({ message }: { message: string }) {
  return <p className="text-muted-foreground text-sm">{message}</p>
}