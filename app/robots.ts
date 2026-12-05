import type { MetadataRoute } from 'next'

import { getSiteUrl } from '@/lib/site'

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl()

  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/sitemap.xml',
          '/posts/sitemap.xml',
          '/rss.xml',
          '/feed.xml',
          '/llms.txt'
        ],
        disallow: ['/dashboard', '/dashboard/', '/login', '/api/']
      }
    ],
    sitemap: [`${siteUrl}/sitemap.xml`, `${siteUrl}/posts/sitemap.xml`],
    host: siteUrl
  }
}
