'use client'

import { useEffect, useRef, useState } from 'react'
import { PostMetadata } from '@/lib/posts'
import PostsWithSearch from '@/components/posts-with-search'
import { useLanguage } from '@/lib/language-context'

export default function PostsPageClient({
  initialPosts = [],
  initialHasMore = false,
  initialTotal = 0
}: {
  initialPosts?: PostMetadata[]
  initialHasMore?: boolean
  initialTotal?: number
}) {
  const { t } = useLanguage()
  const [posts, setPosts] = useState<PostMetadata[]>(initialPosts || [])
  const [hasMore, setHasMore] = useState(initialHasMore)
  const [total, setTotal] = useState(initialTotal)
  const [loadingMore, setLoadingMore] = useState(false)
  const hasTriggeredSync = useRef(false)

  useEffect(() => {
    setPosts(initialPosts || [])
    setHasMore(initialHasMore)
    setTotal(initialTotal)
  }, [initialPosts, initialHasMore, initialTotal])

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
        if (
          !cancelled &&
          Array.isArray(data?.addedPosts) &&
          data.addedPosts.length > 0
        ) {
          setPosts(prev => {
            const prevBySlug = new Map(prev.map(p => [p.slug, p]))
            const added = (data.addedPosts as PostMetadata[]).map(post => {
              const existing = prevBySlug.get(post.slug)
              return {
                ...post,
                viewCount: post.viewCount ?? existing?.viewCount ?? 0,
                commentCount: post.commentCount ?? existing?.commentCount ?? 0,
                likeCount: post.likeCount ?? existing?.likeCount ?? 0
              }
            })
            return [
              ...added,
              ...prev.filter(
                post => !added.some(item => item.slug === post.slug)
              )
            ]
          })
          setTotal(prev => prev + data.addedPosts.length)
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

  async function loadMore() {
    if (loadingMore || !hasMore) return
    setLoadingMore(true)
    try {
      const page = Math.floor(posts.length / 24) + 1
      const res = await fetch(`/api/v1/posts?public=1&page=${page}&limit=24`, {
        cache: 'no-store'
      })
      if (!res.ok) throw new Error('Failed to load more posts')
      const data = await res.json()
      if (!Array.isArray(data?.posts)) return
      setPosts(prev => [
        ...prev,
        ...data.posts.filter(
          (post: PostMetadata) => !prev.some(item => item.slug === post.slug)
        )
      ])
      setHasMore(Boolean(data.hasMore))
      if (typeof data.total === 'number') setTotal(data.total)
    } catch {
      // Keep the existing articles visible if an additional page fails.
    } finally {
      setLoadingMore(false)
    }
  }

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

        <PostsWithSearch
          posts={posts}
          totalPosts={total}
          hasMore={hasMore}
          loadingMore={loadingMore}
          onLoadMore={loadMore}
        />
      </div>
    </section>
  )
}
