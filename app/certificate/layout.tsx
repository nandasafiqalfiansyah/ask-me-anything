import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Sertifikat & Lisensi Profesional',
  description:
    'Katalog lengkap sertifikat keahlian, kredensial terverifikasi, dan lisensi pengembangan perangkat lunak, Cloud, dan AI milik Nanda Safiq Alfiansyah.',
  alternates: {
    canonical: '/certificate'
  },
  openGraph: {
    title: 'Sertifikat & Lisensi Profesional | Nanda Safiq Alfiansyah',
    description:
      'Katalog lengkap sertifikat keahlian, kredensial terverifikasi, dan lisensi Software Engineering, Cloud, dan AI.',
    type: 'website',
    url: '/certificate',
    images: [
      {
        url: '/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'Sertifikat & Lisensi Profesional — Nanda Safiq Alfiansyah'
      }
    ]
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Sertifikat & Lisensi Profesional | Nanda Safiq Alfiansyah',
    description:
      'Lihat sertifikasi resmi Software Engineering, Cloud, dan AI beserta tautan verifikasi penerbit.',
    images: ['/opengraph-image']
  }
}

export default function CertificateLayout({
  children
}: {
  children: React.ReactNode
}) {
  return children
}
