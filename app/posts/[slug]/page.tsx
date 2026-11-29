import Link from 'next/link'
import type { Metadata } from 'next'

import { formatDate, getReadingTime } from '@/lib/utils'
import { getSiteUrl, SITE_NAME } from '@/lib/site'
import MDXContent from '@/components/mdx-content'
import { getPosts, getPostBySlug, getPostViewCount } from '@/lib/posts'
import { ArrowLeftIcon } from '@radix-ui/react-icons'
import { notFound } from 'next/navigation'
import NewsletterForm from '@/components/newsletter-form'
import PostViewCounter from '@/components/post-view-counter'
import PostComments from '@/components/post-comments'
import PostShare from '@/components/post-share'
import PostBannerImage from '@/components/post-banner-image'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function generateStaticParams() {
  const posts = await getPosts()
  const slugs = posts.map(post => ({ slug: post.slug }))

  return slugs
}

export async function generateMetadata({
  params
}: {
  params: { slug: string }
}): Promise<Metadata> {
  const post = await getPostBySlug(params.slug)

  if (!post) {
    return {
      title: 'Artikel Tidak Ditemukan',
      robots: { index: false, follow: false }
    }
  }

  const { title, summary, image, author, publishedAt } = post.metadata
  const canonicalPath = `/posts/${params.slug}`

  return {
    title,
    description: summary,
    authors: author ? [{ name: author }] : [{ name: SITE_NAME }],
    alternates: {
      canonical: canonicalPath
    },
    openGraph: {
      title,
      description: summary,
      type: 'article',
      url: canonicalPath,
      ...(publishedAt ? { publishedTime: publishedAt } : {}),
      ...(author ? { authors: [author] } : {}),
      ...(image ? { images: [{ url: image, alt: title || SITE_NAME }] } : {})
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: summary,
      ...(image ? { images: [image] } : {})
    }
  }
}

export default async function Post({ params }: { params: { slug: string } }) {
  const { slug } = params
  const post = await getPostBySlug(slug)

  if (!post) {
    notFound()
  }

  const { metadata, content } = post
  const { title, summary, image, author, publishedAt } = metadata
  const initialViewCount = await getPostViewCount(slug)
  const readingTime = getReadingTime(content)
  const siteUrl = getSiteUrl()
  const postUrl = `${siteUrl}/posts/${slug}`

  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting',
        headline: title,
        description: summary || title,
        url: postUrl,
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': postUrl
        },
        ...(image ? { image: [image] } : {}),
        ...(publishedAt ? { datePublished: publishedAt, dateModified: publishedAt } : {}),
        author: {
          '@type': 'Person',
          name: author || SITE_NAME
        },
        publisher: {
          '@type': 'Person',
          name: SITE_NAME,
          url: siteUrl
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
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: title || slug,
            item: postUrl
          }
        ]
      }
    ]
  }

  return (
    <article className='pb-24 pt-32'>
      <script
        type='application/ld+json'
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(articleJsonLd).replace(/</g, '\\u003c')
        }}
      />

      {/* Back link */}
      <div className='mx-auto mb-8 w-full max-w-6xl px-4 sm:px-6'>
        <Link
          href='/posts'
          className='inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground'
        >
          <ArrowLeftIcon className='h-4 w-4' />
          <span>Back to posts</span>
        </Link>
      </div>

      {/* Title block — Medium-style centered header */}
      <header className='mx-auto w-full max-w-6xl px-4 text-center sm:px-6'>
        <h1 className='font-serif text-4xl font-bold leading-tight tracking-tight sm:text-5xl'>
          {title}
        </h1>

        {summary && (
          <p className='mx-auto mt-5 max-w-2xl text-lg text-muted-foreground'>
            {summary}
          </p>
        )}

        <div className='mt-8 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm text-muted-foreground'>
          <span className='font-medium text-foreground'>{author}</span>
          <span aria-hidden>·</span>
          <time dateTime={publishedAt}>{formatDate(publishedAt ?? '')}</time>
          <span aria-hidden>·</span>
          <span>{readingTime} min read</span>
          <span aria-hidden>·</span>
          <PostViewCounter
            slug={slug}
            initialCount={initialViewCount}
            className='text-sm text-muted-foreground'
          />
        </div>
      </header>

      {/* Banner — lebar sama dengan navbar */}
      {image && <PostBannerImage src={image} alt={title || ''} />}

      {/* Article body */}
      <main className='mx-auto mt-12 w-full max-w-6xl px-4 sm:mt-16 sm:px-6'>
        <div className='prose prose-lg max-w-none dark:prose-invert'>
          <MDXContent source={content} />
        </div>

        <PostShare title={title || ''} slug={slug} />
        <PostComments slug={slug} />
      </main>

      <footer className='mx-auto mt-20 w-full max-w-6xl px-4 sm:px-6'>
        <NewsletterForm />
      </footer>
    </article>
  )
}
