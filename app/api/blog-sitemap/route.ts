import { getPostsForSitemap } from '@/lib/posts'
import { getSiteUrl } from '@/lib/site'
import { escapeXml, toAbsoluteUrl, toValidDate } from '@/lib/xml'
import {
  createCompressedXmlResponse,
  createXmlHeadResponse
} from '@/lib/xmlResponse'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function HEAD() {
  return createXmlHeadResponse()
}

export async function GET(request: Request) {
  const siteUrl = getSiteUrl()
  const posts = await getPostsForSitemap().catch(() => [])

  const latestDate =
    posts.length > 0 ? toValidDate(posts[0]?.publishedAt) : new Date()

  const indexEntry = [
    '  <url>',
    `    <loc>${escapeXml(`${siteUrl}/posts`)}</loc>`,
    `    <lastmod>${latestDate.toISOString()}</lastmod>`,
    '  </url>'
  ].join('\n')

  const postEntries = posts
    .map(post => {
      const postUrl = `${siteUrl}/posts/${encodeURIComponent(post.slug)}`
      const lastmod = toValidDate(post.publishedAt).toISOString()
      const imageUrl = toAbsoluteUrl(post.image, siteUrl)

      const imageBlock = imageUrl
        ? [
            '    <image:image>',
            `      <image:loc>${escapeXml(imageUrl)}</image:loc>`,
            '    </image:image>'
          ].join('\n')
        : ''

      return [
        '  <url>',
        `    <loc>${escapeXml(postUrl)}</loc>`,
        `    <lastmod>${lastmod}</lastmod>`,
        imageBlock,
        '  </url>'
      ]
        .filter(Boolean)
        .join('\n')
    })
    .join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${indexEntry}
${postEntries}
</urlset>
`

  return createCompressedXmlResponse(xml, request)
}
