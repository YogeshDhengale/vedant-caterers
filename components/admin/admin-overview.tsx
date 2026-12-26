import Link from "next/link"
import {
  ArrowRightIcon,
  ImagesIcon,
  ListIcon,
  MessageSquareQuoteIcon,
  UtensilsCrossedIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export type AdminOverviewStats = {
  categories: number
  dishes: number
  galleryCategories: number
  photos: number
  testimonials: number
}

const sections: Array<{
  href: string
  title: string
  description: string
  icon: typeof UtensilsCrossedIcon
  stat: (stats: AdminOverviewStats) => string
}> = [
  {
    href: "/admin/menu",
    title: "Categories",
    description: "Create the groups that organize dishes on the public menu page.",
    icon: UtensilsCrossedIcon,
    stat: (s) => `${s.categories} categories`,
  },
  {
    href: "/admin/menu/items",
    title: "Dishes",
    description: "Add and edit individual menu items within each category.",
    icon: ListIcon,
    stat: (s) => `${s.dishes} dishes`,
  },
  {
    href: "/admin/gallery",
    title: "Gallery",
    description: "Organize photo categories and upload images for the gallery page.",
    icon: ImagesIcon,
    stat: (s) => `${s.galleryCategories} categories · ${s.photos} photos`,
  },
  {
    href: "/admin/testimonials",
    title: "Testimonials",
    description: "Manage quotes shown on the home page in English and Marathi.",
    icon: MessageSquareQuoteIcon,
    stat: (s) => `${s.testimonials} testimonials`,
  },
]

export function AdminOverview({ stats }: { stats: AdminOverviewStats }) {
  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Where your content lives</CardTitle>
          <CardDescription>
            Changes save to MongoDB when <code className="text-xs">MONGODB_URI</code> is set.
            Otherwise data falls back to <code className="text-xs">public/data/</code> and{" "}
            <code className="text-xs">public/gallery/</code>.
          </CardDescription>
        </CardHeader>
      </Card>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {sections.map((section) => (
          <Card key={section.href} size="sm">
            <CardHeader>
              <div className="flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted">
                  <section.icon />
                </span>
                <div className="flex min-w-0 flex-col gap-1">
                  <CardTitle>{section.title}</CardTitle>
                  <CardDescription>{section.stat(stats)}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-sm">{section.description}</p>
            </CardContent>
            <CardFooter>
              <Button asChild variant="secondary" size="sm">
                <Link href={section.href}>
                  Manage {section.title.toLowerCase()}
                  <ArrowRightIcon data-icon="inline-end" />
                </Link>
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  )
}