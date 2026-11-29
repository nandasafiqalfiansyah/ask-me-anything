import Link from 'next/link'
import Image from 'next/image'
import type { Metadata } from 'next'

import { formatDate } from '@/lib/utils'
import { getSiteUrl, SITE_NAME } from '@/lib/site'
import MDXContent from '@/components/mdx-content'
import { ArrowLeftIcon } from '@radix-ui/react-icons'
import { getProjectBySlug, getProjects } from '@/lib/projects'
import { notFound } from 'next/navigation'
import { getPageViewCount } from '@/lib/pageViews'
import PageViewCounter from '@/components/page-view-counter'

export const dynamic = 'force-dynamic'

export async function generateStaticParams() {
  const projects = await getProjects()
  const slugs = projects.map(project => ({ slug: project.slug }))

  return slugs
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

  const { title, summary, image, author, publishedAt } = project.metadata
  const canonicalPath = `/projects/${params.slug}`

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
  const { title, summary, image, author, publishedAt } = metadata
  const initialViewCount = await getPageViewCount(`project-${slug}`)
  const siteUrl = getSiteUrl()
  const projectUrl = `${siteUrl}/projects/${slug}`

  const projectJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CreativeWork',
        name: title,
        description: summary || title,
        url: projectUrl,
        ...(image ? { image: [image] } : {}),
        ...(publishedAt ? { datePublished: publishedAt } : {}),
        author: {
          '@type': 'Person',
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
    <section className='pb-24 pt-32'>
      <script
        type='application/ld+json'
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(projectJsonLd).replace(/</g, '\\u003c')
        }}
      />

      <div className='mx-auto w-full max-w-6xl px-4 sm:px-6'>
        <Link
          href='/projects'
          className='mb-8 inline-flex items-center gap-2 text-sm font-light text-muted-foreground transition-colors hover:text-foreground'
        >
          <ArrowLeftIcon className='h-5 w-5' />
          <span>Back to projects</span>
        </Link>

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
            {author} / {formatDate(publishedAt ?? '')}
          </p>
          <PageViewCounter
            pageKey={`project-${slug}`}
            initialCount={initialViewCount}
            className='mt-1 text-xs text-muted-foreground'
          />
        </header>

        <main className='prose mt-16 dark:prose-invert'>
          <MDXContent source={content} />
        </main>
      </div>
    </section>
  )
}
