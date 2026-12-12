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
  '/order',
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

  const seen = new Set<string>()
  const entries: MetadataRoute.Sitemap = []

  const addEntry = (url: string, lastModified: Date) => {
    if (seen.has(url)) return
    seen.add(url)
    entries.push({ url, lastModified })
  }

  for (const path of staticRoutes) {
    addEntry(`${siteUrl}${path}`, latestPostDate)
  }

  for (const post of posts) {
    if (!post.slug) continue
    addEntry(
      `${siteUrl}/posts/${encodeURIComponent(post.slug)}`,
      toValidDate(post.publishedAt)
    )
  }

  for (const project of projects) {
    if (!project.slug) continue
    addEntry(
      `${siteUrl}/projects/${encodeURIComponent(project.slug)}`,
      toValidDate(project.publishedAt)
    )
  }

  return entries
}
