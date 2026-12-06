'use client'

import React, { useMemo, useState, useEffect, useRef } from 'react'
import { PostMetadata } from '@/lib/posts'
import Posts from '@/components/posts'
import BlogSidebar, { matchesBlogTopic } from '@/components/blog-sidebar'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { useLanguage } from '@/lib/language-context'
import PaginationControls from '@/components/ui/pagination-controls'
import { Search, X, Bookmark } from 'lucide-react'

type TabKey = 'for-you' | 'featured' | 'web' | 'backend' | 'shopify' | 'ai'
type SortKey = 'date-desc' | 'date-asc' | 'views-desc' | 'views-asc'

export default function PostsWithSearch({
  posts = [],
  totalPosts,
  hasMore = false,
  loadingMore = false,
  onLoadMore
}: {
  posts?: PostMetadata[]
  totalPosts?: number
  hasMore?: boolean
  loadingMore?: boolean
  onLoadMore?: () => void
}) {
  const safePosts = useMemo(() => (Array.isArray(posts) ? posts : []), [posts])
  const { t } = useLanguage()
  const feedTopRef = useRef<HTMLDivElement | null>(null)
  const [activeTab, setActiveTab] = useState<TabKey>('for-you')
  const [query, setQuery] = useState('')
  const [authorFilter, setAuthorFilter] = useState<string>('all')
  const [sortKey, setSortKey] = useState<SortKey>('date-desc')
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null)
  const [bookmarkedSlugs, setBookmarkedSlugs] = useState<string[]>([])
  const [showSavedOnly, setShowSavedOnly] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(8)

  // Load bookmarks and optional ?q= search query (for SearchAction SEO) on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('portfolio_bookmarked_posts')
      if (saved) setBookmarkedSlugs(JSON.parse(saved))
      const params = new URLSearchParams(window.location.search)
      const qParam = params.get('q')
      if (qParam) setQuery(qParam)
    } catch {}
  }, [])

  const scrollToFeed = () => {
    if (typeof window !== 'undefined' && feedTopRef.current) {
      feedTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const authors = useMemo(() => {
    const unique = new Set(
      safePosts.map(p => p.author).filter(Boolean) as string[]
    )
    return Array.from(unique).sort()
  }, [safePosts])

  // Filter and sort logic
  const filtered = useMemo(() => {
    let result = [...safePosts]

    // 1. Saved / Reading List filter
    if (showSavedOnly) {
      result = result.filter(p => bookmarkedSlugs.includes(p.slug))
    }

    // 2. Tab filter (skipped when filtering by sidebar topic so topic filter always works cleanly)
    if (!selectedTopic && !showSavedOnly) {
      if (activeTab === 'featured') {
        result = [...result]
          .sort((a, b) => (b.viewCount ?? 0) - (a.viewCount ?? 0))
          .slice(0, 6)
      } else if (activeTab === 'web') {
        result = result.filter(p => {
          const text = (p.title + ' ' + (p.summary || '')).toLowerCase()
          return (
            text.includes('next.js') ||
            text.includes('nextjs') ||
            text.includes('react') ||
            text.includes('web') ||
            text.includes('astro') ||
            text.includes('mdx')
          )
        })
      } else if (activeTab === 'backend') {
        result = result.filter(p => {
          const text = (p.title + ' ' + (p.summary || '')).toLowerCase()
          return (
            text.includes('backend') ||
            text.includes('distributed') ||
            text.includes('database') ||
            text.includes('api') ||
            text.includes('postgresql') ||
            text.includes('laravel') ||
            text.includes('php')
          )
        })
      } else if (activeTab === 'shopify') {
        result = result.filter(p => {
          const text = (p.title + ' ' + (p.summary || '')).toLowerCase()
          return (
            text.includes('shopify') ||
            text.includes('e-commerce') ||
            text.includes('store')
          )
        })
      } else if (activeTab === 'ai') {
        result = result.filter(p => {
          const text = (p.title + ' ' + (p.summary || '')).toLowerCase()
          return (
            text.includes('ai') ||
            text.includes('machine learning') ||
            text.includes('model') ||
            text.includes('llm')
          )
        })
      }
    }

    // 3. Selected Topic filter from sidebar (uses multi-keyword matching)
    if (selectedTopic) {
      result = result.filter(p => matchesBlogTopic(p, selectedTopic))
    }

    // 4. Search query filter
    if (query) {
      const q = query.toLowerCase()
      result = result.filter(
        post =>
          post.title?.toLowerCase().includes(q) ||
          post.summary?.toLowerCase().includes(q) ||
          post.author?.toLowerCase().includes(q) ||
          post.tags?.some(tag => tag.toLowerCase().includes(q))
      )
    }

    // 5. Author filter
    if (authorFilter !== 'all') {
      result = result.filter(
        post => (post.author || 'Nanda Safiq') === authorFilter
      )
    }

    // 6. Sorting
    switch (sortKey) {
      case 'date-desc':
        result.sort((a, b) => {
          if (new Date(a.publishedAt ?? '') < new Date(b.publishedAt ?? ''))
            return 1
          if (new Date(a.publishedAt ?? '') > new Date(b.publishedAt ?? ''))
            return -1
          return 0
        })
        break
      case 'date-asc':
        result.sort((a, b) => {
          if (new Date(a.publishedAt ?? '') < new Date(b.publishedAt ?? ''))
            return -1
          if (new Date(a.publishedAt ?? '') > new Date(b.publishedAt ?? ''))
            return 1
          return 0
        })
        break
      case 'views-desc':
        result.sort((a, b) => (b.viewCount ?? 0) - (a.viewCount ?? 0))
        break
      case 'views-asc':
        result.sort((a, b) => (a.viewCount ?? 0) - (b.viewCount ?? 0))
        break
    }

    return result
  }, [
    safePosts,
    activeTab,
    selectedTopic,
    query,
    authorFilter,
    sortKey,
    showSavedOnly,
    bookmarkedSlugs
  ])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))

  useEffect(() => {
    setCurrentPage(1)
  }, [activeTab, selectedTopic, query, authorFilter, sortKey, showSavedOnly])

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(1)
    }
  }, [currentPage, totalPages])

  const paginatedPosts = useMemo(() => {
    const safePage = Math.min(currentPage, totalPages)
    const start = (safePage - 1) * pageSize
    return filtered.slice(start, start + pageSize)
  }, [filtered, currentPage, pageSize, totalPages])

  const isFiltered =
    query.length > 0 ||
    authorFilter !== 'all' ||
    sortKey !== 'date-desc' ||
    selectedTopic !== null ||
    showSavedOnly ||
    activeTab !== 'for-you'

  function resetFilter() {
    setQuery('')
    setAuthorFilter('all')
    setSortKey('date-desc')
    setSelectedTopic(null)
    setShowSavedOnly(false)
    setActiveTab('for-you')
  }

  function handleSelectTopic(topic: string | null) {
    setSelectedTopic(topic)
    if (topic) {
      setActiveTab('for-you')
      setShowSavedOnly(false)
      scrollToFeed()
    }
  }

  function handleSelectAuthor(author: string) {
    setAuthorFilter(prev => (prev === author ? 'all' : author))
    setActiveTab('for-you')
    setShowSavedOnly(false)
    scrollToFeed()
  }

  function handleShowFeatured() {
    setSelectedTopic(null)
    setShowSavedOnly(false)
    setAuthorFilter('all')
    setQuery('')
    setActiveTab('featured')
    setSortKey('views-desc')
    scrollToFeed()
  }

  function handleSortPopular() {
    setSelectedTopic(null)
    setShowSavedOnly(false)
    setActiveTab('for-you')
    setSortKey('views-desc')
    scrollToFeed()
  }

  function handleRemoveBookmark(slug: string) {
    const next = bookmarkedSlugs.filter(s => s !== slug)
    setBookmarkedSlugs(next)
    if (next.length === 0) {
      setShowSavedOnly(false)
    }
    try {
      localStorage.setItem('portfolio_bookmarked_posts', JSON.stringify(next))
    } catch {}
  }

  function handleToggleSavedOnly() {
    setShowSavedOnly(prev => {
      const next = !prev
      if (next) {
        setSelectedTopic(null)
        setActiveTab('for-you')
        scrollToFeed()
      }
      return next
    })
  }

  const tabs: { key: TabKey; label: string }[] = [
    { key: 'for-you', label: 'For you' },
    { key: 'featured', label: 'Featured' },
    { key: 'web', label: 'Next.js & Web' },
    { key: 'backend', label: 'Distributed Backend' },
    { key: 'shopify', label: 'Shopify Dev' },
    { key: 'ai', label: 'AI & Systems' }
  ]

  return (
    <div
      ref={feedTopRef}
      className='grid w-full scroll-mt-28 grid-cols-1 gap-12 lg:grid-cols-[minmax(0,2fr)_minmax(17rem,1fr)] lg:gap-12'
    >
      <div className='min-w-0'>
        <div className='mb-6 border-b border-border/60'>
          <div className='scrollbar-none flex items-center gap-6 overflow-x-auto'>
            {tabs.map(tab => {
              const isActive =
                activeTab === tab.key && !selectedTopic && !showSavedOnly
              return (
                <button
                  key={tab.key}
                  onClick={() => {
                    setActiveTab(tab.key)
                    setSelectedTopic(null)
                    setShowSavedOnly(false)
                  }}
                  className={`relative whitespace-nowrap pb-3 text-xs font-medium transition-colors sm:text-sm ${
                    isActive
                      ? 'font-semibold text-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <span>{tab.label}</span>
                  {isActive && (
                    <span className='absolute bottom-0 left-0 right-0 h-0.5 bg-foreground' />
                  )}
                </button>
              )
            })}
          </div>
        </div>

        <div className='mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
          <div className='relative max-w-md flex-1'>
            <Search className='absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground' />
            <Input
              type='text'
              placeholder={
                t('posts_search_placeholder') ||
                'Cari topik, judul, atau kata kunci...'
              }
              className='h-9 rounded-xl border-border/80 bg-card/60 pl-9 pr-8 text-xs'
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                className='absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground'
              >
                <X className='h-3.5 w-3.5' />
              </button>
            )}
          </div>

          <div className='flex flex-wrap items-center gap-2'>
            {authors.length > 1 && (
              <select
                value={authorFilter}
                onChange={e => setAuthorFilter(e.target.value)}
                className='shadow-xs h-8 rounded-xl border border-border/80 bg-card/60 px-2.5 text-xs text-foreground focus:outline-none'
              >
                <option value='all'>
                  {t('posts_all_authors') || 'Semua Penulis'}
                </option>
                {authors.map(author => (
                  <option key={author} value={author}>
                    {author}
                  </option>
                ))}
              </select>
            )}

            <select
              value={sortKey}
              onChange={e => setSortKey(e.target.value as SortKey)}
              className='shadow-xs h-8 rounded-xl border border-border/80 bg-card/60 px-2.5 text-xs text-foreground focus:outline-none'
            >
              <option value='date-desc'>
                {t('posts_sort_newest') || 'Terbaru'}
              </option>
              <option value='date-asc'>
                {t('posts_sort_oldest') || 'Terlama'}
              </option>
              <option value='views-desc'>
                {t('posts_sort_most_views') || 'Paling Populer'}
              </option>
              <option value='views-asc'>
                {t('posts_sort_least_views') || 'Paling Sedikit Dibaca'}
              </option>
            </select>

            {isFiltered && (
              <Button
                size='sm'
                variant='outline'
                onClick={resetFilter}
                className='h-8 gap-1 rounded-xl px-2.5 text-xs'
              >
                <span>Reset</span>
                <X className='h-3 w-3' />
              </Button>
            )}
          </div>
        </div>

        {(selectedTopic || showSavedOnly || authorFilter !== 'all') && (
          <div className='mb-6 flex flex-wrap items-center gap-2 text-xs'>
            <span className='text-muted-foreground'>Filter aktif:</span>
            {selectedTopic && (
              <span className='inline-flex items-center gap-1.5 rounded-full bg-foreground px-3 py-1 font-medium text-background'>
                <span>{selectedTopic}</span>
                <button
                  onClick={() => setSelectedTopic(null)}
                  className='hover:opacity-75'
                >
                  <X className='h-3 w-3' />
                </button>
              </span>
            )}
            {showSavedOnly && (
              <span className='inline-flex items-center gap-1.5 rounded-full bg-foreground px-3 py-1 font-medium text-background'>
                <Bookmark className='h-3 w-3' />
                <span>Daftar Bacaan</span>
                <button
                  onClick={() => setShowSavedOnly(false)}
                  className='hover:opacity-75'
                >
                  <X className='h-3 w-3' />
                </button>
              </span>
            )}
            {authorFilter !== 'all' && (
              <span className='inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 font-medium text-foreground'>
                <span>{authorFilter}</span>
                <button
                  onClick={() => setAuthorFilter('all')}
                  className='hover:opacity-75'
                >
                  <X className='h-3 w-3' />
                </button>
              </span>
            )}
          </div>
        )}

        <div className='w-full'>
          <div className='mb-4 flex items-center justify-between text-xs text-muted-foreground'>
            <span>
              Menampilkan {filtered.length}
              {totalPosts && totalPosts > filtered.length
                ? ` dari ${totalPosts}`
                : ''}{' '}
              cerita / artikel
            </span>
            {filtered.length > 0 && <span>Diperbarui berkala</span>}
          </div>

          <Posts
            posts={paginatedPosts}
            bookmarkedSlugs={bookmarkedSlugs}
            onBookmarkChange={setBookmarkedSlugs}
          />

          {filtered.length > pageSize && (
            <PaginationControls
              currentPage={currentPage}
              totalItems={filtered.length}
              pageSize={pageSize}
              pageSizeOptions={[8, 16, 24]}
              itemLabel='artikel'
              onPageChange={nextPage => {
                setCurrentPage(nextPage)
                scrollToFeed()
              }}
              onPageSizeChange={nextSize => {
                setPageSize(nextSize)
                setCurrentPage(1)
                scrollToFeed()
              }}
              className='mt-8'
            />
          )}
          {hasMore && !isFiltered && (
            <div className='mt-8 flex justify-center'>
              <Button
                variant='outline'
                onClick={onLoadMore}
                disabled={loadingMore}
              >
                {loadingMore ? 'Memuat artikel…' : 'Muat artikel lainnya'}
              </Button>
            </div>
          )}
        </div>
      </div>

      <aside className='min-w-0 border-t border-border/60 pt-10 lg:sticky lg:top-28 lg:self-start lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0'>
        <BlogSidebar
          posts={safePosts}
          selectedTopic={selectedTopic}
          onSelectTopic={handleSelectTopic}
          onSelectAuthor={handleSelectAuthor}
          onShowFeatured={handleShowFeatured}
          onSortPopular={handleSortPopular}
          bookmarkedSlugs={bookmarkedSlugs}
          onRemoveBookmark={handleRemoveBookmark}
          showSavedOnly={showSavedOnly}
          onToggleSavedOnly={handleToggleSavedOnly}
          activeAuthor={authorFilter}
        />
      </aside>
    </div>
  )
}
