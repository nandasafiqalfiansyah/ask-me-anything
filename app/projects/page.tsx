import Link from 'next/link'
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
    title: 'Proyek & Studi Kasus Portofolio | NDAV',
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
    title: 'Proyek & Studi Kasus Portofolio | NDAV',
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

      <section
        aria-labelledby='engineering-approach-heading'
        className='mx-auto w-full max-w-6xl px-4 pb-20 sm:px-6'
      >
        <div className='rounded-2xl border border-border/60 bg-card/40 p-6 sm:p-8'>
          <h2
            id='engineering-approach-heading'
            className='font-serif text-xl font-bold tracking-tight text-foreground sm:text-2xl'
          >
            Pendekatan Rekayasa Perangkat Lunak
          </h2>
          <p className='mt-3 max-w-3xl text-xs leading-relaxed text-muted-foreground sm:text-sm'>
            Setiap studi kasus di halaman ini dirancang dengan fokus pada keandalan sistem,
            performa rendering, keamanan data, serta kemudahan pemeliharaan jangka panjang.
            Teknologi inti yang umum digunakan mencakup Next.js, React, TypeScript, Node.js,
            PostgreSQL, Supabase, integrasi API, serta alur deployment cloud modern.
          </p>
          <div className='mt-5 grid grid-cols-1 gap-4 border-t border-border/50 pt-5 sm:grid-cols-3'>
            <div>
              <h3 className='text-xs font-semibold text-foreground sm:text-sm'>
                Arsitektur Web &amp; Performa
              </h3>
              <p className='mt-1 text-xs leading-relaxed text-muted-foreground'>
                Penerapan Server Components, caching terukur, dan optimasi Core Web Vitals agar
                setiap halaman memuat cepat di perangkat desktop maupun mobile.
              </p>
            </div>
            <div>
              <h3 className='text-xs font-semibold text-foreground sm:text-sm'>
                Backend Skalabel &amp; Data
              </h3>
              <p className='mt-1 text-xs leading-relaxed text-muted-foreground'>
                Perancangan skema database relasional, validasi input ketat, serta API yang bersih
                untuk menjaga konsistensi dan keamanan transaksi aplikasi.
              </p>
            </div>
            <div>
              <h3 className='text-xs font-semibold text-foreground sm:text-sm'>
                Integrasi AI &amp; Otomasi
              </h3>
              <p className='mt-1 text-xs leading-relaxed text-muted-foreground'>
                Pemanfaatan model AI, alur kerja otomatis, serta dokumentasi teknis yang rapi guna
                mempercepat proses pengembangan produk digital.
              </p>
            </div>
          </div>
          <p className='mt-5 max-w-3xl text-xs leading-relaxed text-muted-foreground sm:text-sm'>
            Ingin membaca pembahasan teknis lebih mendalam di balik arsitektur dan eksperimen
            kode? Kunjungi{' '}
            <Link
              href='/posts'
              className='font-medium text-foreground underline underline-offset-4 hover:text-primary'
            >
              blog artikel teknis
            </Link>
            , lihat daftar{' '}
            <Link
              href='/certificate'
              className='font-medium text-foreground underline underline-offset-4 hover:text-primary'
            >
              sertifikasi profesional
            </Link>
            , atau{' '}
            <Link
              href='/contact'
              className='font-medium text-foreground underline underline-offset-4 hover:text-primary'
            >
              hubungi saya untuk kolaborasi proyek
            </Link>
            .
          </p>
        </div>
      </section>
    </>
  )
}
