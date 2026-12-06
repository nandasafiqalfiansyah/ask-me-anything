import type { Metadata } from 'next'
import { getPostsPage } from '@/lib/posts'
import { getSiteUrl, SITE_NAME } from '@/lib/site'
import PostsPageClient from '@/components/posts-page-client'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'Blog & Artikel Software Engineering',
  description:
    'Baca kumpulan artikel teknis, panduan Next.js, TypeScript, arsitektur backend, AI, dan praktik pengembangan web modern oleh Nanda Safiq Alfiansyah.',
  alternates: {
    canonical: '/posts',
    types: {
      'application/rss+xml': [
        { url: '/rss.xml', title: 'Blog RSS Feed — Nanda Safiq Alfiansyah' }
      ],
      'application/atom+xml': [
        { url: '/feed.xml', title: 'Blog Atom Feed — Nanda Safiq Alfiansyah' }
      ]
    }
  },
  openGraph: {
    title: 'Blog & Artikel Software Engineering | NDAV',
    description:
      'Baca kumpulan artikel teknis, panduan Next.js, TypeScript, arsitektur backend, AI, dan praktik pengembangan web modern.',
    type: 'website',
    url: '/posts',
    images: [
      {
        url: '/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'Blog & Artikel Software Engineering — Nanda Safiq Alfiansyah'
      }
    ]
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Blog & Artikel Software Engineering | NDAV',
    description:
      'Artikel teknis seputar Next.js, TypeScript, backend skalabel, dan rekayasa perangkat lunak modern.',
    images: ['/opengraph-image']
  }
}

export default async function PostsPage() {
  const initialPage = await getPostsPage({ limit: 24 }).catch(error => {
    console.error('Error fetching posts in PostsPage:', error)
    return { posts: [], hasMore: false, total: 0 }
  })
  const { posts, hasMore, total } = initialPage

  const siteUrl = getSiteUrl()
  const blogJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${siteUrl}/posts#collection`,
        url: `${siteUrl}/posts`,
        name: `Blog & Artikel Software Engineering | ${SITE_NAME}`,
        description:
          'Kumpulan artikel teknis, panduan Next.js, TypeScript, arsitektur backend, AI, dan rekayasa perangkat lunak modern.',
        inLanguage: 'id-ID',
        isPartOf: { '@id': `${siteUrl}/#website` },
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: total,
          itemListElement: posts.slice(0, 20).map((post, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            url: `${siteUrl}/posts/${encodeURIComponent(post.slug)}`,
            name: post.title || post.slug
          }))
        }
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Beranda',
            item: siteUrl
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Blog',
            item: `${siteUrl}/posts`
          }
        ]
      }
    ]
  }

  return (
    <>
      <script
        type='application/ld+json'
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(blogJsonLd).replace(/</g, '\\u003c')
        }}
      />

      <PostsPageClient
        initialPosts={posts}
        initialHasMore={hasMore}
        initialTotal={total}
      />
    </>
  )
}
