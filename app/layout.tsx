import type { Metadata } from 'next'
import { Inter, Playfair_Display } from 'next/font/google'
import { Analytics } from '@vercel/analytics/react'

import {
  getGoogleSiteVerification,
  getSiteUrl,
  SITE_DESCRIPTION,
  SITE_KEYWORDS,
  SITE_NAME,
  SITE_TITLE
} from '@/lib/site'
import { cn } from '@/lib/utils'

import './globals.css'
import Providers from '@/components/providers'
import Header from '@/components/header'
import Footer from '@/components/footer'
import AIChatAssistant from '@/components/ai-chat-assistant'
import PageViewTracker from '@/components/page-view-tracker'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  fallback: ['system-ui', 'arial']
})
const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-serif',
  fallback: ['Georgia', 'serif']
})

const siteUrl = getSiteUrl()
const googleVerification = getGoogleSiteVerification()

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: SITE_TITLE,
    template: `%s | ${SITE_NAME}`
  },
  description: SITE_DESCRIPTION,
  keywords: SITE_KEYWORDS,
  authors: [{ name: SITE_NAME, url: siteUrl }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  alternates: {
    canonical: '/',
    types: {
      'application/rss+xml': [
        { url: '/rss.xml', title: `RSS Feed — ${SITE_NAME}` }
      ],
      'application/atom+xml': [
        { url: '/feed.xml', title: `Atom Feed — ${SITE_NAME}` }
      ]
    }
  },
  openGraph: {
    type: 'website',
    locale: 'id_ID',
    url: siteUrl,
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: '/opengraph-image',
        width: 1200,
        height: 630,
        alt: SITE_TITLE
      }
    ]
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ['/opengraph-image']
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1
    }
  },
  ...(googleVerification
    ? {
        verification: {
          google: googleVerification
        }
      }
    : {}),
  icons: {
    icon: [
      { url: '/icon', sizes: '32x32', type: 'image/png' },
      { url: '/images/macos-logo.jpg', sizes: '512x512', type: 'image/jpeg' }
    ],
    shortcut: '/icon',
    apple: [
      { url: '/apple-icon', sizes: '180x180', type: 'image/png' },
      { url: '/images/macos-logo.jpg', sizes: '512x512', type: 'image/jpeg' }
    ]
  }
}

const rootJsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${siteUrl}/#website`,
      url: siteUrl,
      name: SITE_NAME,
      alternateName: 'NDAV',
      description: SITE_DESCRIPTION,
      inLanguage: 'id-ID',
      publisher: {
        '@id': `${siteUrl}/#person`
      },
      potentialAction: {
        '@type': 'SearchAction',
        target: `${siteUrl}/posts?q={search_term_string}`,
        'query-input': 'required name=search_term_string'
      }
    },
    {
      '@type': 'Person',
      '@id': `${siteUrl}/#person`,
      name: SITE_NAME,
      alternateName: 'NDAV',
      url: siteUrl,
      image: `${siteUrl}/images/macos-logo.jpg`,
      email: 'mailto:nandasafiqalfiansyah@gmail.com',
      jobTitle: 'Software Engineer',
      description: SITE_DESCRIPTION,
      alumniOf: {
        '@type': 'CollegeOrUniversity',
        name: 'Universitas Muhammadiyah Ponorogo',
        url: 'https://umpo.ac.id'
      },
      sameAs: [
        'https://github.com/nandasafiqalfiansyah',
        'https://www.linkedin.com/in/nanda-safiq-alfiansyah',
        'https://instagram.com/nandasafiqalfiansyah'
      ],
      knowsAbout: [
        'Next.js',
        'React',
        'TypeScript',
        'Node.js',
        'PostgreSQL',
        'Supabase',
        'Backend Engineering',
        'Cloud Architecture',
        'Machine Learning',
        'Shopify Development'
      ]
    }
  ]
}

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang='id' suppressHydrationWarning>
      <body
        className={cn(
          'flex min-h-screen flex-col font-sans antialiased',
          inter.variable,
          playfair.variable
        )}
      >
        <script
          type='application/ld+json'
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(rootJsonLd).replace(/</g, '\\u003c')
          }}
        />
        <Providers>
          <Header />
          <main className='grow'>{children}</main>
          <Footer />
          <AIChatAssistant />
          <PageViewTracker />
          <Analytics />
        </Providers>
      </body>
    </html>
  )
}
