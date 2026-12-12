import Link from 'next/link'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight, ChevronRight } from 'lucide-react'

import { formatDate, getReadingTime } from '@/lib/utils'
import { getSiteUrl, SITE_NAME } from '@/lib/site'
import {
  buildSeoDescription,
  buildSeoTitle,
  countWords,
  toAbsoluteSeoImage,
  toIsoDurationMinutes
} from '@/lib/seo'
import MDXContent from '@/components/mdx-content'
import {
  getAdjacentPosts,
  getPostsForSitemap,
  getPostBySlug,
  getPostViewCount,
  getRelatedPosts
} from '@/lib/posts'
import NewsletterForm from '@/components/newsletter-form'
import PostViewCounter from '@/components/post-view-counter'
import PostComments from '@/components/post-comments'
import PostShare from '@/components/post-share'
import PostBannerImage from '@/components/post-banner-image'

export const revalidate = 300
export const dynamicParams = true

export async function generateStaticParams() {
  const posts = await getPostsForSitemap().catch(() => [])
  return posts.map(post => ({ slug: post.slug }))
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

  const { title, summary, image, author, publishedAt, tags } = post.metadata
  const siteUrl = getSiteUrl()
  const canonicalPath = `/posts/${params.slug}`
  const seoTitle = buildSeoTitle(title, params.slug)
  const seoDescription = buildSeoDescription(
    summary,
    post.content,
    `${title || params.slug} — Artikel Software Engineering oleh ${author || SITE_NAME}.`
  )
  const ogImageUrl = toAbsoluteSeoImage(image, siteUrl)

  return {
    title: seoTitle,
    description: seoDescription,
    keywords: tags && tags.length > 0 ? tags : undefined,
    authors: author ? [{ name: author, url: siteUrl }] : [{ name: SITE_NAME, url: siteUrl }],
    alternates: {
      canonical: canonicalPath
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1
      }
    },
    openGraph: {
      title,
      description: seoDescription,
      type: 'article',
      locale: 'id_ID',
      url: canonicalPath,
      siteName: SITE_NAME,
      ...(publishedAt ? { publishedTime: publishedAt } : {}),
      authors: [author || SITE_NAME],
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: title || SITE_NAME
        }
      ]
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: seoDescription,
      images: [ogImageUrl]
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
  const { title, summary, image, author, publishedAt, tags } = metadata
  const [initialViewCount, relatedPosts, adjacent] = await Promise.all([
    getPostViewCount(slug),
    getRelatedPosts(slug, 4),
    getAdjacentPosts(slug)
  ])

  const readingTime = getReadingTime(content)
  const wordCount = countWords(content)
  const siteUrl = getSiteUrl()
  const postUrl = `${siteUrl}/posts/${encodeURIComponent(slug)}`
  const seoDescription = buildSeoDescription(summary, content, title || slug)
  const schemaImage = toAbsoluteSeoImage(image, siteUrl)

  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting',
        '@id': `${postUrl}#article`,
        headline: title || slug,
        description: seoDescription,
        url: postUrl,
        inLanguage: 'id-ID',
        wordCount,
        timeRequired: toIsoDurationMinutes(readingTime),
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': postUrl
        },
        isPartOf: {
          '@id': `${siteUrl}/#website`
        },
        image: [schemaImage],
        ...(publishedAt
          ? { datePublished: publishedAt, dateModified: publishedAt }
          : {}),
        ...(tags && tags.length > 0 ? { keywords: tags.join(', ') } : {}),
        author: {
          '@type': 'Person',
          '@id': `${siteUrl}/#person`,
          name: author || SITE_NAME,
          url: siteUrl
        },
        publisher: {
          '@type': 'Person',
          '@id': `${siteUrl}/#person`,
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

      <div className='mx-auto mb-8 flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6'>
        <nav
          aria-label='Breadcrumb'
          className='flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground'
        >
          <Link href='/' className='shrink-0 transition-colors hover:text-foreground'>
            Beranda
          </Link>
          <ChevronRight className='h-3.5 w-3.5 shrink-0' />
          <Link href='/posts' className='shrink-0 transition-colors hover:text-foreground'>
            Blog
          </Link>
          <ChevronRight className='h-3.5 w-3.5 shrink-0' />
          <span className='truncate font-medium text-foreground'>{title}</span>
        </nav>

        <Link
          href='/posts'
          className='inline-flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground'
        >
          <ArrowLeft className='h-3.5 w-3.5' />
          <span>Semua artikel</span>
        </Link>
      </div>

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
          <span className='font-medium text-foreground'>{author || SITE_NAME}</span>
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

      <PostBannerImage
        src={image}
        alt={title || ''}
        title={title || slug}
        author={author}
        publishedAt={publishedAt}
        readingTime={readingTime}
      />

      <div className='mx-auto mt-12 w-full max-w-6xl px-4 sm:mt-16 sm:px-6'>
        <div className='prose prose-lg max-w-none dark:prose-invert'>
          <MDXContent source={content} />
        </div>

        <PostShare title={title || ''} slug={slug} />

        <section
          aria-label='Tentang Penulis'
          className='mt-12 rounded-2xl border border-border/70 bg-card/50 p-5 sm:p-6'
        >
          <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
            <div>
              <p className='font-mono text-[0.68rem] uppercase tracking-wider text-muted-foreground'>
                Ditulis &amp; Dikurasi Oleh
              </p>
              <h2 className='mt-1 font-serif text-lg font-bold text-foreground'>
                {author || SITE_NAME}
              </h2>
              <p className='mt-1 max-w-2xl text-xs leading-relaxed text-muted-foreground sm:text-sm'>
                Software Engineer yang berfokus pada Next.js, TypeScript, arsitektur backend
                skalabel, Cloud, dan Applied AI.
              </p>
            </div>
            <div className='flex flex-wrap gap-2 text-xs'>
              <Link
                href='/projects'
                className='rounded-xl border border-border/70 bg-background px-3 py-1.5 font-medium text-foreground transition-colors hover:bg-muted'
              >
                Lihat Proyek
              </Link>
              <Link
                href='/certificate'
                className='rounded-xl border border-border/70 bg-background px-3 py-1.5 font-medium text-foreground transition-colors hover:bg-muted'
              >
                Sertifikasi
              </Link>
              <Link
                href='/contact'
                className='rounded-xl border border-border/70 bg-background px-3 py-1.5 font-medium text-foreground transition-colors hover:bg-muted'
              >
                Hubungi Saya
              </Link>
            </div>
          </div>
        </section>

        {relatedPosts.length > 0 && (
          <section
            aria-labelledby='related-posts-heading'
            className='mt-14 border-t border-border/60 pt-10'
          >
            <div className='mb-6 flex items-baseline justify-between gap-4'>
              <h2
                id='related-posts-heading'
                className='font-serif text-2xl font-bold tracking-tight text-foreground'
              >
                Artikel Terkait
              </h2>
              <Link
                href='/posts'
                className='inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground'
              >
                <span>Semua artikel</span>
                <ArrowRight className='h-3.5 w-3.5' />
              </Link>
            </div>

            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
              {relatedPosts.map(rel => (
                <Link
                  key={rel.slug}
                  href={`/posts/${rel.slug}`}
                  className='group flex flex-col justify-between rounded-2xl border border-border/70 bg-card/50 p-5 transition-all hover:border-foreground/30 hover:bg-card'
                >
                  <div>
                    <h3 className='font-serif text-base font-bold leading-snug text-foreground transition-colors group-hover:text-primary'>
                      {rel.title || rel.slug}
                    </h3>
                    {rel.summary && (
                      <p className='mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground'>
                        {rel.summary}
                      </p>
                    )}
                  </div>
                  <div className='mt-4 flex items-center justify-between text-[0.72rem] text-muted-foreground'>
                    <time dateTime={rel.publishedAt}>
                      {formatDate(rel.publishedAt ?? '')}
                    </time>
                    <span className='font-medium text-foreground/80 group-hover:text-primary'>
                      Baca selengkapnya →
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {(adjacent.prev || adjacent.next) && (
          <nav
            aria-label='Artikel sebelumnya dan selanjutnya'
            className='mt-12 grid grid-cols-1 gap-3 border-t border-border/60 pt-8 sm:grid-cols-2'
          >
            {adjacent.prev ? (
              <Link
                href={`/posts/${adjacent.prev.slug}`}
                className='group flex flex-col rounded-2xl border border-border/70 bg-card/40 p-4 transition-colors hover:border-foreground/30 hover:bg-card'
              >
                <span className='text-[0.7rem] font-medium uppercase tracking-wider text-muted-foreground'>
                  ← Artikel Sebelumnya
                </span>
                <span className='mt-1 line-clamp-2 font-serif text-sm font-bold text-foreground transition-colors group-hover:text-primary'>
                  {adjacent.prev.title || adjacent.prev.slug}
                </span>
              </Link>
            ) : (
              <div />
            )}
            {adjacent.next && (
              <Link
                href={`/posts/${adjacent.next.slug}`}
                className='group flex flex-col rounded-2xl border border-border/70 bg-card/40 p-4 text-right transition-colors hover:border-foreground/30 hover:bg-card'
              >
                <span className='text-[0.7rem] font-medium uppercase tracking-wider text-muted-foreground'>
                  Artikel Selanjutnya →
                </span>
                <span className='mt-1 line-clamp-2 font-serif text-sm font-bold text-foreground transition-colors group-hover:text-primary'>
                  {adjacent.next.title || adjacent.next.slug}
                </span>
              </Link>
            )}
          </nav>
        )}

        <PostComments slug={slug} />
      </div>

      <footer className='mx-auto mt-20 w-full max-w-6xl px-4 sm:px-6'>
        <NewsletterForm />
      </footer>
    </article>
  )
}
