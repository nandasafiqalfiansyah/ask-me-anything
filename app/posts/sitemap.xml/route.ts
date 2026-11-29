import { getPosts } from '@/lib/posts'
import { getSiteUrl } from '@/lib/site'
import { escapeXml, toAbsoluteUrl, toValidDate } from '@/lib/xml'

export const dynamic = 'force-dynamic'

export async function GET() {
  const siteUrl = getSiteUrl()
  const posts = await getPosts().catch(() => [])
  const nowIso = new Date().toISOString()

  const blogIndexUrl = [
    '  <url>',
    `    <loc>${escapeXml(`${siteUrl}/posts`)}</loc>`,
    `    <lastmod>${nowIso}</lastmod>`,
    '    <changefreq>daily</changefreq>',
    '    <priority>0.9</priority>',
    '  </url>'
  ].join('\n')

  const postUrlsXml = posts
    .map(post => {
      const postUrl = `${siteUrl}/posts/${encodeURIComponent(post.slug)}`
      const lastMod = toValidDate(post.publishedAt).toISOString()
      const imageUrl = toAbsoluteUrl(post.image, siteUrl)
      const title = post.title || post.slug

      return [
        '  <url>',
        `    <loc>${escapeXml(postUrl)}</loc>`,
        `    <lastmod>${lastMod}</lastmod>`,
        '    <changefreq>weekly</changefreq>',
        '    <priority>0.85</priority>',
        ...(imageUrl
          ? [
              '    <image:image>',
              `      <image:loc>${escapeXml(imageUrl)}</image:loc>`,
              `      <image:title>${escapeXml(title)}</image:title>`,
              '    </image:image>'
            ]
          : []),
        '  </url>'
      ].join('\n')
    })
    .join('\n')

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset
  xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${blogIndexUrl}
${postUrlsXml}
</urlset>`

  return new Response(sitemapXml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=3600'
    }
  })
}
