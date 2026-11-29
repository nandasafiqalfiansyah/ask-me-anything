'use client'

import React from 'react'
import Link from 'next/link'
import { PostMetadata } from '@/lib/posts'
import { formatDate } from '@/lib/utils'
import {
  Sparkles,
  TrendingUp,
  ArrowRight,
  Award,
  Bookmark,
  Rss,
  X
} from 'lucide-react'

export type TopicDefinition = {
  label: string
  keywords: string[]
}

export const BLOG_TOPICS: TopicDefinition[] = [
  { label: 'Next.js & React', keywords: ['next.js', 'nextjs', 'react', 'app router', 'ssr', 'rsc'] },
  { label: 'TypeScript', keywords: ['typescript', 'javascript', 'ts', 'js', 'node'] },
  { label: 'Web & UI', keywords: ['web', 'astro', 'mdx', 'css', 'frontend', 'html', 'ui', 'markdown'] },
  { label: 'Backend & API', keywords: ['backend', 'api', 'laravel', 'php', 'distributed', 'server', 'cache', 'database', 'postgresql', 'sql'] },
  { label: 'AI & ML', keywords: ['ai', 'machine learning', 'ml', 'llm', 'model', 'agent', 'tensorflow'] },
  { label: 'Cloud & DevOps', keywords: ['cloud', 'devops', 'docker', 'aws', 'gcp', 'kubernetes', 'deploy', 'ci/cd'] },
  { label: 'Shopify Dev', keywords: ['shopify', 'e-commerce', 'ecommerce', 'store', 'liquid'] },
  { label: 'Open Source', keywords: ['open-source', 'opensource', 'open source', 'github', 'dev community'] }
]

export function matchesBlogTopic(post: PostMetadata, topicLabel: string): boolean {
  const haystack = [
    post.title || '',
    post.summary || '',
    post.author || '',
    ...(post.tags || [])
  ]
    .join(' ')
    .toLowerCase()

  const def = BLOG_TOPICS.find(t => t.label === topicLabel)
  if (!def) {
    return haystack.includes(topicLabel.toLowerCase())
  }

  return def.keywords.some(keyword => haystack.includes(keyword))
}

interface BlogSidebarProps {
  posts?: PostMetadata[]
  selectedTopic?: string | null
  onSelectTopic?: (topic: string | null) => void
  onSelectAuthor?: (author: string) => void
  onShowFeatured?: () => void
  onSortPopular?: () => void
  bookmarkedSlugs?: string[]
  onRemoveBookmark?: (slug: string) => void
  showSavedOnly?: boolean
  onToggleSavedOnly?: () => void
  activeAuthor?: string
}

export default function BlogSidebar({
  posts = [],
  selectedTopic = null,
  onSelectTopic,
  onSelectAuthor,
  onShowFeatured,
  onSortPopular,
  bookmarkedSlugs = [],
  onRemoveBookmark,
  showSavedOnly = false,
  onToggleSavedOnly,
  activeAuthor = 'all'
}: BlogSidebarProps) {
  const safePosts = Array.isArray(posts) ? posts.filter(Boolean) : []

  // Staff Picks: up to 3 curated posts
  const staffPicks = safePosts.slice(0, 3)

  // Trending: top 4 sorted by view count
  const trendingPosts = [...safePosts]
    .sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0))
    .slice(0, 4)

  // Saved / bookmarked posts resolved from current posts list
  const bookmarkedPosts = safePosts.filter(p => bookmarkedSlugs.includes(p.slug))

  return (
    <aside className='space-y-8'>
      {/* 1. Staff Picks */}
      <div className='space-y-3.5'>
        <div className='flex items-center gap-2'>
          <Award className='h-4 w-4 text-primary' />
          <h3 className='text-sm font-semibold tracking-tight text-foreground'>
            Staff Picks
          </h3>
        </div>

        <div className='space-y-3.5'>
          {staffPicks.map((post, idx) => {
            const authorName = post.author || 'Nanda Safiq'
            const initial = (authorName.trim()[0] || 'N').toUpperCase()
            const isActiveAuthor = activeAuthor === authorName
            return (
              <div key={post.slug || `pick-${idx}`} className='group space-y-1'>
                <button
                  type='button'
                  onClick={() => onSelectAuthor?.(authorName)}
                  title={`Filter artikel oleh ${authorName}`}
                  className={`flex items-center gap-2 text-xs transition-colors hover:text-foreground ${
                    isActiveAuthor ? 'text-primary font-semibold' : 'text-muted-foreground'
                  }`}
                >
                  <div className='flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[0.65rem] font-bold text-primary'>
                    {initial}
                  </div>
                  <span className='truncate font-medium'>
                    {authorName}
                  </span>
                </button>

                <Link
                  href={`/posts/${post.slug || ''}`}
                  className='block line-clamp-2 font-serif text-sm font-bold leading-snug text-foreground transition-colors group-hover:text-primary'
                >
                  {post.title || 'Untitled Post'}
                </Link>

                <div className='flex items-center gap-1.5 text-[0.7rem] text-muted-foreground'>
                  <Sparkles className='h-3 w-3 shrink-0 text-amber-500' />
                  {post.publishedAt && <time>{formatDate(post.publishedAt)}</time>}
                </div>
              </div>
            )
          })}
        </div>

        <button
          type='button'
          onClick={() => onShowFeatured?.()}
          className='inline-flex items-center gap-1 pt-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground'
        >
          <span>Lihat semua pilihan</span>
          <ArrowRight className='h-3 w-3' />
        </button>
      </div>

      <div className='border-t border-border/60' />

      {/* 2. Recommended Topics */}
      <div className='space-y-3'>
        <div className='flex items-center justify-between gap-2'>
          <h3 className='text-sm font-semibold tracking-tight text-foreground'>
            Recommended Topics
          </h3>
          {selectedTopic && (
            <button
              type='button'
              onClick={() => onSelectTopic?.(null)}
              className='text-[0.7rem] font-medium text-muted-foreground transition-colors hover:text-foreground'
            >
              Reset
            </button>
          )}
        </div>
        <p className='text-xs text-muted-foreground'>
          Filter artikel berdasarkan topik keahlian
        </p>
        <div className='flex flex-wrap gap-2 pt-1'>
          {BLOG_TOPICS.map(topic => {
            const isSelected = selectedTopic === topic.label
            const matchCount = safePosts.filter(p => matchesBlogTopic(p, topic.label)).length
            return (
              <button
                key={topic.label}
                type='button'
                onClick={() => onSelectTopic?.(isSelected ? null : topic.label)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                  isSelected
                    ? 'bg-foreground font-semibold text-background shadow-xs'
                    : 'border border-border/50 bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <span>{topic.label}</span>
                {matchCount > 0 && (
                  <span
                    className={`font-mono text-[0.65rem] ${
                      isSelected ? 'text-background/75' : 'text-muted-foreground/70'
                    }`}
                  >
                    {matchCount}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      <div className='border-t border-border/60' />

      {/* 3. Reading List / Bookmarks */}
      <div className='space-y-3'>
        <div className='flex items-center justify-between gap-2'>
          <div className='flex items-center gap-2'>
            <Bookmark className='h-4 w-4 text-primary' />
            <h3 className='text-sm font-semibold tracking-tight text-foreground'>
              Daftar Bacaan
            </h3>
            {bookmarkedPosts.length > 0 && (
              <span className='rounded-full bg-muted px-2 py-0.5 font-mono text-[0.65rem] text-muted-foreground'>
                {bookmarkedPosts.length}
              </span>
            )}
          </div>

          {bookmarkedPosts.length > 0 && (
            <button
              type='button'
              onClick={() => onToggleSavedOnly?.()}
              className={`rounded-full px-2.5 py-1 text-[0.68rem] font-medium transition-colors ${
                showSavedOnly
                  ? 'bg-foreground text-background'
                  : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              {showSavedOnly ? 'Semua' : 'Filter'}
            </button>
          )}
        </div>

        {bookmarkedPosts.length > 0 ? (
          <div className='space-y-2.5'>
            {bookmarkedPosts.map(post => (
              <div
                key={post.slug}
                className='group flex items-start justify-between gap-2 rounded-xl border border-border/60 bg-card/50 p-2.5 transition-colors hover:border-border'
              >
                <Link
                  href={`/posts/${post.slug}`}
                  className='min-w-0 flex-1 line-clamp-2 font-serif text-xs font-semibold leading-snug text-foreground transition-colors group-hover:text-primary'
                >
                  {post.title || 'Untitled Post'}
                </Link>
                <button
                  type='button'
                  onClick={() => onRemoveBookmark?.(post.slug)}
                  title='Hapus dari daftar bacaan'
                  aria-label='Hapus dari daftar bacaan'
                  className='shrink-0 rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground'
                >
                  <X className='h-3 w-3' />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className='text-xs leading-relaxed text-muted-foreground'>
            Klik ikon simpan pada artikel mana pun untuk menambahkannya ke daftar bacaan Anda.
          </p>
        )}
      </div>

      <div className='border-t border-border/60' />

      {/* 4. Trending on Blog */}
      <div className='space-y-4'>
        <div className='flex items-center justify-between gap-2'>
          <div className='flex items-center gap-2'>
            <TrendingUp className='h-4 w-4 text-emerald-500' />
            <h3 className='text-sm font-semibold tracking-tight text-foreground'>
              Trending on Blog
            </h3>
          </div>
          <button
            type='button'
            onClick={() => onSortPopular?.()}
            className='text-[0.7rem] font-medium text-muted-foreground transition-colors hover:text-foreground'
          >
            Urutkan
          </button>
        </div>

        <div className='space-y-3.5'>
          {trendingPosts.map((post, idx) => {
            const authorName = post.author || 'Nanda Safiq'
            return (
              <div key={post.slug || `trend-${idx}`} className='group flex items-start gap-3'>
                <span className='w-6 shrink-0 font-serif text-lg font-bold text-muted-foreground/40 transition-colors group-hover:text-primary'>
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <div className='min-w-0 space-y-1'>
                  <div className='flex items-center gap-1.5 text-[0.7rem] text-muted-foreground'>
                    <button
                      type='button'
                      onClick={() => onSelectAuthor?.(authorName)}
                      className='truncate font-medium text-foreground/75 transition-colors hover:text-primary'
                    >
                      {authorName}
                    </button>
                    <span>·</span>
                    {post.publishedAt && <time>{formatDate(post.publishedAt)}</time>}
                  </div>
                  <Link
                    href={`/posts/${post.slug || ''}`}
                    className='block line-clamp-2 font-serif text-xs font-bold leading-snug text-foreground transition-colors group-hover:text-primary'
                  >
                    {post.title || 'Untitled Post'}
                  </Link>
                  <div className='font-mono text-[0.65rem] text-muted-foreground'>
                    {post.viewCount || 0} pembaca
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* 5. Footer Navigation */}
      <div className='space-y-2 border-t border-border/60 pt-4 text-[0.7rem] text-muted-foreground/80'>
        <div className='flex flex-wrap gap-x-3 gap-y-1'>
          <Link href='/' className='transition-colors hover:text-foreground'>Beranda</Link>
          <Link href='/projects' className='transition-colors hover:text-foreground'>Proyek</Link>
          <Link href='/certificate' className='transition-colors hover:text-foreground'>Sertifikat</Link>
          <Link href='/privacy' className='transition-colors hover:text-foreground'>Privasi</Link>
          <Link href='/contact' className='transition-colors hover:text-foreground'>Kontak</Link>
          <Link href='/dashboard' className='transition-colors hover:text-foreground'>Admin</Link>
          <a
            href='/rss.xml'
            target='_blank'
            rel='noopener noreferrer'
            className='inline-flex items-center gap-1 transition-colors hover:text-foreground'
          >
            <Rss className='h-3 w-3' />
            <span>RSS</span>
          </a>
          <a
            href='/posts/sitemap.xml'
            target='_blank'
            rel='noopener noreferrer'
            className='transition-colors hover:text-foreground'
          >
            Blog XML
          </a>
        </div>
        <p>© 2026 Nanda Safiq Alfiansyah</p>
      </div>
    </aside>
  )
}
