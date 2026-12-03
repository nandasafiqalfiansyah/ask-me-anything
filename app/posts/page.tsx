import Link from 'next/link'
import type { Metadata } from 'next'
import { getPosts } from '@/lib/posts'
import { getSiteUrl, SITE_NAME } from '@/lib/site'
import { formatDate } from '@/lib/utils'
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
    title: 'Blog & Artikel Software Engineering | Nanda Safiq Alfiansyah',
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
    title: 'Blog & Artikel Software Engineering | Nanda Safiq Alfiansyah',
    description:
      'Artikel teknis seputar Next.js, TypeScript, backend skalabel, dan rekayasa perangkat lunak modern.',
    images: ['/opengraph-image']
  }
}

export default async function PostsPage() {
  const posts = await getPosts().catch(error => {
    console.error('Error fetching posts in PostsPage:', error)
    return []
  })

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
          numberOfItems: posts.length,
          itemListElement: posts.map((post, index) => ({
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

      <PostsPageClient initialPosts={posts} />

      {posts.length > 8 && (
        <section
          aria-labelledby='blog-archive-heading'
          className='mx-auto w-full max-w-6xl px-4 pb-20 sm:px-6'
        >
          <div className='rounded-2xl border border-border/60 bg-card/40 p-6 sm:p-8'>
            <div className='mb-5 flex flex-wrap items-baseline justify-between gap-2 border-b border-border/60 pb-3'>
              <h2
                id='blog-archive-heading'
                className='font-serif text-lg font-bold tracking-tight text-foreground sm:text-xl'
              >
                Arsip Lengkap Artikel ({posts.length})
              </h2>
              <a
                href='/rss.xml'
                className='font-mono text-xs text-muted-foreground transition-colors hover:text-foreground'
              >
                RSS Feed →
              </a>
            </div>
            <nav aria-label='Arsip semua artikel blog'>
              <ol className='grid grid-cols-1 gap-x-8 gap-y-2.5 sm:grid-cols-2'>
                {posts.map(post => (
                  <li
                    key={post.slug}
                    className='flex items-baseline justify-between gap-3 border-b border-border/30 pb-2 text-xs'
                  >
                    <Link
                      href={`/posts/${post.slug}`}
                      className='line-clamp-1 font-medium text-foreground/90 transition-colors hover:text-primary hover:underline'
                    >
                      {post.title || post.slug}
                    </Link>
                    {post.publishedAt && (
                      <time
                        dateTime={post.publishedAt}
                        className='shrink-0 font-mono text-[0.68rem] text-muted-foreground'
                      >
                        {formatDate(post.publishedAt)}
                      </time>
                    )}
                  </li>
                ))}
              </ol>
            </nav>
          </div>
        </section>
      )}
    </>
  )
}
