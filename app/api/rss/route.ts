import { getPostsForSitemap } from '@/lib/posts'
import { getSiteUrl, SITE_DESCRIPTION, SITE_NAME } from '@/lib/site'
import {
  escapeXml,
  inferImageMimeType,
  toAbsoluteUrl,
  toValidDate,
  wrapCdata
} from '@/lib/xml'
import {
  createCompressedXmlResponse,
  createXmlHeadResponse
} from '@/lib/xmlResponse'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const RSS_CONTENT_TYPE = 'application/rss+xml; charset=utf-8'

export async function HEAD() {
  return createXmlHeadResponse({ contentType: RSS_CONTENT_TYPE })
}

export async function GET(request: Request) {
  const siteUrl = getSiteUrl()
  const posts = await getPostsForSitemap().catch(() => [])

  const latestDate =
    posts.length > 0 ? toValidDate(posts[0]?.publishedAt) : new Date()

  const feedUrl = `${siteUrl}/rss.xml`
  const blogUrl = `${siteUrl}/posts`
  const feedImageUrl = `${siteUrl}/opengraph-image`

  const itemsXml = posts
    .map(post => {
      const postUrl = `${siteUrl}/posts/${encodeURIComponent(post.slug)}`
      const title = post.title?.trim() || 'Artikel Tanpa Judul'
      const summary =
        post.summary?.trim() ||
        `Baca artikel lengkap "${title}" di blog ${SITE_NAME}.`
      const author = post.author?.trim() || SITE_NAME
      const pubDate = toValidDate(post.publishedAt).toUTCString()
      const imageUrl = toAbsoluteUrl(post.image, siteUrl)
      const mimeType = imageUrl ? inferImageMimeType(imageUrl) : null

      const categoriesXml = (post.tags || [])
        .filter(Boolean)
        .map(tag => `      <category>${escapeXml(tag.trim())}</category>`)
        .join('\n')

      const mediaXml =
        imageUrl && mimeType
          ? [
              `      <media:content url="${escapeXml(imageUrl)}" medium="image" type="${mimeType}" />`,
              `      <enclosure url="${escapeXml(imageUrl)}" length="0" type="${mimeType}" />`
            ].join('\n')
          : ''

      return [
        '    <item>',
        `      <title>${wrapCdata(title)}</title>`,
        `      <link>${escapeXml(postUrl)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(postUrl)}</guid>`,
        `      <pubDate>${pubDate}</pubDate>`,
        `      <dc:creator>${wrapCdata(author)}</dc:creator>`,
        `      <description>${wrapCdata(summary)}</description>`,
        categoriesXml,
        mediaXml,
        '    </item>'
      ]
        .filter(Boolean)
        .join('\n')
    })
    .join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>${escapeXml(`Blog & Artikel — ${SITE_NAME}`)}</title>
    <link>${escapeXml(blogUrl)}</link>
    <description>${escapeXml(SITE_DESCRIPTION)}</description>
    <language>id-ID</language>
    <lastBuildDate>${latestDate.toUTCString()}</lastBuildDate>
    <ttl>60</ttl>
    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />
    <image>
      <url>${escapeXml(feedImageUrl)}</url>
      <title>${escapeXml(`Blog & Artikel — ${SITE_NAME}`)}</title>
      <link>${escapeXml(blogUrl)}</link>
    </image>
${itemsXml}
  </channel>
</rss>
`

  return createCompressedXmlResponse(xml, request, {
    contentType: RSS_CONTENT_TYPE
  })
}
