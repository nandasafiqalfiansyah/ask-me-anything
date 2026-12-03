'use client'

import { useEffect, useMemo, useState } from 'react'
import Image from 'next/image'
import { AnimatePresence, motion } from 'framer-motion'
import { BriefcaseBusiness, ChevronDown, ExternalLink, GitBranch, GraduationCap } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient'
import { useLanguage } from '@/lib/language-context'
import { FALLBACK_EXPERIENCES, type Experience } from '@/components/recent-work'
import { DEFAULT_EDUCATION, type Education } from '@/components/recent-edu'

type JourneyNode = {
  id: string
  kind: 'experience' | 'education'
  title: string
  organization: string
  summary: string
  date: string
  logoUrl: string | null
  description: string | null
  link: string | null
}

const COPY = {
  id: {
    title: 'Jalur perjalanan engineering',
    intro: 'Fondasi pendidikan, lalu pengalaman yang membentuk perjalanan saya sebagai software engineer.',
    branch: 'origin/engineering/main',
    experience: 'Experience', education: 'Education',
    details: 'Lihat detail', hide: 'Tutup detail',
    empty: 'Belum ada riwayat untuk ditampilkan.',
    viewSource: 'Buka sumber'
  },
  en: {
    title: 'My engineering journey',
    intro: 'Education forms the foundation, followed by experience that shaped my path as a software engineer.',
    branch: 'origin/engineering/main',
    experience: 'Experience', education: 'Education',
    details: 'Show details', hide: 'Hide details',
    empty: 'No journey entries to display yet.',
    viewSource: 'Open source'
  },
  ja: {
    title: 'エンジニアとしての歩み',
    intro: '学びを土台に、ソフトウェアエンジニアとしての経験を重ねてきました。',
    branch: 'origin/engineering/main',
    experience: 'Experience', education: 'Education',
    details: '詳細を見る', hide: '閉じる',
    empty: '表示できる経歴はまだありません。',
    viewSource: 'リンクを開く'
  }
} as const

function toJourneyNodes(experiences: Experience[], education: Education[]): JourneyNode[] {
  return [
    ...education.map(item => ({
      id: `education-${item.id}`,
      kind: 'education' as const,
      title: item.title,
      organization: item.institution || item.title,
      summary: item.summary,
      date: item.published_at,
      logoUrl: item.logo_url || null,
      description: item.description,
      link: item.link
    })),
    ...experiences.map(item => ({
      id: `experience-${item.id}`,
      kind: 'experience' as const,
      title: item.title,
      organization: '',
      summary: item.summary,
      date: item.published_at,
      logoUrl: item.logo_url || null,
      description: item.description,
      link: item.link
    }))
  ]
}

type CareerTreeProps = {
  initialExperiences?: Experience[]
  initialEducation?: Education[]
}

export default function CareerTree({
  initialExperiences,
  initialEducation
}: CareerTreeProps = {}) {
  const { language } = useLanguage()
  const copy = COPY[language] || COPY.en
  const hasServerData = Boolean(
    initialExperiences?.length && initialEducation?.length
  )
  const [experiences, setExperiences] = useState<Experience[]>(
    initialExperiences?.length ? initialExperiences : FALLBACK_EXPERIENCES
  )
  const [education, setEducation] = useState<Education[]>(
    initialEducation?.length ? initialEducation : DEFAULT_EDUCATION
  )
  const [openId, setOpenId] = useState<string | null>(null)
  const [brokenLogos, setBrokenLogos] = useState<Record<string, boolean>>({})

  useEffect(() => {
    if (hasServerData || !isSupabaseConfigured()) return
    let cancelled = false
    Promise.all([
      supabase.from('experiences').select('id,title,summary,published_at,logo_url,link,description,sort_order').order('sort_order', { ascending: true }),
      supabase.from('education').select('id,title,summary,published_at,logo_url,link,description,sort_order').order('sort_order', { ascending: true })
    ]).then(([experienceResult, educationResult]) => {
      if (cancelled) return
      if (experienceResult.data?.length) setExperiences(experienceResult.data as Experience[])
      if (educationResult.data?.length) setEducation(educationResult.data as Education[])
    }).catch(error => console.error('Could not load journey data:', error))
    return () => { cancelled = true }
  }, [hasServerData])

  const nodes = useMemo(() => toJourneyNodes(experiences, education), [experiences, education])

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.4 }}
      className='pb-16 sm:pb-24'
      aria-labelledby='career-journey-title'
    >
      <header className='mb-7'>
        <div className='mb-2 flex items-center gap-2 text-xs font-semibold text-primary'>
          <GitBranch className='h-4 w-4' />
          <span className='font-mono'>{copy.branch}</span>
        </div>
        <h2 id='career-journey-title' className='font-serif text-2xl font-bold tracking-tight text-foreground sm:text-3xl'>{copy.title}</h2>
        <p className='mt-2 text-sm text-muted-foreground'>{copy.intro}</p>
      </header>

      {nodes.length ? (
        <ol className='relative ml-3 space-y-4 border-l border-border/90 pl-6 [perspective:1200px] sm:ml-4 sm:space-y-5 sm:pl-8'>
          {nodes.map((node, index) => {
            const isOpen = openId === node.id
            const isEducation = node.kind === 'education'
            const accent = isEducation ? 'bg-indigo-500' : 'bg-teal-500'
            const activeBorder = isEducation ? 'border-indigo-500/35' : 'border-teal-500/35'
            return (
              <motion.li
                key={node.id}
                initial={{ opacity: 0, x: 12 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: '-20px' }}
                transition={{ duration: 0.3, delay: Math.min(index * 0.045, 0.24) }}
                className='group relative'
              >
                <span className={`absolute -left-[1.94rem] top-5 h-3 w-3 rounded-full border-2 border-background ${accent} ${isOpen ? 'ring-4 ring-primary/15' : ''} sm:-left-[2.44rem]`} />
                <span className='absolute -left-6 top-[1.35rem] w-6 border-t border-border/90 sm:-left-8 sm:w-8' />

                <motion.article
                  whileHover={{ y: -2, rotateX: 0.6, rotateY: -0.45 }}
                  whileTap={{ scale: 0.997 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                  style={{ transformStyle: 'preserve-3d' }}
                  className={`overflow-hidden rounded-2xl border bg-card/80 shadow-2xs backdrop-blur-sm transition-colors ${isOpen ? activeBorder : 'border-border/70 hover:border-foreground/25'}`}
                >
                  <button
                    type='button'
                    aria-expanded={isOpen}
                    aria-controls={`journey-${node.id}`}
                    onClick={() => setOpenId(isOpen ? null : node.id)}
                    className='w-full p-4 text-left sm:p-5'
                  >
                    <span className='flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between'>
                      <span className='flex min-w-0 flex-1 items-start gap-3 sm:gap-4'>
                        <span className='relative mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border/70 bg-white/95 p-1.5 shadow-2xs sm:h-12 sm:w-12'>
                          {node.logoUrl && !brokenLogos[node.id] ? (
                            <Image
                              src={node.logoUrl}
                              alt={`${node.title} logo`}
                              width={48}
                              height={48}
                              referrerPolicy='no-referrer'
                              className='h-full w-full object-contain'
                              onError={() =>
                                setBrokenLogos(prev => ({ ...prev, [node.id]: true }))
                              }
                            />
                          ) : isEducation ? (
                            <GraduationCap className='h-5 w-5 text-indigo-600' />
                          ) : (
                            <BriefcaseBusiness className='h-5 w-5 text-teal-600' />
                          )}
                        </span>
                        <span className='min-w-0 flex-1'>
                          <span className='mb-1.5 flex flex-wrap items-center gap-2'>
                            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[0.65rem] font-semibold ${isEducation ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-300' : 'bg-teal-500/10 text-teal-700 dark:text-teal-300'}`}>
                              {isEducation ? <GraduationCap className='h-3 w-3' /> : <BriefcaseBusiness className='h-3 w-3' />}
                              {isEducation ? copy.education : copy.experience}
                            </span>
                            {node.organization && node.organization !== node.title && (
                              <span className='truncate text-xs text-muted-foreground'>{node.organization}</span>
                            )}
                          </span>
                          <span className='block font-serif text-base font-bold leading-snug text-foreground sm:text-lg'>{node.title}</span>
                          <span className='mt-1 block text-xs leading-relaxed text-muted-foreground sm:text-sm'>{node.summary}</span>
                        </span>
                      </span>
                      <span className='flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end'>
                        <span className='rounded-md bg-muted/80 px-2.5 py-1 font-mono text-[0.68rem] text-muted-foreground'>{node.date}</span>
                        <span className='inline-flex items-center gap-1 text-[0.7rem] font-medium text-muted-foreground transition-colors group-hover:text-foreground'>
                          {isOpen ? copy.hide : copy.details}
                          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                        </span>
                      </span>
                    </span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={`journey-${node.id}`}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22 }}
                        className='overflow-hidden'
                      >
                        <div className='border-t border-border/60 bg-muted/25 px-4 py-4 sm:px-5'>
                          {node.description && <div className='prose prose-sm max-w-none text-muted-foreground dark:prose-invert'><ReactMarkdown>{node.description}</ReactMarkdown></div>}
                          {node.link && (
                            <a href={node.link} target='_blank' rel='noopener noreferrer' className='mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline'>
                              {copy.viewSource}<ExternalLink className='h-3.5 w-3.5' />
                            </a>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.article>
              </motion.li>
            )
          })}
          <li aria-hidden='true' className='-ml-[1.94rem] flex items-center gap-2 pt-1 text-muted-foreground sm:-ml-[2.44rem]'>
            <span className='h-3 w-3 rounded-full border-2 border-border bg-background' />
            <span className='font-mono text-[0.65rem]'>HEAD → next commit</span>
          </li>
        </ol>
      ) : (
        <p className='rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground'>{copy.empty}</p>
      )}
    </motion.section>
  )
}
