'use client'

import Link from 'next/link'
import { useMemo } from 'react'
import { PostMetadata } from '@/lib/posts'
import Posts from '@/components/posts'
import { MotionWrapper } from '@/components/motion-wrapper'
import { useLanguage } from '@/lib/language-context'

export default function RecentPosts({
  initialPosts = []
}: {
  initialPosts?: PostMetadata[]
}) {
  const { t } = useLanguage()
  // Keep this homepage section chronological even if its data source changes
  // (for example, a featured/popular posts query).
  const latestPosts = useMemo(
    () =>
      [...initialPosts].sort((a, b) => {
        const aDate = Date.parse(a.publishedAt ?? '')
        const bDate = Date.parse(b.publishedAt ?? '')

        // Posts without a valid publication date remain after dated posts.
        if (Number.isNaN(aDate)) return Number.isNaN(bDate) ? 0 : 1
        if (Number.isNaN(bDate)) return -1

        return bDate - aDate
      }),
    [initialPosts]
  )

  return (
    <section className='pb-16 sm:pb-24'>
      <MotionWrapper delay={0.2}>
        <div className='flex items-end justify-between gap-4 pb-8'>
          <div>
            <h2 className='font-serif text-2xl font-bold tracking-tight text-foreground sm:text-3xl'>
              {t('sec_recent_posts')}
            </h2>
            <p className='mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm'>
              {t('sec_recent_posts_sub')}
            </p>
          </div>

          <Link
            href='/posts'
            className='hidden items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground sm:inline-flex'
          >
            <span>{t('posts_all_articles')}</span>
            <svg
              xmlns='http://www.w3.org/2000/svg'
              viewBox='0 0 20 20'
              fill='currentColor'
              className='h-3.5 w-3.5'
            >
              <path
                fillRule='evenodd'
                d='M5.22 14.78a.75.75 0 001.06 0l7.22-7.22v5.69a.75.75 0 001.5 0v-7.5a.75.75 0 00-.75-.75h-7.5a.75.75 0 000 1.5h5.69l-7.22 7.22a.75.75 0 000 1.06z'
                clipRule='evenodd'
              />
            </svg>
          </Link>
        </div>

        <Posts posts={latestPosts} />

        <div className='mt-8 sm:hidden'>
          <Link
            href='/posts'
            className='inline-flex items-center gap-2 text-xs font-medium text-muted-foreground underline decoration-1 underline-offset-2 transition-colors hover:text-foreground'
          >
            <span>{t('posts_all_articles')}</span>
          </Link>
        </div>
      </MotionWrapper>
    </section>
  )
}
