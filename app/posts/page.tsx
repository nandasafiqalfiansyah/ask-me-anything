import type { Metadata } from 'next'
import { getPosts } from '@/lib/posts'
import PostsPageClient from '@/components/posts-page-client'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Blog & Artikel Software Engineering',
  description:
    'Baca kumpulan artikel teknis, panduan Next.js, TypeScript, arsitektur backend, AI, dan praktik pengembangan web modern oleh Nanda Safiq Alfiansyah.',
  alternates: {
    canonical: '/posts'
  },
  openGraph: {
    title: 'Blog & Artikel Software Engineering | Nanda Safiq Alfiansyah',
    description:
      'Baca kumpulan artikel teknis, panduan Next.js, TypeScript, arsitektur backend, AI, dan praktik pengembangan web modern.',
    type: 'website',
    url: '/posts'
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Blog & Artikel Software Engineering | Nanda Safiq Alfiansyah',
    description:
      'Artikel teknis seputar Next.js, TypeScript, backend skalabel, dan rekayasa perangkat lunak modern.'
  }
}

export default async function PostsPage() {
  try {
    const posts = await getPosts()
    return <PostsPageClient initialPosts={posts || []} />
  } catch (error) {
    console.error('Error fetching posts in PostsPage:', error)
    return <PostsPageClient initialPosts={[]} />
  }
}
