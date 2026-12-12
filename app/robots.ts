import type { MetadataRoute } from 'next'

import { getSiteUrl } from '@/lib/site'

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl()

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/'
      }
    ],
    sitemap: [`${siteUrl}/sitemap.xml`, `${siteUrl}/posts/sitemap.xml`],
    host: siteUrl
  }
}
