'use client'

import { useEffect, useRef, useState } from 'react'
import { PostMetadata } from '@/lib/posts'
import PostsWithSearch from '@/components/posts-with-search'
import { useLanguage } from '@/lib/language-context'

export default function PostsPageClient({
  initialPosts = []
}: {
  initialPosts?: PostMetadata[]
}) {
  const { t } = useLanguage()
  const [posts, setPosts] = useState<PostMetadata[]>(initialPosts || [])
  const hasTriggeredSync = useRef(false)

  useEffect(() => {
    setPosts(initialPosts || [])
  }, [initialPosts])

  // Automatically scrape & persist fresh open-source articles every time the blog is opened
  useEffect(() => {
    if (hasTriggeredSync.current) return
    hasTriggeredSync.current = true

    let cancelled = false

    async function autoSync() {
      try {
        const res = await fetch('/api/v1/posts/sync-opensource', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ limit: 1 }),
          cache: 'no-store'
        })
        if (!res.ok || cancelled) return
        const data = await res.json()
        if (!cancelled && Array.isArray(data?.posts) && data.posts.length > 0) {
          setPosts(prev => {
            const prevBySlug = new Map(prev.map(p => [p.slug, p]))
            return (data.posts as PostMetadata[]).map(post => {
              const existing = prevBySlug.get(post.slug)
              return {
                ...post,
                viewCount: post.viewCount ?? existing?.viewCount ?? 0,
                commentCount: post.commentCount ?? existing?.commentCount ?? 0,
                likeCount: post.likeCount ?? existing?.likeCount ?? 0
              }
            })
          })
        }
      } catch {
        // Silent fallback to already rendered posts
      }
    }

    void autoSync()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <section className='pb-24 pt-36 sm:pt-40'>
      <div className='mx-auto w-full max-w-6xl px-4 sm:px-6'>
        <div className='mb-10'>
          <h1 className='font-serif text-3xl font-bold tracking-tight text-foreground sm:text-4xl'>
            {t('posts_page_title')}
          </h1>
          <p className='mt-2 text-sm text-muted-foreground'>
            {t('posts_page_sub')}
          </p>
        </div>

        <PostsWithSearch posts={posts} />
      </div>
    </section>
  )
}
