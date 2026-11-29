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

const staticRoutes: Array<{
  path: string
  changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency']
  priority: number
}> = [
  { path: '/', changeFrequency: 'weekly', priority: 1 },
  { path: '/posts', changeFrequency: 'daily', priority: 0.9 },
  { path: '/projects', changeFrequency: 'weekly', priority: 0.9 },
  { path: '/certificate', changeFrequency: 'monthly', priority: 0.8 },
  { path: '/contact', changeFrequency: 'yearly', priority: 0.6 },
  { path: '/privacy', changeFrequency: 'yearly', priority: 0.3 }
]

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl()
  const [posts, projects] = await Promise.all([
    getPostsForSitemap().catch(() => []),
    getProjectsForSitemap().catch(() => [])
  ])

  const latestPostDate =
    posts.length > 0 ? toValidDate(posts[0]?.publishedAt) : new Date()

  const staticEntries: MetadataRoute.Sitemap = staticRoutes.map(route => ({
    url: `${siteUrl}${route.path}`,
    lastModified: latestPostDate,
    changeFrequency: route.changeFrequency,
    priority: route.priority
  }))

  const postEntries: MetadataRoute.Sitemap = posts.map(post => ({
    url: `${siteUrl}/posts/${encodeURIComponent(post.slug)}`,
    lastModified: toValidDate(post.publishedAt),
    changeFrequency: 'weekly',
    priority: 0.8
  }))

  const projectEntries: MetadataRoute.Sitemap = projects.map(project => ({
    url: `${siteUrl}/projects/${encodeURIComponent(project.slug)}`,
    lastModified: toValidDate(project.publishedAt),
    changeFrequency: 'monthly',
    priority: 0.8
  }))

  return [...staticEntries, ...postEntries, ...projectEntries]
}
