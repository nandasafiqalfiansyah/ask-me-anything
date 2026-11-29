'use client'

import { memo, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { Award, ExternalLink, Eye, FileText, ShieldCheck } from 'lucide-react'
import {
  getCachedPdfThumbnail,
  hasPdfThumbnailFailed,
  renderPdfThumbnailQueued
} from '@/lib/pdf-renderer'

export type CertificateItem = {
  id: number
  title: string
  company: string
  issued_date: string
  certificate_url: string | null
  pdf_url: string | null
  image_url?: string | null
  credential_id?: string | null
  description: string | null
  sort_order: number
}

export function resolveCertificateAssets(cert: CertificateItem) {
  let credentialId = cert.credential_id || null
  if (!credentialId && cert.certificate_url) {
    try {
      const url = new URL(cert.certificate_url)
      if (
        url.hostname === 'www.dicoding.com' ||
        url.hostname === 'dicoding.com'
      ) {
        credentialId =
          url.pathname.match(/^\/certificates\/([a-z0-9]+)/i)?.[1] || null
      }
    } catch {}
  }
  return {
    imageUrl: cert.image_url || null,
    pdfUrl: cert.pdf_url || null,
    credentialId
  }
}

function getCertificateVisual(cert: CertificateItem) {
  const companyLower = cert.company.toLowerCase()
  const titleLower = cert.title.toLowerCase()

  if (
    companyLower.includes('google') ||
    titleLower.includes('bangkit') ||
    titleLower.includes('cloud')
  ) {
    return {
      badgeText: 'Google Cloud & AI',
      accentClass: 'from-blue-500/15 via-sky-500/5 to-transparent'
    }
  }
  if (
    companyLower.includes('aws') ||
    companyLower.includes('amazon') ||
    titleLower.includes('aws')
  ) {
    return {
      badgeText: 'AWS Cloud',
      accentClass: 'from-amber-500/15 via-orange-500/5 to-transparent'
    }
  }
  if (companyLower.includes('dicoding') || titleLower.includes('dicoding')) {
    return {
      badgeText: 'Dicoding Academy',
      accentClass: 'from-sky-500/15 via-cyan-500/5 to-transparent'
    }
  }
  if (
    companyLower.includes('deeplearning') ||
    titleLower.includes('deeplearning')
  ) {
    return {
      badgeText: 'DeepLearning.AI',
      accentClass: 'from-orange-500/15 via-rose-500/5 to-transparent'
    }
  }
  return {
    badgeText: cert.company,
    accentClass: 'from-primary/15 via-primary/5 to-transparent'
  }
}

type CertificateCardProps = {
  cert: CertificateItem
  formattedDate: string
  verifyBadgeLabel: string
  viewLabel: string
  onOpenPreview: (cert: CertificateItem, tab: 'visual' | 'pdf') => void
}

const CertificateCard = memo(function CertificateCard({
  cert,
  formattedDate,
  verifyBadgeLabel,
  viewLabel,
  onOpenPreview
}: CertificateCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null)
  const visual = getCertificateVisual(cert)
  const { imageUrl, pdfUrl, credentialId } = resolveCertificateAssets(cert)

  const [imageFailed, setImageFailed] = useState(false)
  const [inView, setInView] = useState(false)
  const [pdfThumbUrl, setPdfThumbUrl] = useState<string | null>(() =>
    pdfUrl ? getCachedPdfThumbnail(pdfUrl) : null
  )
  const [thumbLoading, setThumbLoading] = useState(false)

  const hasStaticImage = Boolean(imageUrl && !imageFailed)
  const needsPdfThumbnail = Boolean(!hasStaticImage && pdfUrl)

  // Lazy-detect visibility so PDFs offscreen are never downloaded
  useEffect(() => {
    if (!needsPdfThumbnail || pdfThumbUrl || inView) return
    const el = cardRef.current
    if (!el) return

    if (typeof IntersectionObserver === 'undefined') {
      setInView(true)
      return
    }

    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          setInView(true)
          observer.disconnect()
        }
      },
      { rootMargin: '160px 0px' }
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [needsPdfThumbnail, pdfThumbUrl, inView])

  // Queue lightweight page-1 PDF canvas thumbnail when visible
  useEffect(() => {
    if (!needsPdfThumbnail || !pdfUrl || !inView || pdfThumbUrl) return
    if (hasPdfThumbnailFailed(pdfUrl)) return

    const controller = new AbortController()
    setThumbLoading(true)

    renderPdfThumbnailQueued(pdfUrl, {
      targetWidth: 520,
      signal: controller.signal
    })
      .then(dataUrl => {
        if (!controller.signal.aborted) {
          setPdfThumbUrl(dataUrl)
        }
      })
      .catch(() => {
        // Fallback cover stays visible cleanly
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setThumbLoading(false)
        }
      })

    return () => {
      controller.abort()
    }
  }, [needsPdfThumbnail, pdfUrl, inView, pdfThumbUrl])

  const openDefault = () => {
    onOpenPreview(cert, hasStaticImage ? 'visual' : pdfUrl ? 'pdf' : 'visual')
  }

  return (
    <div
      ref={cardRef}
      className='group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border/70 bg-card/80 shadow-2xs backdrop-blur-xs transition-all duration-300 hover:border-foreground/30 hover:bg-card hover:shadow-md'
    >
      {/* Certificate Preview Header — ZERO iframes for rock-solid mobile performance */}
      <div
        className='relative aspect-[16/10] w-full overflow-hidden border-b border-border/60 bg-muted/40 cursor-pointer'
        onClick={openDefault}
      >
        {hasStaticImage && imageUrl ? (
          <div className='relative h-full w-full'>
            <Image
              src={imageUrl}
              alt={`${cert.title} certificate preview`}
              fill
              sizes='(max-width: 640px) 100vw, 50vw'
              referrerPolicy='no-referrer'
              onError={() => setImageFailed(true)}
              className='object-cover object-top transition-transform duration-500 group-hover:scale-105'
            />
            <div className='absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent opacity-80 transition-opacity group-hover:opacity-60' />
          </div>
        ) : pdfThumbUrl ? (
          <div className='relative h-full w-full bg-white'>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={pdfThumbUrl}
              alt={`${cert.title} certificate thumbnail`}
              loading='lazy'
              decoding='async'
              className='h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105'
            />
            <div className='absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent opacity-75 transition-opacity group-hover:opacity-55' />
          </div>
        ) : (
          /* Sleek Instant Vector Cover while lazy thumbnail loads or if PDF is offline */
          <div
            className={`relative flex h-full w-full flex-col items-center justify-center bg-gradient-to-br ${visual.accentClass} p-6 text-center`}
          >
            <div className='flex h-12 w-12 items-center justify-center rounded-2xl border border-border/70 bg-background/85 text-primary shadow-xs'>
              <Award className='h-6 w-6' />
            </div>
            <p className='mt-2.5 max-w-[85%] line-clamp-2 font-serif text-xs font-semibold text-foreground/85'>
              {cert.title}
            </p>
            {thumbLoading && (
              <div className='mt-2 h-1 w-20 overflow-hidden rounded-full bg-border/60'>
                <div className='h-full w-1/2 animate-pulse rounded-full bg-primary/60' />
              </div>
            )}
          </div>
        )}

        <div className='pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/70 to-transparent' />

        {/* Top Floating Badges */}
        <div className='pointer-events-none absolute left-3 right-3 top-3 flex items-center justify-between gap-2'>
          <span className='inline-flex max-w-[70%] items-center gap-1.5 truncate rounded-full bg-background/90 px-2.5 py-1 text-[0.68rem] font-semibold text-foreground shadow-xs backdrop-blur-md'>
            <ShieldCheck className='h-3 w-3 shrink-0 text-emerald-500' />
            <span className='truncate'>{visual.badgeText}</span>
          </span>

          {cert.certificate_url && (
            <span className='shrink-0 rounded-full bg-primary/90 px-2 py-0.5 text-[0.65rem] font-semibold text-primary-foreground shadow-xs backdrop-blur-md'>
              {verifyBadgeLabel}
            </span>
          )}
        </div>

        {/* Desktop Hover Overlay */}
        <div className='hidden sm:flex absolute inset-0 items-center justify-center gap-2 bg-background/40 opacity-0 backdrop-blur-[2px] transition-opacity duration-300 group-hover:opacity-100'>
          <button
            type='button'
            onClick={e => {
              e.stopPropagation()
              openDefault()
            }}
            className='inline-flex items-center gap-1.5 rounded-xl bg-foreground px-3 py-1.5 text-xs font-medium text-background shadow-lg transition-transform active:scale-95'
          >
            <Eye className='h-3.5 w-3.5' />
            <span>{viewLabel}</span>
          </button>

          {pdfUrl && (
            <button
              type='button'
              onClick={e => {
                e.stopPropagation()
                onOpenPreview(cert, 'pdf')
              }}
              className='inline-flex items-center gap-1.5 rounded-xl border border-border bg-background/95 px-3 py-1.5 text-xs font-medium text-foreground shadow-lg transition-transform active:scale-95'
            >
              <FileText className='h-3.5 w-3.5 text-red-500' />
              <span>PDF</span>
            </button>
          )}
        </div>

        {/* Bottom Overlay Label */}
        <div className='pointer-events-none absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-[0.7rem] text-white/95 drop-shadow-sm'>
          {credentialId ? (
            <span className='truncate font-mono font-medium'>
              ID: {credentialId}
            </span>
          ) : (
            <span />
          )}
          <span className='shrink-0 rounded bg-black/45 px-1.5 py-0.5 font-sans text-[0.68rem]'>
            {formattedDate}
          </span>
        </div>
      </div>

      {/* Card Body */}
      <div className='flex flex-1 flex-col justify-between p-4 sm:p-5'>
        <div>
          <div className='flex items-start justify-between gap-2'>
            <span className='rounded-md border border-border/60 bg-muted/60 px-2 py-0.5 text-[0.68rem] font-medium text-muted-foreground'>
              {cert.company}
            </span>
          </div>

          <h3
            onClick={openDefault}
            className='mt-2.5 cursor-pointer line-clamp-2 font-serif text-base font-bold tracking-tight text-foreground transition-colors group-hover:text-primary'
          >
            {cert.title}
          </h3>

          {cert.description && (
            <p className='mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground'>
              {cert.description}
            </p>
          )}
        </div>

        {/* Card Footer Actions */}
        <div className='mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-3 text-[0.75rem]'>
          <button
            type='button'
            onClick={openDefault}
            className='inline-flex items-center gap-1 font-medium text-foreground transition-colors hover:text-primary'
          >
            <Eye className='h-3.5 w-3.5' />
            <span>{viewLabel}</span>
          </button>

          <div className='flex items-center gap-2'>
            {pdfUrl && (
              <button
                type='button'
                onClick={() => onOpenPreview(cert, 'pdf')}
                className='inline-flex items-center gap-1 rounded-md border border-border/70 bg-card px-2 py-1 text-[0.7rem] font-medium text-foreground transition-colors hover:bg-muted'
                title='Pratinjau PDF'
              >
                <FileText className='h-3 w-3 text-red-500' />
                <span>PDF</span>
              </button>
            )}

            {cert.certificate_url && (
              <a
                href={cert.certificate_url}
                target='_blank'
                rel='noopener noreferrer'
                className='inline-flex items-center gap-1 rounded-md border border-border/70 bg-muted/50 px-2 py-1 text-[0.7rem] font-medium text-muted-foreground transition-colors hover:text-foreground'
              >
                <span>Verifikasi penerbit</span>
                <ExternalLink className='h-3 w-3' />
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  )
})

export default CertificateCard
