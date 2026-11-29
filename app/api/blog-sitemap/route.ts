import { getPostsForSitemap } from '@/lib/posts'
import { getSiteUrl } from '@/lib/site'
import { escapeXml, toAbsoluteUrl, toValidDate } from '@/lib/xml'

// ISR Edge cache for 5 minutes so Vercel serves HIT (<50ms) to Googlebot
export const revalidate = 300

const XML_HEADERS = {
  'Content-Type': 'application/xml; charset=utf-8',
  'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=3600',
  'X-Content-Type-Options': 'nosniff'
}

export async function HEAD() {
  return new Response(null, {
    status: 200,
    headers: XML_HEADERS
  })
}

export async function GET() {
  const siteUrl = getSiteUrl()
  const posts = await getPostsForSitemap().catch(() => [])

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
        '    <changefreq>weekly</changefreq>',
        '    <priority>0.8</priority>',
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

  return new Response(xml, {
    status: 200,
    headers: XML_HEADERS
  })
}
