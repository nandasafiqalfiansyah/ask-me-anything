import type { Metadata } from 'next'
import { getProjects } from '@/lib/projects'
import ProjectsPageClient from '@/components/projects-page-client'

export const dynamic = 'force-dynamic'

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
    url: '/projects'
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Proyek & Studi Kasus Portofolio | Nanda Safiq Alfiansyah',
    description:
      'Showcase proyek aplikasi web, backend skalabel, dan studi kasus pengembangan perangkat lunak.'
  }
}

export default async function ProjectsPage() {
  const projects = await getProjects()

  return <ProjectsPageClient initialProjects={projects} />
}
