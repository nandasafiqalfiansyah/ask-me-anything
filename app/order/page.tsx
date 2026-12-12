import type { Metadata } from 'next'
import ServicesCatalog from '@/components/services-catalog'
import { getFastworkServices } from '@/lib/fastwork-services'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Pesan Proyek & Jasa Pembuatan Website',
  description:
    'Kirim brief proyek website, aplikasi web, backend skalabel, atau integrasi AI kepada Nanda Safiq Alfiansyah melalui layanan profesional Fastwork.',
  alternates: {
    canonical: '/order'
  },
  robots: {
    index: true,
    follow: true
  },
  openGraph: {
    title: 'Pesan Proyek & Jasa Pembuatan Website | NDAV',
    description:
      'Kirim brief proyek website, aplikasi web, backend skalabel, atau integrasi AI kepada Nanda Safiq Alfiansyah.',
    type: 'website',
    url: '/order',
    images: [
      {
        url: '/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'Pesan Proyek & Jasa Pembuatan Website — Nanda Safiq Alfiansyah'
      }
    ]
  }
}

export default async function OrderPage() {
  const services = await getFastworkServices()
  return <ServicesCatalog services={services} />
}
