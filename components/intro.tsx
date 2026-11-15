'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
const authorImage = '/images/authors/ndav.png'
import MacLogo from './mac-logo'
import AvengersAvatar from './avengers-avatar'
import { useLanguage } from '@/lib/language-context'

const skillBadges = [
  'Next.js & React',
  'TypeScript',
  'Distributed Backend',
  'Shopify Dev',
  'PostgreSQL & Cloud'
]

const HERO_SLIDES = {
  id: [
    {
      lead: 'Nanda Safiq,', accent: 'engineer.', headline: 'Membangun hal yang berarti.',
      description: 'Software Engineer yang mengembangkan aplikasi web berkinerja tinggi dan sistem backend yang skalabel.'
    },
    {
      lead: 'Dari ide,', accent: 'jadi produk,', headline: 'siap untuk tumbuh.',
      description: 'Mengubah kebutuhan kompleks menjadi produk digital yang andal, mudah digunakan, dan siap berkembang.'
    },
    {
      lead: 'Fokus:', accent: 'web & backend,', headline: 'AI yang berdampak.',
      description: 'Menghubungkan rekayasa web, sistem backend, dan machine learning untuk menyelesaikan masalah nyata.'
    }
  ],
  en: [
    {
      lead: 'Nanda Safiq,', accent: 'engineer.', headline: 'Building what matters.',
      description: 'A Software Engineer building high-performance web applications and scalable backend systems.'
    },
    {
      lead: 'From ideas,', accent: 'to products,', headline: 'ready to scale.',
      description: 'I turn complex requirements into reliable, intuitive digital products that are ready to scale.'
    },
    {
      lead: 'Focused on', accent: 'web & backend,', headline: 'applied AI.',
      description: 'Connecting web engineering, backend systems, and machine learning to solve practical problems.'
    }
  ],
  ja: [
    {
      lead: 'Nanda Safiq、', accent: 'エンジニア。', headline: '価値あるものをつくる。',
      description: '高性能なWebアプリケーションと、スケーラブルなバックエンドシステムを開発しています。'
    },
    {
      lead: 'アイデアを', accent: 'プロダクトへ。', headline: '成長できる形に。',
      description: '複雑な要件を、信頼性が高く使いやすいデジタルプロダクトへ形にします。'
    },
    {
      lead: '得意分野は', accent: 'Web・Backend、', headline: '実践的なAI。',
      description: 'Web開発、バックエンド、機械学習をつなぎ、実際の課題解決を目指します。'
    }
  ]
} as const

export default function Intro() {
  const { t, language } = useLanguage()
  const slides = HERO_SLIDES[language] || HERO_SLIDES.en
  const [activeSlide, setActiveSlide] = useState(0)
  const [paused, setPaused] = useState(false)
  const reduceMotion = useReducedMotion()
  const slide = slides[activeSlide]

  useEffect(() => {
    if (paused || reduceMotion) return
    const timer = window.setInterval(() => {
      setActiveSlide(current => (current + 1) % slides.length)
    }, 6500)
    return () => window.clearInterval(timer)
  }, [paused, reduceMotion, slides.length])

  return (
    <section className='relative left-1/2 mb-3 flex w-[calc(100vw-2rem)] max-w-6xl -translate-x-1/2 flex-col-reverse items-start gap-x-10 gap-y-8 px-1 pb-16 sm:px-5 md:flex-row md:items-center md:pb-24'>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className='min-w-0 flex-1'
      >
        <div className='mb-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium text-primary'>
          <span className='relative flex h-2 w-2'>
            <span className='absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75' />
            <span className='relative inline-flex h-2 w-2 rounded-full bg-emerald-600' />
          </span>
          <span>{t('role_badge')}</span>
        </div>

        <div
          role='region'
          aria-roledescription='carousel'
          aria-label='Software engineering introduction'
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocusCapture={() => setPaused(true)}
          onBlurCapture={event => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false)
          }}
        >
          <h1 className='min-h-[5.5rem] font-sans leading-[0.97] tracking-[-0.055em] sm:min-h-[7.2rem] lg:min-h-[8.8rem]'>
            <AnimatePresence mode='wait' initial={false}>
              <motion.span
                key={`headline-${activeSlide}-${language}`}
                initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: reduceMotion ? 0 : 0.32, ease: 'easeOut' }}
                className='block'
              >
                <span className='block text-[clamp(2.45rem,6.2vw,4.6rem)] font-light text-muted-foreground'>
                  {slide.lead} <span className='text-[#ff765e]'>{slide.accent}</span>
                </span>
                <span className='mt-1 block text-[clamp(2.65rem,6.2vw,4.6rem)] font-bold text-foreground'>
                  {slide.headline}
                </span>
              </motion.span>
            </AnimatePresence>
          </h1>

          <div className='mt-5 min-h-[4.5rem] max-w-3xl sm:mt-7'>
            <AnimatePresence mode='wait' initial={false}>
              <motion.p
                key={`description-${activeSlide}-${language}`}
                initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: reduceMotion ? 0 : 0.28 }}
                className='text-base leading-relaxed text-muted-foreground sm:text-lg lg:text-xl'
                aria-live='off'
              >
                {slide.description}
              </motion.p>
            </AnimatePresence>
          </div>

          <div className='mt-4 flex items-center gap-2' aria-label='Choose introduction slide'>
            {slides.map((_, index) => (
              <button
                key={index}
                type='button'
                onClick={() => setActiveSlide(index)}
                aria-label={`Slide ${index + 1}`}
                aria-current={activeSlide === index ? 'true' : undefined}
                className={`h-2 rounded-full transition-all duration-300 ${activeSlide === index ? 'w-10 bg-[#ff765e]' : 'w-2.5 bg-muted-foreground/35 hover:bg-muted-foreground/60'}`}
              />
            ))}
          </div>
        </div>

        {/* Skill tags */}
        <div className='mt-5 flex flex-wrap items-center gap-2'>
          {skillBadges.map(skill => (
            <span
              key={skill}
              className='rounded-md border border-border/80 bg-muted/50 px-2.5 py-1 text-xs font-medium text-muted-foreground'
            >
              {skill}
            </span>
          ))}
        </div>

        <div className='mt-7 flex flex-wrap items-center gap-3'>
          <Link
            href='/contact'
            className='inline-flex items-center gap-2 rounded-lg bg-foreground px-5 py-2.5 text-xs font-medium text-background transition-colors hover:bg-foreground/90'
          >
            <span>{t('btn_get_in_touch')}</span>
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

          <Link
            href='/projects'
            className='inline-flex items-center gap-2 rounded-lg border border-border bg-card px-5 py-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted'
          >
            <span>{t('btn_explore_projects')}</span>
          </Link>
        </div>
      </motion.div>

      {/* Formal Profile Portrait with Avengers Snap Particle Effect */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className='relative shrink-0'
      >
        <div className='relative'>
          <AvengersAvatar
            src={authorImage}
            alt='Nanda Safiq Alfiansyah'
          />

          <div className='absolute -bottom-2 -right-2 drop-shadow-md z-10 pointer-events-none'>
            <MacLogo size='sm' showBadge={true} interactive={false} />
          </div>
        </div>
      </motion.div>
    </section>
  )
}


