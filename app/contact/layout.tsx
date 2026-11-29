import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Hubungi & Kolaborasi',
  description:
    'Hubungi Nanda Safiq Alfiansyah untuk kolaborasi proyek aplikasi web, pengembangan sistem backend, atau konsultasi Software Engineering.',
  alternates: {
    canonical: '/contact'
  },
  openGraph: {
    title: 'Hubungi & Kolaborasi | Nanda Safiq Alfiansyah',
    description:
      'Kirim pesan untuk kolaborasi proyek web modern, sistem backend, atau diskusi teknis Software Engineering.',
    type: 'website',
    url: '/contact'
  }
}

export default function ContactLayout({
  children
}: {
  children: React.ReactNode
}) {
  return children
}
