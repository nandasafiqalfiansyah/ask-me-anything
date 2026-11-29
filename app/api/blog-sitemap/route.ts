import { getPosts } from '@/lib/posts'
import { SITE_NAME } from '@/lib/site'
import {
  escapeXml,
  resolveFeedSiteUrl,
  toAbsoluteUrl,
  toValidDate
} from '@/lib/xml'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const siteUrl = resolveFeedSiteUrl(request)
  const posts = await getPosts().catch(() => [])

  const latestDate =
    posts.length > 0 ? toValidDate(posts[0]?.publishedAt) : new Date()

  const indexEntry = [
    '  <url>',
    `    <loc>${escapeXml(`${siteUrl}/posts`)}</loc>`,
    `    <lastmod>${latestDate.toISOString()}</lastmod>`,
    '    <changefreq>daily</changefreq>',
    '    <priority>0.9</priority>',
    '  </url>'
  ].join('\n')

  const postEntries = posts
    .map(post => {
      const postUrl = `${siteUrl}/posts/${encodeURIComponent(post.slug)}`
      const lastmod = toValidDate(post.publishedAt).toISOString()
      const title = post.title?.trim() || `Artikel ${SITE_NAME}`
      const imageUrl =
        toAbsoluteUrl(post.image, siteUrl) || `${siteUrl}/opengraph-image`

      return [
        '  <url>',
        `    <loc>${escapeXml(postUrl)}</loc>`,
        `    <lastmod>${lastmod}</lastmod>`,
        '    <changefreq>weekly</changefreq>',
        '    <priority>0.8</priority>',
        '    <image:image>',
        `      <image:loc>${escapeXml(imageUrl)}</image:loc>`,
        `      <image:title>${escapeXml(title)}</image:title>`,
        '    </image:image>',
        '  </url>'
      ].join('\n')
    })
    .join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${indexEntry}
${postEntries}
</urlset>
`

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=3600',
      'X-Content-Type-Options': 'nosniff'
    }
  })
}
