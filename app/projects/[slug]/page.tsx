import Link from 'next/link'
import Image from 'next/image'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight, ChevronRight } from 'lucide-react'

import { formatDate } from '@/lib/utils'
import { getSiteUrl, SITE_NAME } from '@/lib/site'
import { buildSeoDescription, buildSeoTitle, toAbsoluteSeoImage } from '@/lib/seo'
import MDXContent from '@/components/mdx-content'
import {
  getProjectBySlug,
  getProjects,
  getProjectsForSitemap
} from '@/lib/projects'
import { getPageViewCount } from '@/lib/pageViews'
import PageViewCounter from '@/components/page-view-counter'

export const revalidate = 300

export async function generateStaticParams() {
  const projects = await getProjectsForSitemap().catch(() => [])
  return projects.map(project => ({ slug: project.slug }))
}

export async function generateMetadata({
  params
}: {
  params: { slug: string }
}): Promise<Metadata> {
  const project = await getProjectBySlug(params.slug)

  if (!project) {
    return {
      title: 'Proyek Tidak Ditemukan',
      robots: { index: false, follow: false }
    }
  }

  const { title, summary, image, author, publishedAt, tags } = project.metadata
  const siteUrl = getSiteUrl()
  const canonicalPath = `/projects/${params.slug}`
  const seoTitle = buildSeoTitle(title, params.slug)
  const seoDescription = buildSeoDescription(
    summary,
    project.content,
    `${title || params.slug} — Studi kasus proyek perangkat lunak oleh ${author || SITE_NAME}.`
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
    openGraph: {
      title,
      description: seoDescription,
      type: 'article',
      locale: 'id_ID',
      url: canonicalPath,
      siteName: SITE_NAME,
      ...(publishedAt ? { publishedTime: publishedAt } : {}),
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

export default async function Project({
  params
}: {
  params: { slug: string }
}) {
  const { slug } = params
  const project = await getProjectBySlug(slug)

  if (!project) {
    notFound()
  }

  const { metadata, content } = project
  const { title, summary, image, author, publishedAt, tags } = metadata
  const [initialViewCount, allProjects] = await Promise.all([
    getPageViewCount(`project-${slug}`),
    getProjects().catch(() => [])
  ])
  const otherProjects = allProjects.filter(p => p.slug !== slug).slice(0, 6)

  const siteUrl = getSiteUrl()
  const projectUrl = `${siteUrl}/projects/${encodeURIComponent(slug)}`
  const seoDescription = buildSeoDescription(summary, content, title || slug)
  const schemaImage = toAbsoluteSeoImage(image, siteUrl)

  const projectJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CreativeWork',
        '@id': `${projectUrl}#project`,
        name: title || slug,
        description: seoDescription,
        url: projectUrl,
        inLanguage: 'id-ID',
        image: [schemaImage],
        ...(publishedAt ? { datePublished: publishedAt } : {}),
        ...(tags && tags.length > 0 ? { keywords: tags.join(', ') } : {}),
        isPartOf: {
          '@id': `${siteUrl}/#website`
        },
        author: {
          '@type': 'Person',
          '@id': `${siteUrl}/#person`,
          name: author || SITE_NAME,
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
            name: 'Proyek',
            item: `${siteUrl}/projects`
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: title || slug,
            item: projectUrl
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
          __html: JSON.stringify(projectJsonLd).replace(/</g, '\\u003c')
        }}
      />

      <div className='mx-auto w-full max-w-6xl px-4 sm:px-6'>
        <div className='mb-8 flex flex-wrap items-center justify-between gap-3'>
          <nav
            aria-label='Breadcrumb'
            className='flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground'
          >
            <Link href='/' className='shrink-0 transition-colors hover:text-foreground'>
              Beranda
            </Link>
            <ChevronRight className='h-3.5 w-3.5 shrink-0' />
            <Link href='/projects' className='shrink-0 transition-colors hover:text-foreground'>
              Proyek
            </Link>
            <ChevronRight className='h-3.5 w-3.5 shrink-0' />
            <span className='truncate font-medium text-foreground'>{title}</span>
          </nav>

          <Link
            href='/projects'
            className='inline-flex shrink-0 items-center gap-1.5 text-xs font-light text-muted-foreground transition-colors hover:text-foreground'
          >
            <ArrowLeft className='h-3.5 w-3.5' />
            <span>Semua proyek</span>
          </Link>
        </div>

        {image && (
          <div className='relative mb-6 h-96 w-full overflow-hidden rounded-lg'>
            <Image
              src={image}
              alt={title || ''}
              className='object-cover'
              referrerPolicy='no-referrer'
              fill
            />
          </div>
        )}

        <header>
          <h1 className='title'>{title}</h1>
          <p className='mt-3 text-xs text-muted-foreground'>
            {author || SITE_NAME} / {formatDate(publishedAt ?? '')}
          </p>
          <PageViewCounter
            pageKey={`project-${slug}`}
            initialCount={initialViewCount}
            className='mt-1 text-xs text-muted-foreground'
          />
        </header>

        <div className='prose mt-16 max-w-none dark:prose-invert'>
          <MDXContent source={content} />
        </div>

        {otherProjects.length > 0 && (
          <section
            aria-labelledby='other-projects-heading'
            className='mt-16 border-t border-border/60 pt-10'
          >
            <div className='mb-6 flex items-baseline justify-between gap-4'>
              <h2
                id='other-projects-heading'
                className='font-serif text-2xl font-bold tracking-tight text-foreground'
              >
                Proyek Lainnya
              </h2>
              <Link
                href='/projects'
                className='inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground'
              >
                <span>Semua proyek</span>
                <ArrowRight className='h-3.5 w-3.5' />
              </Link>
            </div>

            <div className='grid grid-cols-1 gap-4 sm:grid-cols-3'>
              {otherProjects.map(item => (
                <Link
                  key={item.slug}
                  href={`/projects/${item.slug}`}
                  className='group flex flex-col justify-between rounded-2xl border border-border/70 bg-card/50 p-5 transition-all hover:border-foreground/30 hover:bg-card'
                >
                  <div>
                    <h3 className='font-serif text-base font-bold leading-snug text-foreground transition-colors group-hover:text-primary'>
                      {item.title || item.slug}
                    </h3>
                    {item.summary && (
                      <p className='mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground'>
                        {item.summary}
                      </p>
                    )}
                  </div>
                  <span className='mt-4 text-xs font-medium text-foreground/80 group-hover:text-primary'>
                    Lihat studi kasus →
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </article>
  )
}
