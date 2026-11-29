import { getPosts } from '@/lib/posts'
import { getSiteUrl, SITE_DESCRIPTION, SITE_NAME } from '@/lib/site'
import { escapeXml, toAbsoluteUrl, toValidDate } from '@/lib/xml'

export const dynamic = 'force-dynamic'

export async function GET() {
  const siteUrl = getSiteUrl()
  const posts = await getPosts().catch(() => [])
  const feedUrl = `${siteUrl}/feed.xml`
  const blogUrl = `${siteUrl}/posts`
  const updated = (
    posts.length > 0 ? toValidDate(posts[0].publishedAt) : new Date()
  ).toISOString()

  const entriesXml = posts
    .map(post => {
      const postUrl = `${siteUrl}/posts/${encodeURIComponent(post.slug)}`
      const title = post.title || post.slug
      const summary = post.summary || title
      const author = post.author || SITE_NAME
      const entryDate = toValidDate(post.publishedAt).toISOString()
      const imageUrl = toAbsoluteUrl(post.image, siteUrl)

      return [
        '  <entry>',
        `    <id>${escapeXml(postUrl)}</id>`,
        `    <title>${escapeXml(title)}</title>`,
        `    <link href="${escapeXml(postUrl)}" rel="alternate" type="text/html" />`,
        `    <published>${entryDate}</published>`,
        `    <updated>${entryDate}</updated>`,
        `    <author><name>${escapeXml(author)}</name></author>`,
        `    <summary type="text">${escapeXml(summary)}</summary>`,
        ...(imageUrl
          ? [`    <link href="${escapeXml(imageUrl)}" rel="enclosure" />`]
          : []),
        '  </entry>'
      ].join('\n')
    })
    .join('\n')

  const atomXml = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="id">
  <id>${escapeXml(blogUrl)}</id>
  <title>${escapeXml(`${SITE_NAME} – Blog & Artikel`)}</title>
  <subtitle>${escapeXml(SITE_DESCRIPTION)}</subtitle>
  <link href="${escapeXml(feedUrl)}" rel="self" type="application/atom+xml" />
  <link href="${escapeXml(blogUrl)}" rel="alternate" type="text/html" />
  <updated>${updated}</updated>
  <author>
    <name>${escapeXml(SITE_NAME)}</name>
    <uri>${escapeXml(siteUrl)}</uri>
  </author>
${entriesXml}
</feed>`

  return new Response(atomXml, {
    status: 200,
    headers: {
      'Content-Type': 'application/atom+xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=3600'
    }
  })
}
