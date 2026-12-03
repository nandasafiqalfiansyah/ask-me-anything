import type { MetadataRoute } from 'next'

import { getPostsForSitemap } from '@/lib/posts'
import { getProjectsForSitemap } from '@/lib/projects'
import { getSiteUrl } from '@/lib/site'

// Cache at the CDN/ISR layer for 5 minutes so Googlebot always gets a fast 200 OK
export const revalidate = 300

function toValidDate(value?: string | null): Date {
  if (!value) return new Date()
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed
}

const staticRoutes: string[] = [
  '/',
  '/posts',
  '/projects',
  '/certificate',
  '/contact',
  '/privacy'
]

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl()
  const [posts, projects] = await Promise.all([
    getPostsForSitemap().catch(() => []),
    getProjectsForSitemap().catch(() => [])
  ])

  const latestPostDate =
    posts.length > 0 ? toValidDate(posts[0]?.publishedAt) : new Date()

  const staticEntries: MetadataRoute.Sitemap = staticRoutes.map(path => ({
    url: `${siteUrl}${path}`,
    lastModified: latestPostDate
  }))

  const postEntries: MetadataRoute.Sitemap = posts.map(post => ({
    url: `${siteUrl}/posts/${encodeURIComponent(post.slug)}`,
    lastModified: toValidDate(post.publishedAt)
  }))

  const projectEntries: MetadataRoute.Sitemap = projects.map(project => ({
    url: `${siteUrl}/projects/${encodeURIComponent(project.slug)}`,
    lastModified: toValidDate(project.publishedAt)
  }))

  return [...staticEntries, ...postEntries, ...projectEntries]
}
