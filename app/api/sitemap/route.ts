import { getPostsForSitemap } from '@/lib/posts'
import { getProjectsForSitemap } from '@/lib/projects'
import { getSiteUrl } from '@/lib/site'
import { escapeXml, toValidDate } from '@/lib/xml'
import {
  createCompressedXmlResponse,
  createXmlHeadResponse
} from '@/lib/xmlResponse'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const STATIC_PATHS = [
  '/',
  '/posts',
  '/projects',
  '/certificate',
  '/contact',
  '/privacy'
]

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
  const [posts, projects] = await Promise.all([
    getPostsForSitemap().catch(() => []),
    getProjectsForSitemap().catch(() => [])
  ])

  const latestPostDate =
    posts.length > 0 ? toValidDate(posts[0]?.publishedAt) : new Date()

  const entries: string[] = [
    ...STATIC_PATHS.map(path =>
      buildUrlEntry(`${siteUrl}${path}`, latestPostDate)
    ),
    ...posts.map(post =>
      buildUrlEntry(
        `${siteUrl}/posts/${encodeURIComponent(post.slug)}`,
        toValidDate(post.publishedAt)
      )
    ),
    ...projects.map(project =>
      buildUrlEntry(
        `${siteUrl}/projects/${encodeURIComponent(project.slug)}`,
        toValidDate(project.publishedAt)
      )
    )
  ]

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('\n')}
</urlset>
`

  return createCompressedXmlResponse(xml, request)
}
