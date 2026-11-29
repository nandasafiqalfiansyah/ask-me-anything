import { getPostsForSitemap } from '@/lib/posts'
import { getSiteUrl, SITE_DESCRIPTION, SITE_NAME } from '@/lib/site'
import {
  escapeXml,
  inferImageMimeType,
  toAbsoluteUrl,
  toValidDate
} from '@/lib/xml'

// ISR Edge cache for 5 minutes so Vercel serves HIT (<50ms) to crawlers & readers
export const revalidate = 300

const ATOM_HEADERS = {
  'Content-Type': 'application/atom+xml; charset=utf-8',
  'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=3600',
  'X-Content-Type-Options': 'nosniff'
}

export async function HEAD() {
  return new Response(null, {
    status: 200,
    headers: ATOM_HEADERS
  })
}

export async function GET() {
  const siteUrl = getSiteUrl()
  const posts = await getPostsForSitemap().catch(() => [])

  const latestDate =
    posts.length > 0 ? toValidDate(posts[0]?.publishedAt) : new Date()

  const feedUrl = `${siteUrl}/feed.xml`
  const blogUrl = `${siteUrl}/posts`

  const entriesXml = posts
    .map(post => {
      const postUrl = `${siteUrl}/posts/${encodeURIComponent(post.slug)}`
      const title = post.title?.trim() || 'Artikel Tanpa Judul'
      const summary =
        post.summary?.trim() ||
        `Baca artikel lengkap "${title}" di blog ${SITE_NAME}.`
      const author = post.author?.trim() || SITE_NAME
      const isoDate = toValidDate(post.publishedAt).toISOString()
      const imageUrl = toAbsoluteUrl(post.image, siteUrl)
      const mimeType = imageUrl ? inferImageMimeType(imageUrl) : null

      const categoriesXml = (post.tags || [])
        .filter(Boolean)
        .map(tag => `    <category term="${escapeXml(tag.trim())}" />`)
        .join('\n')

      const enclosureXml =
        imageUrl && mimeType
          ? `    <link rel="enclosure" type="${mimeType}" href="${escapeXml(imageUrl)}" />`
          : ''

      return [
        '  <entry>',
        `    <id>${escapeXml(postUrl)}</id>`,
        `    <title>${escapeXml(title)}</title>`,
        `    <link rel="alternate" type="text/html" href="${escapeXml(postUrl)}" />`,
        `    <published>${isoDate}</published>`,
        `    <updated>${isoDate}</updated>`,
        '    <author>',
        `      <name>${escapeXml(author)}</name>`,
        '    </author>',
        `    <summary type="text">${escapeXml(summary)}</summary>`,
        categoriesXml,
        enclosureXml,
        '  </entry>'
      ]
        .filter(Boolean)
        .join('\n')
    })
    .join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="id">
  <id>${escapeXml(blogUrl)}</id>
  <title>${escapeXml(`Blog & Artikel — ${SITE_NAME}`)}</title>
  <subtitle>${escapeXml(SITE_DESCRIPTION)}</subtitle>
  <updated>${latestDate.toISOString()}</updated>
  <link href="${escapeXml(feedUrl)}" rel="self" type="application/atom+xml" />
  <link href="${escapeXml(blogUrl)}" rel="alternate" type="text/html" />
  <author>
    <name>${escapeXml(SITE_NAME)}</name>
    <uri>${escapeXml(siteUrl)}</uri>
  </author>
${entriesXml}
</feed>
`

  return new Response(xml, {
    status: 200,
    headers: ATOM_HEADERS
  })
}
