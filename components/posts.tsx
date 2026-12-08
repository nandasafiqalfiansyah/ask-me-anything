'use client'

import React, { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { PostMetadata } from '@/lib/posts'
import { formatDate } from '@/lib/utils'
import { useLanguage } from '@/lib/language-context'
import { ResilientCoverImage } from '@/components/ndav-default-banner'
import {
  Sparkles,
  Bookmark,
  BookmarkCheck,
  Share2,
  Heart,
  MessageCircle,
  Eye,
  Check,
  ExternalLink,
  Flame,
  X
} from 'lucide-react'

interface PostsProps {
  posts: PostMetadata[]
  bookmarkedSlugs?: string[]
  onBookmarkChange?: (slugs: string[]) => void
}

function formatCompactCount(rawValue?: number | null): string {
  const value = Math.max(0, Math.floor(Number(rawValue) || 0))
  if (value < 1_000) return String(value)
  if (value < 1_000_000) {
    const k = value / 1_000
    return `${k >= 100 ? Math.round(k) : Number(k.toFixed(1))}K`
  }
  if (value < 1_000_000_000) {
    const m = value / 1_000_000
    return `${m >= 100 ? Math.round(m) : Number(m.toFixed(1))}M`
  }
  const b = value / 1_000_000_000
  return `${b >= 100 ? Math.round(b) : Number(b.toFixed(1))}B`
}

function getOrCreateVoterId(): string {
  try {
    let id = localStorage.getItem('portfolio_voter_id')
    if (id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
      return id
    }
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      id = crypto.randomUUID()
    } else {
      id = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
        const r = (Math.random() * 16) | 0
        const v = c === 'x' ? r : (r & 0x3) | 0x8
        return v.toString(16)
      })
    }
    localStorage.setItem('portfolio_voter_id', id)
    return id
  } catch {
    return '00000000-0000-4000-8000-000000000000'
  }
}

export default function Posts({ posts, bookmarkedSlugs, onBookmarkChange }: PostsProps) {
  const { language } = useLanguage()
  const [mounted, setMounted] = useState(false)
  const [lightboxImage, setLightboxImage] = useState<{
    src?: string | null
    title: string
    author?: string
    publishedAt?: string
    readTime?: string
  } | null>(null)
  const [likes, setLikes] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {}
    posts.forEach(p => {
      if (p.slug) initial[p.slug] = p.likeCount ?? 0
    })
    return initial
  })
  const [likedPosts, setLikedPosts] = useState<string[]>([])
  const [pendingLikes, setPendingLikes] = useState<Record<string, boolean>>({})
  const [bookmarked, setBookmarked] = useState<string[]>(bookmarkedSlugs || [])
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null)

  const externalBookmarksKey = bookmarkedSlugs ? bookmarkedSlugs.join('|') : null
  const slugsKey = posts.map(p => p.slug).filter(Boolean).join(',')

  useEffect(() => {
    if (bookmarkedSlugs) {
      setBookmarked(bookmarkedSlugs)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalBookmarksKey])

  // Load bookmarks and the current browser's liked articles once on mount.
  useEffect(() => {
    setMounted(true)
    try {
      const savedBookmarks = localStorage.getItem('portfolio_bookmarked_posts')
      if (savedBookmarks) {
        const parsed = JSON.parse(savedBookmarks)
        setBookmarked(parsed)
        onBookmarkChange?.(parsed)
      }
      const savedLikes = localStorage.getItem('portfolio_liked_posts')
      if (savedLikes) setLikedPosts(JSON.parse(savedLikes))
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Fetch real like counts & this visitor's liked status in a single batched request.
  useEffect(() => {
    if (!slugsKey) return
    let cancelled = false
    const voterId = getOrCreateVoterId()

    fetch(
      `/api/v1/posts/likes?slugs=${encodeURIComponent(slugsKey)}&voterId=${encodeURIComponent(voterId)}`,
      { cache: 'no-store' }
    )
      .then(res => (res.ok ? res.json() : null))
      .then((result: { likes?: Record<string, number>; likedSlugs?: string[] } | null) => {
        if (cancelled || !result) return
        if (result.likes) {
          setLikes(prev => ({ ...prev, ...result.likes }))
        }
        if (Array.isArray(result.likedSlugs)) {
          const visibleSlugs = new Set(slugsKey.split(','))
          setLikedPosts(prev => {
            const preserved = prev.filter(s => !visibleSlugs.has(s))
            const merged = Array.from(new Set([...preserved, ...result.likedSlugs!]))
            try {
              localStorage.setItem('portfolio_liked_posts', JSON.stringify(merged))
            } catch {}
            return merged
          })
        }
      })
      .catch(() => {})

    return () => {
      cancelled = true
    }
  }, [slugsKey])

  const toggleBookmark = (e: React.MouseEvent, slug: string) => {
    e.preventDefault()
    e.stopPropagation()
    const next = bookmarked.includes(slug)
      ? bookmarked.filter(s => s !== slug)
      : [...bookmarked, slug]
    setBookmarked(next)
    try {
      localStorage.setItem('portfolio_bookmarked_posts', JSON.stringify(next))
    } catch {}
    onBookmarkChange?.(next)
  }

  const handleLike = async (e: React.MouseEvent, slug: string) => {
    e.preventDefault()
    e.stopPropagation()
    if (pendingLikes[slug]) return

    const wasLiked = likedPosts.includes(slug)
    const prevCount = likes[slug] ?? 0
    const optimisticLiked = wasLiked
      ? likedPosts.filter(item => item !== slug)
      : [...likedPosts, slug]
    const optimisticCount = Math.max(0, prevCount + (wasLiked ? -1 : 1))

    setPendingLikes(prev => ({ ...prev, [slug]: true }))
    setLikedPosts(optimisticLiked)
    setLikes(prev => ({ ...prev, [slug]: optimisticCount }))

    try {
      const response = await fetch('/api/v1/posts/likes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug,
          voterId: getOrCreateVoterId(),
          action: 'toggle'
        })
      })
      if (!response.ok) throw new Error('Like failed')
      const result = (await response.json()) as { likes?: number; liked?: boolean }
      const confirmedLiked = Boolean(result.liked)
      const confirmedCount = Number(result.likes ?? optimisticCount)

      setLikes(prev => ({ ...prev, [slug]: confirmedCount }))
      setLikedPosts(prev => {
        const next = confirmedLiked
          ? Array.from(new Set([...prev, slug]))
          : prev.filter(item => item !== slug)
        try {
          localStorage.setItem('portfolio_liked_posts', JSON.stringify(next))
        } catch {}
        return next
      })
    } catch {
      setLikedPosts(prev =>
        wasLiked
          ? Array.from(new Set([...prev, slug]))
          : prev.filter(item => item !== slug)
      )
      setLikes(prev => ({ ...prev, [slug]: prevCount }))
    } finally {
      setPendingLikes(prev => {
        const next = { ...prev }
        delete next[slug]
        return next
      })
    }
  }

  const handleShare = (e: React.MouseEvent, slug: string) => {
    e.preventDefault()
    e.stopPropagation()
    if (typeof window !== 'undefined') {
      const url = `${window.location.origin}/posts/${slug}`
      navigator.clipboard.writeText(url)
      setCopiedSlug(slug)
      setTimeout(() => setCopiedSlug(null), 2000)
    }
  }

  const closeLightbox = useCallback(() => setLightboxImage(null), [])

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') closeLightbox()
    }
    if (lightboxImage) {
      document.addEventListener('keydown', handleKey)
      document.body.style.overflow = 'hidden'
    }
    return () => {
      document.removeEventListener('keydown', handleKey)
      document.body.style.overflow = ''
    }
  }, [lightboxImage, closeLightbox])

  // Estimate reading time from summary or title
  const getReadTime = (summary?: string) => {
    const words = (summary || '').split(/\s+/).length
    const minutes = Math.max(2, Math.ceil(words / 40) + 1)
    return `${minutes} min read`
  }

  // Derive publication or topic category
  const getTopic = (post: PostMetadata) => {
    if (post.tags && post.tags.length > 0) return post.tags[0]
    const lower = (post.title + ' ' + (post.summary || '')).toLowerCase()
    if (lower.includes('next.js') || lower.includes('react')) return 'Next.js & Web'
    if (lower.includes('astro')) return 'Astro.js'
    if (lower.includes('ai') || lower.includes('machine learning') || lower.includes('model')) return 'AI & Machine Learning'
    if (lower.includes('shopify')) return 'Shopify Development'
    if (lower.includes('backend') || lower.includes('distributed')) return 'Backend Systems'
    return 'Software Engineering'
  }

  if (!posts || posts.length === 0) {
    return (
      <div className='rounded-2xl border border-dashed border-border/80 p-12 text-center'>
        <p className='text-sm text-muted-foreground'>
          Belum ada artikel yang sesuai dengan filter pencarian.
        </p>
      </div>
    )
  }

  return (
    <>
      <div className='space-y-6 sm:space-y-8'>
        {posts.map((post, idx) => {
          const isBookmarked = mounted && bookmarked.includes(post.slug)
          const topic = getTopic(post)
          const isLiked = mounted && likedPosts.includes(post.slug)

          return (
            <article
              key={post.slug || idx}
              className='group relative border-b border-border/60 pb-7 sm:pb-8 last:border-b-0'
            >
              {/* 1. Top Author & Publication Row (Medium style) */}
              <div className='flex items-center gap-2 mb-2.5 text-xs text-muted-foreground'>
                <div className='flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-primary/30 to-primary/10 text-[0.65rem] font-bold text-primary'>
                  {(post.author || 'N')[0].toUpperCase()}
                </div>
                <div className='flex flex-wrap items-center gap-1.5 truncate'>
                  <span className='font-medium text-foreground/80'>
                    In <span className='text-foreground font-semibold'>{topic}</span>
                  </span>
                  <span>by</span>
                  <span className='font-medium text-foreground/80'>
                    {post.author || 'Nanda Safiq'}
                  </span>
                  <span aria-hidden='true'>·</span>
                  {post.publishedAt && <time>{formatDate(post.publishedAt)}</time>}
                </div>
              </div>

              {/* 2. Main Content Body: Title + Excerpt on left, Image on right */}
              <div className='flex items-start justify-between gap-4 sm:gap-6'>
                <div className='flex-1 min-w-0 pr-1'>
                  <Link href={`/posts/${post.slug}`} className='block group-hover:text-primary transition-colors'>
                    <h2 className='font-serif text-lg sm:text-xl lg:text-2xl font-bold leading-snug tracking-tight text-foreground line-clamp-2'>
                      {post.title}
                    </h2>

                    {post.summary && (
                      <p className='mt-2 text-xs sm:text-sm leading-relaxed text-muted-foreground line-clamp-2'>
                        {post.summary}
                      </p>
                    )}
                  </Link>

                  {/* 3. Bottom Action Bar (Medium style) */}
                  <div className='mt-4 flex flex-wrap items-center justify-between gap-x-2 gap-y-2 text-xs text-muted-foreground'>
                    <div className='flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 sm:gap-x-4'>
                      {/* Star / Recommended Icon */}
                      <span className='flex shrink-0 items-center text-amber-500' title='Pilihan Rekomendasi'>
                        <Sparkles className='h-3.5 w-3.5' />
                      </span>

                      {/* Claps / Likes */}
                      <button
                        type='button'
                        onClick={(e) => void handleLike(e, post.slug)}
                        disabled={Boolean(pendingLikes[post.slug])}
                        title={`${(likes[post.slug] ?? post.likeCount ?? 0).toLocaleString('id-ID')} suka — ${isLiked ? 'Batalkan suka' : 'Sukai artikel'}`}
                        aria-label={isLiked ? 'Batalkan suka artikel' : 'Sukai artikel'}
                        aria-pressed={isLiked}
                        className={`flex shrink-0 items-center gap-1 whitespace-nowrap transition-colors hover:text-foreground active:scale-95 disabled:opacity-60 ${
                          isLiked ? 'text-rose-500 font-semibold' : ''
                        }`}
                      >
                        <Heart className={`h-3.5 w-3.5 shrink-0 transition-transform ${isLiked ? 'fill-rose-500 text-rose-500 scale-110' : ''}`} />
                        <span className='font-mono text-[0.72rem] tabular-nums'>
                          {formatCompactCount(likes[post.slug] ?? post.likeCount ?? 0)}
                        </span>
                      </button>

                      {/* Real Comment Count */}
                      <Link
                        href={`/posts/${post.slug}#comments`}
                        className='flex shrink-0 items-center gap-1 whitespace-nowrap transition-colors hover:text-foreground'
                        title={`${(post.commentCount ?? 0).toLocaleString('id-ID')} komentar`}
                      >
                        <MessageCircle className='h-3.5 w-3.5 shrink-0' />
                        <span className='font-mono text-[0.72rem] tabular-nums'>
                          {formatCompactCount(post.commentCount ?? 0)}
                        </span>
                      </Link>

                      {/* Real View Count */}
                      <span
                        className='flex shrink-0 items-center gap-1 whitespace-nowrap text-muted-foreground/90'
                        title={`${(post.viewCount ?? 0).toLocaleString('id-ID')} kali dibaca`}
                      >
                        <Eye className='h-3.5 w-3.5 shrink-0' />
                        <span className='font-mono text-[0.72rem] tabular-nums'>
                          {formatCompactCount(post.viewCount ?? 0)}
                        </span>
                      </span>

                      {/* Read time */}
                      <span className='hidden shrink-0 whitespace-nowrap text-[0.7rem] text-muted-foreground/80 sm:inline-block'>
                        {getReadTime(post.summary)}
                      </span>
                    </div>

                    {/* Right side actions: Bookmark & Share */}
                    <div className='flex shrink-0 items-center gap-1.5 sm:gap-2'>
                      {/* Bookmark Button */}
                      <button
                        onClick={(e) => toggleBookmark(e, post.slug)}
                        title={isBookmarked ? 'Hapus dari daftar bacaan' : 'Simpan ke daftar bacaan'}
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                          isBookmarked
                            ? 'text-primary bg-primary/10'
                            : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                        }`}
                      >
                        {isBookmarked ? (
                          <BookmarkCheck className='h-4 w-4' />
                        ) : (
                          <Bookmark className='h-4 w-4' />
                        )}
                      </button>

                      {/* Share Button */}
                      <button
                        onClick={(e) => handleShare(e, post.slug)}
                        title='Salin link artikel'
                        className='inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors'
                      >
                        {copiedSlug === post.slug ? (
                          <Check className='h-3.5 w-3.5 text-emerald-500' />
                        ) : (
                          <Share2 className='h-3.5 w-3.5' />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right Column: Article Thumbnail Image (with NDAV editorial fallback) */}
                <div
                  onClick={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    setLightboxImage({
                      src: post.image,
                      title: post.title || post.slug,
                      author: post.author,
                      publishedAt: post.publishedAt,
                      readTime: getReadTime(post.summary)
                    })
                  }}
                  className='relative h-20 w-28 sm:h-24 sm:w-36 md:h-28 md:w-44 shrink-0 cursor-pointer overflow-hidden rounded-xl border border-border/60 bg-muted shadow-xs transition-transform duration-300 hover:scale-[1.02]'
                >
                  <ResilientCoverImage
                    src={post.image}
                    title={post.title || post.slug}
                    alt={post.title || ''}
                    author={post.author}
                    publishedAt={post.publishedAt}
                    readTime={getReadTime(post.summary)}
                    variant='thumbnail'
                    imgClassName='transition-transform duration-300 group-hover:scale-[1.04]'
                  />
                </div>
              </div>
            </article>
          )
        })}
      </div>

      {/* Lightbox Modal */}
      <AnimatePresence>
        {lightboxImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className='fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm'
            onClick={closeLightbox}
          >
            <button
              onClick={closeLightbox}
              className='absolute right-4 top-4 z-50 rounded-full bg-white/10 p-2 text-white transition-colors hover:bg-white/20'
              aria-label='Close lightbox'
            >
              <X className='h-6 w-6' />
            </button>
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className='relative aspect-[2/1] w-[90vw] max-w-4xl overflow-hidden rounded-xl shadow-2xl'
              onClick={(e) => e.stopPropagation()}
            >
              <ResilientCoverImage
                src={lightboxImage.src}
                title={lightboxImage.title}
                alt={lightboxImage.title}
                author={lightboxImage.author}
                publishedAt={lightboxImage.publishedAt}
                readTime={lightboxImage.readTime}
                variant='banner'
                priority
                imgClassName='object-contain bg-black/40'
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
