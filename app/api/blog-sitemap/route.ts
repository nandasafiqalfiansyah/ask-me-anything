import { getPostsForSitemap } from '@/lib/posts'
import { getSiteUrl } from '@/lib/site'
import { escapeXml, toValidDate } from '@/lib/xml'
import {
  createCompressedXmlResponse,
  createXmlHeadResponse
} from '@/lib/xmlResponse'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function buildUrlEntry(loc: string, lastmod: Date): string {
  return [
    '  <url>',
    `    <loc>${escapeXml(loc)}</loc>`,
    `    <lastmod>${lastmod.toISOString()}</lastmod>`,
    '  </url>'
  ].join('\n')
}

export async function HEAD() {
  return createXmlHeadResponse()
}

export async function GET(request: Request) {
  const siteUrl = getSiteUrl()
  const posts = await getPostsForSitemap().catch(() => [])

  const latestDate =
    posts.length > 0 ? toValidDate(posts[0]?.publishedAt) : new Date()

  const seen = new Set<string>()
  const entries: string[] = []

  const addEntry = (loc: string, lastmod: Date) => {
    if (seen.has(loc)) return
    seen.add(loc)
    entries.push(buildUrlEntry(loc, lastmod))
  }

  addEntry(`${siteUrl}/posts`, latestDate)

  for (const post of posts) {
    if (!post.slug) continue
    addEntry(
      `${siteUrl}/posts/${encodeURIComponent(post.slug)}`,
      toValidDate(post.publishedAt)
    )
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('\n')}
</urlset>
`

  return createCompressedXmlResponse(xml, request)
}
