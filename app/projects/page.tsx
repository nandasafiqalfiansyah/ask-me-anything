import type { Metadata } from 'next'
import { getProjects } from '@/lib/projects'
import { getSiteUrl, SITE_NAME } from '@/lib/site'
import ProjectsPageClient from '@/components/projects-page-client'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'Proyek & Studi Kasus Portofolio',
  description:
    'Eksplorasi proyek aplikasi web, arsitektur backend, dan studi kasus rekayasa perangkat lunak yang dibangun oleh Nanda Safiq Alfiansyah.',
  alternates: {
    canonical: '/projects'
  },
  openGraph: {
    title: 'Proyek & Studi Kasus Portofolio | Nanda Safiq Alfiansyah',
    description:
      'Eksplorasi proyek aplikasi web, arsitektur backend, dan studi kasus rekayasa perangkat lunak modern.',
    type: 'website',
    url: '/projects',
    images: [
      {
        url: '/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'Proyek & Studi Kasus Portofolio — Nanda Safiq Alfiansyah'
      }
    ]
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Proyek & Studi Kasus Portofolio | Nanda Safiq Alfiansyah',
    description:
      'Showcase proyek aplikasi web, backend skalabel, dan studi kasus pengembangan perangkat lunak.',
    images: ['/opengraph-image']
  }
}

export default async function ProjectsPage() {
  const projects = await getProjects()
  const siteUrl = getSiteUrl()

  const projectsJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${siteUrl}/projects#collection`,
        url: `${siteUrl}/projects`,
        name: `Proyek & Studi Kasus Portofolio | ${SITE_NAME}`,
        description:
          'Daftar lengkap proyek aplikasi web, arsitektur backend, dan studi kasus perangkat lunak oleh Nanda Safiq Alfiansyah.',
        inLanguage: 'id-ID',
        isPartOf: { '@id': `${siteUrl}/#website` },
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: projects.length,
          itemListElement: projects.map((project, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            url: `${siteUrl}/projects/${encodeURIComponent(project.slug)}`,
            name: project.title || project.slug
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
            name: 'Proyek',
            item: `${siteUrl}/projects`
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
          __html: JSON.stringify(projectsJsonLd).replace(/</g, '\\u003c')
        }}
      />
      <ProjectsPageClient initialProjects={projects} />
    </>
  )
}
