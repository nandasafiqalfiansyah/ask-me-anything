import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Kebijakan Privasi',
  description:
    'Kebijakan privasi dan pengelolaan data pengunjung pada situs portofolio dan blog Nanda Safiq Alfiansyah.',
  alternates: {
    canonical: '/privacy'
  }
}

export default function PrivacyLayout({
  children
}: {
  children: React.ReactNode
}) {
  return children
}
