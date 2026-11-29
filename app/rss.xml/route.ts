import { getPosts } from '@/lib/posts'
import { getSiteUrl, SITE_DESCRIPTION, SITE_NAME } from '@/lib/site'
import {
  escapeXml,
  inferImageMimeType,
  toAbsoluteUrl,
  toValidDate,
  wrapCdata
} from '@/lib/xml'

export const dynamic = 'force-dynamic'

export async function GET() {
  const siteUrl = getSiteUrl()
  const posts = await getPosts().catch(() => [])
  const feedUrl = `${siteUrl}/rss.xml`
  const blogUrl = `${siteUrl}/posts`
  const latestDate =
    posts.length > 0 ? toValidDate(posts[0].publishedAt) : new Date()

  const itemsXml = posts
    .map(post => {
      const postUrl = `${siteUrl}/posts/${encodeURIComponent(post.slug)}`
      const title = post.title || post.slug
      const summary = post.summary || title
      const author = post.author || SITE_NAME
      const pubDate = toValidDate(post.publishedAt).toUTCString()
      const imageUrl = toAbsoluteUrl(post.image, siteUrl)
      const categoriesXml = (post.tags || [])
        .filter(Boolean)
        .map(tag => `      <category>${escapeXml(tag)}</category>`)
        .join('\n')

      return [
        '    <item>',
        `      <title>${wrapCdata(title)}</title>`,
        `      <link>${escapeXml(postUrl)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(postUrl)}</guid>`,
        `      <description>${wrapCdata(summary)}</description>`,
        `      <dc:creator>${wrapCdata(author)}</dc:creator>`,
        `      <pubDate>${pubDate}</pubDate>`,
        ...(categoriesXml ? [categoriesXml] : []),
        ...(imageUrl
          ? [
              `      <enclosure url="${escapeXml(imageUrl)}" type="${inferImageMimeType(imageUrl)}" length="0" />`,
              `      <media:content url="${escapeXml(imageUrl)}" medium="image" />`
            ]
          : []),
        '    </item>'
      ].join('\n')
    })
    .join('\n')

  const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"
  xmlns:atom="http://www.w3.org/2005/Atom"
  xmlns:dc="http://purl.org/dc/elements/1.1/"
  xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>${escapeXml(`${SITE_NAME} – Blog & Artikel`)}</title>
    <link>${escapeXml(blogUrl)}</link>
    <description>${escapeXml(SITE_DESCRIPTION)}</description>
    <language>id-ID</language>
    <lastBuildDate>${latestDate.toUTCString()}</lastBuildDate>
    <generator>Next.js Portfolio RSS</generator>
    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>`

  return new Response(rssXml, {
    status: 200,
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=3600'
    }
  })
}
