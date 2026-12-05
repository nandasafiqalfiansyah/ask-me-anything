import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Admin Login',
  description:
    'Halaman masuk administrator portofolio Nanda Safiq Alfiansyah untuk pengelolaan artikel, proyek, sertifikasi, dan invoice.',
  robots: {
    index: false,
    follow: false
  }
}

export default function LoginLayout({
  children
}: {
  children: React.ReactNode
}) {
  return children
}
