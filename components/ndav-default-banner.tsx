'use client'

import React, { useEffect, useRef, useState } from 'react'
import { formatDate } from '@/lib/utils'

interface BannerPalette {
  bgClass: string
  quoteClass: string
}

const BANNER_PALETTES: BannerPalette[] = [
  // Signature blue-indigo-violet mesh matching the editorial stacked card look
  {
    bgClass:
      'bg-[radial-gradient(circle_at_12%_18%,#d8d4ff_0%,transparent_48%),radial-gradient(circle_at_86%_14%,#3100b8_0%,transparent_54%),radial-gradient(circle_at_88%_88%,#b319c9_0%,transparent_56%),radial-gradient(circle_at_46%_92%,#1d63ff_0%,transparent_58%),linear-gradient(135deg,#c9c3ff_0%,#4d47e5_52%,#5916b8_100%)]',
    quoteClass: 'fill-[#3b49df]'
  },
  // Cobalt sky to deep royal indigo
  {
    bgClass:
      'bg-[radial-gradient(circle_at_14%_20%,#bae6fd_0%,transparent_50%),radial-gradient(circle_at_88%_18%,#1d4ed8_0%,transparent_55%),radial-gradient(circle_at_84%_90%,#6366f1_0%,transparent_56%),linear-gradient(135deg,#93c5fd_0%,#2563eb_54%,#312e81_100%)]',
    quoteClass: 'fill-[#2563eb]'
  },
  // Soft periwinkle to violet-cyan editorial blend
  {
    bgClass:
      'bg-[radial-gradient(circle_at_16%_14%,#e0e7ff_0%,transparent_48%),radial-gradient(circle_at_86%_20%,#4f46e5_0%,transparent_54%),radial-gradient(circle_at_75%_92%,#0ea5e9_0%,transparent_56%),linear-gradient(135deg,#c7d2fe_0%,#4338ca_52%,#1e3a8a_100%)]',
    quoteClass: 'fill-[#4338ca]'
  },
  // Deep slate indigo with electric blue glow
  {
    bgClass:
      'bg-[radial-gradient(circle_at_10%_22%,#ddd6fe_0%,transparent_48%),radial-gradient(circle_at_90%_16%,#4c1d95_0%,transparent_56%),radial-gradient(circle_at_48%_95%,#2563eb_0%,transparent_58%),linear-gradient(135deg,#c4b5fd_0%,#5b21b6_54%,#1e1b4b_100%)]',
    quoteClass: 'fill-[#4f46e5]'
  }
]

function pickPalette(seed: string): BannerPalette {
  let hash = 0
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0
  }
  const idx = Math.abs(hash) % BANNER_PALETTES.length
  return BANNER_PALETTES[idx]
}

function isValidImageUrl(src?: string | null): src is string {
  if (typeof src !== 'string') return false
  const trimmed = src.trim()
  if (!trimmed) return false
  return (
    trimmed.startsWith('/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('data:image/')
  )
}

export interface NdavDefaultBannerProps {
  title: string
  author?: string
  publishedAt?: string
  readTime?: string
  variant?: 'banner' | 'thumbnail'
  className?: string
}

export function NdavDefaultBanner({
  title,
  publishedAt,
  readTime,
  variant = 'banner',
  className = ''
}: NdavDefaultBannerProps) {
  const safeTitle = (title || 'NDAV Software Engineering').trim()
  const palette = pickPalette(safeTitle)
  const [avatarFailed, setAvatarFailed] = useState(false)

  const formattedDate = publishedAt ? formatDate(publishedAt) : ''
  const metaItems = ['ndav.my.id', formattedDate, readTime].filter(Boolean)

  if (variant === 'thumbnail') {
    return (
      <div
        role='img'
        aria-label={safeTitle}
        className={`relative flex h-full w-full select-none items-center justify-center overflow-hidden p-1.5 sm:p-2 md:p-2.5 ${palette.bgClass} ${className}`}
      >
        {/* Stacked card wrapper */}
        <div className='relative h-full w-full max-w-[94%]'>
          {/* Back stacked layer */}
          <div
            aria-hidden='true'
            className='absolute inset-0 translate-x-[3px] translate-y-[3px] rounded-[5px] border border-zinc-950 bg-white sm:rounded-[6px]'
          />

          {/* Front window card */}
          <div className='relative flex h-full w-full flex-col overflow-hidden rounded-[5px] border border-zinc-950 bg-white text-zinc-950 sm:rounded-[6px]'>
            {/* Top window bar */}
            <div className='flex shrink-0 items-center justify-between border-b border-zinc-950 px-1.5 py-[2px] sm:px-2 sm:py-[3px]'>
              <span className='inline-flex items-center rounded-[2px] bg-zinc-950 px-1 py-[1px] font-sans text-[5px] font-black leading-none tracking-tight text-white sm:text-[6.5px]'>
                NDAV
              </span>
              <div className='flex items-center gap-[2px]' aria-hidden='true'>
                <span className='h-[3px] w-[3px] rounded-full bg-zinc-950 sm:h-[3.5px] sm:w-[3.5px]' />
                <span className='h-[3px] w-[3px] rounded-full bg-zinc-950 sm:h-[3.5px] sm:w-[3.5px]' />
                <span className='h-[3px] w-[3px] rounded-full bg-zinc-950 sm:h-[3.5px] sm:w-[3.5px]' />
              </div>
            </div>

            {/* Body: Quote mark + Article title */}
            <div className='flex min-h-0 flex-1 items-start gap-1 px-1.5 pt-1 sm:gap-1.5 sm:px-2 sm:pt-1.5'>
              <svg
                aria-hidden='true'
                viewBox='0 0 24 20'
                className={`mt-[1px] h-2.5 w-2.5 shrink-0 sm:h-3 sm:w-3 ${palette.quoteClass}`}
              >
                <path d='M3.2 18L7.4 2H12L8.8 18H3.2ZM12.8 18L17 2H21.6L18.4 18H12.8Z' />
              </svg>
              <p className='line-clamp-3 break-words font-sans text-[7px] font-extrabold leading-[1.2] tracking-tight text-zinc-950 sm:text-[8.5px] md:text-[9.5px]'>
                {safeTitle}
              </p>
            </div>

            {/* Subtle bottom brand bar on larger thumbnails */}
            <div className='hidden shrink-0 items-center gap-1 border-t border-zinc-200 px-2 py-[2.5px] md:flex'>
              <span className='inline-flex h-2.5 w-2.5 shrink-0 items-center justify-center rounded-full bg-zinc-950 text-[5px] font-bold text-white'>
                N
              </span>
              <span className='truncate text-[6.5px] font-semibold text-zinc-600'>
                NDAV · ndav.my.id
              </span>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      role='img'
      aria-label={safeTitle}
      className={`relative flex h-full w-full select-none items-center justify-center overflow-hidden p-4 sm:p-7 md:p-10 lg:p-12 ${palette.bgClass} ${className}`}
    >
      {/* Stacked retro-editorial window frame */}
      <div className='relative h-full w-full max-w-[92%]'>
        {/* Third stacked layer */}
        <div
          aria-hidden='true'
          className='absolute inset-0 translate-x-2 translate-y-2 rounded-xl border-2 border-zinc-950 bg-white sm:translate-x-3.5 sm:translate-y-3.5 sm:rounded-2xl'
        />
        {/* Second stacked layer */}
        <div
          aria-hidden='true'
          className='absolute inset-0 translate-x-1 translate-y-1 rounded-xl border-2 border-zinc-950 bg-white sm:translate-x-1.5 sm:translate-y-1.5 sm:rounded-2xl'
        />

        {/* Primary card surface */}
        <div className='relative flex h-full w-full flex-col overflow-hidden rounded-xl border-2 border-zinc-950 bg-white text-zinc-950 sm:rounded-2xl'>
          {/* Top window bar */}
          <div className='flex shrink-0 items-center justify-between border-b-2 border-zinc-950 px-3 py-1.5 sm:px-5 sm:py-2.5'>
            <span className='inline-flex items-center rounded-[4px] bg-zinc-950 px-2 py-0.5 font-sans text-[10px] font-black tracking-tight text-white sm:px-2.5 sm:py-1 sm:text-xs md:text-sm'>
              NDAV
            </span>
            <div className='flex items-center gap-1.5 sm:gap-2' aria-hidden='true'>
              <span className='h-2 w-2 rounded-full bg-zinc-950 sm:h-2.5 sm:w-2.5 md:h-3 md:w-3' />
              <span className='h-2 w-2 rounded-full bg-zinc-950 sm:h-2.5 sm:w-2.5 md:h-3 md:w-3' />
              <span className='h-2 w-2 rounded-full bg-zinc-950 sm:h-2.5 sm:w-2.5 md:h-3 md:w-3' />
            </div>
          </div>

          {/* Main title area */}
          <div className='flex min-h-0 flex-1 items-center px-3 py-3 sm:px-6 sm:py-5 md:px-9 md:py-6'>
            <div className='flex w-full items-start gap-2.5 sm:gap-4 md:gap-5'>
              <svg
                aria-hidden='true'
                viewBox='0 0 36 28'
                className={`mt-0.5 h-5 w-6 shrink-0 sm:h-8 sm:w-9 md:h-10 md:w-12 ${palette.quoteClass}`}
              >
                <path d='M3.5 26L9.8 2H17.2L12.1 26H3.5ZM18.8 26L25.1 2H32.5L27.4 26H18.8Z' />
              </svg>

              <p className='line-clamp-3 break-words font-sans text-sm font-extrabold leading-[1.2] tracking-tight text-zinc-950 [text-wrap:balance] sm:text-xl md:text-3xl lg:text-[2.15rem]'>
                {safeTitle}
              </p>
            </div>
          </div>

          {/* Bottom author & NDAV identity footer */}
          <div className='shrink-0 px-3 pb-2.5 sm:px-6 sm:pb-4 md:px-9 md:pb-5'>
            <div className='flex items-center gap-2.5 border-t border-zinc-200 pt-2 sm:gap-3.5 sm:pt-3.5'>
              <div className='relative flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border border-zinc-950 bg-zinc-950 text-white sm:h-10 sm:w-10 md:h-11 md:w-11'>
                {!avatarFailed ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src='/images/authors/ndav.png'
                    alt='NDAV'
                    className='h-full w-full object-cover'
                    onError={() => setAvatarFailed(true)}
                  />
                ) : (
                  <span className='font-sans text-xs font-black sm:text-sm'>N</span>
                )}
              </div>

              <div className='min-w-0'>
                <p className='truncate font-sans text-xs font-bold leading-tight text-zinc-950 sm:text-sm md:text-base'>
                  NDAV · Nanda Safiq Alfiansyah
                </p>
                {metaItems.length > 0 && (
                  <p className='mt-0.5 truncate font-sans text-[10px] font-medium text-zinc-600 sm:text-xs md:text-sm'>
                    {metaItems.join(' · ')}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export interface ResilientCoverImageProps {
  src?: string | null
  title: string
  alt?: string
  author?: string
  publishedAt?: string
  readTime?: string
  variant?: 'banner' | 'thumbnail'
  priority?: boolean
  className?: string
  imgClassName?: string
  onFallbackChange?: (isFallback: boolean) => void
}

export function ResilientCoverImage({
  src,
  title,
  alt,
  author,
  publishedAt,
  readTime,
  variant = 'banner',
  priority = false,
  className = '',
  imgClassName = '',
  onFallbackChange
}: ResilientCoverImageProps) {
  const cleanSrc = isValidImageUrl(src) ? src.trim() : null
  const [hasError, setHasError] = useState(!cleanSrc)
  const imgRef = useRef<HTMLImageElement | null>(null)

  useEffect(() => {
    if (!cleanSrc) {
      setHasError(true)
      onFallbackChange?.(true)
      return
    }
    setHasError(false)
    onFallbackChange?.(false)
  }, [cleanSrc, onFallbackChange])

  // Catch images that already returned 404/broken during SSR before React hydrated
  useEffect(() => {
    const img = imgRef.current
    if (cleanSrc && img && img.complete && img.naturalWidth === 0) {
      setHasError(true)
      onFallbackChange?.(true)
    }
  }, [cleanSrc, onFallbackChange])

  const handleError = () => {
    setHasError(true)
    onFallbackChange?.(true)
  }

  if (!cleanSrc || hasError) {
    return (
      <NdavDefaultBanner
        title={title}
        author={author}
        publishedAt={publishedAt}
        readTime={readTime}
        variant={variant}
        className={className}
      />
    )
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={imgRef}
      src={cleanSrc}
      alt={alt || title}
      loading={priority ? 'eager' : 'lazy'}
      decoding='async'
      referrerPolicy='no-referrer'
      onError={handleError}
      className={`h-full w-full object-cover ${imgClassName}`}
    />
  )
}
