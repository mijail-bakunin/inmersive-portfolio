import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { catalog, site } from '@/config/site'
import PlaceholderPage from '@/ui/PlaceholderPage'

const routePages = catalog.en.pages.filter((page) => page.slug !== 'home')
const siteBase = /^https?:\/\/[^/]+/.test(site.url) ? new URL(site.url) : undefined

export const dynamicParams = false

export function generateStaticParams() {
  return routePages.map((page) => ({ page: page.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ page: string }>
}): Promise<Metadata> {
  const { page: slug } = await params
  const page = routePages.find((item) => item.slug === slug)
  if (!page) return {}
  const image = siteBase ? new URL(page.image, siteBase).href : page.image
  return {
    title: page.title,
    description: page.description,
    alternates: siteBase ? { canonical: page.href } : undefined,
    openGraph: {
      title: page.title + ' — ' + site.name + '™',
      description: page.description,
      url: page.href,
      images: [{ url: image, alt: page.imageAlt }],
    },
    twitter: {
      card: 'summary_large_image',
      title: page.title + ' — ' + site.name + '™',
      description: page.description,
      images: [image],
    },
  }
}

export default async function ContentPage({
  params,
}: {
  params: Promise<{ page: string }>
}) {
  const { page } = await params
  if (!routePages.some((item) => item.slug === page)) notFound()
  return <PlaceholderPage slug={page} />
}
