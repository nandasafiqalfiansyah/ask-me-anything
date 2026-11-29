'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Image from 'next/image'
import { motion, AnimatePresence } from 'framer-motion'
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient'
import { Button } from '@/components/ui/button'
import { useLanguage } from '@/lib/language-context'
import CertificateCard, {
  type CertificateItem,
  resolveCertificateAssets
} from '@/components/certificate-card'
import PdfCanvasViewer from '@/components/pdf-canvas-viewer'
import PaginationControls from '@/components/ui/pagination-controls'
import { Input } from '@/components/ui/input'
import {
  FileText,
  ExternalLink,
  Download,
  Copy,
  Check,
  Eye,
  ShieldCheck,
  Smartphone,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Search,
  X
} from 'lucide-react'

export type Certificate = CertificateItem

export default function CertificateCatalog() {
  const { t, language } = useLanguage()
  const [certificates, setCertificates] = useState<Certificate[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [selectedCertificate, setSelectedCertificate] =
    useState<Certificate | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [groupByCompany, setGroupByCompany] = useState(false)
  const [previewTab, setPreviewTab] = useState<'visual' | 'pdf'>('visual')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [zoomLevel, setZoomLevel] = useState(1)
  const [searchQuery, setSearchQuery] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(8)

  useEffect(() => {
    async function loadCertificates() {
      if (!isSupabaseConfigured()) {
        setLoading(false)
        return
      }

      try {
        const { data, error } = await supabase
          .from('certificates')
          .select('*')
          .order('sort_order', { ascending: true })

        if (error) throw error
        setCertificates((data || []) as Certificate[])
      } catch (error) {
        console.error('Error fetching certificates:', error)
      } finally {
        setLoading(false)
      }
    }
    loadCertificates()
  }, [])

  // Lock background scroll & handle Escape key cleanly when modal is open
  useEffect(() => {
    if (!showModal) return

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowModal(false)
        setSelectedCertificate(null)
        setZoomLevel(1)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [showModal])

  const openPreview = useCallback(
    (cert: Certificate, tab: 'visual' | 'pdf' = 'visual') => {
      const assets = resolveCertificateAssets(cert)
      const resolvedTab =
        tab === 'visual' && !assets.imageUrl && assets.pdfUrl ? 'pdf' : tab
      setSelectedCertificate(cert)
      setPreviewTab(resolvedTab)
      setZoomLevel(1)
      setShowModal(true)
    },
    []
  )

  const closeModal = useCallback(() => {
    setShowModal(false)
    setSelectedCertificate(null)
    setZoomLevel(1)
  }, [])

  const handleCopyId = useCallback((idText: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(idText)
      setCopiedId(idText)
      setTimeout(() => setCopiedId(null), 2500)
    }
  }, [])

  const filteredCertificates = useMemo(() => {
    const q = searchQuery.toLowerCase().trim()
    if (!q) return certificates
    return certificates.filter(
      cert =>
        cert.title.toLowerCase().includes(q) ||
        cert.company.toLowerCase().includes(q) ||
        (cert.credential_id && cert.credential_id.toLowerCase().includes(q)) ||
        (cert.description && cert.description.toLowerCase().includes(q))
    )
  }, [certificates, searchQuery])

  const totalPages = Math.max(
    1,
    Math.ceil(filteredCertificates.length / pageSize)
  )

  useEffect(() => {
    setCurrentPage(1)
  }, [searchQuery, groupByCompany])

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(1)
  }, [currentPage, totalPages])

  const paginatedCertificates = useMemo(() => {
    const safePage = Math.min(currentPage, totalPages)
    const start = (safePage - 1) * pageSize
    return filteredCertificates.slice(start, start + pageSize)
  }, [filteredCertificates, currentPage, pageSize, totalPages])

  const groupedCertificates = useMemo(() => {
    return paginatedCertificates.reduce(
      (acc, cert) => {
        if (!acc[cert.company]) {
          acc[cert.company] = []
        }
        acc[cert.company].push(cert)
        return acc
      },
      {} as Record<string, Certificate[]>
    )
  }, [paginatedCertificates])

  const formatCertDate = useCallback(
    (dateStr: string) => {
      const locale =
        language === 'id' ? 'id-ID' : language === 'ja' ? 'ja-JP' : 'en-US'
      try {
        return new Date(dateStr).toLocaleDateString(locale, {
          month: 'short',
          year: 'numeric'
        })
      } catch {
        return dateStr
      }
    },
    [language]
  )

  const verifyBadgeLabel = t('cert_verify_badge')
  const viewLabel = t('cert_view')

  const activeAssets = selectedCertificate
    ? resolveCertificateAssets(selectedCertificate)
    : null
  const hasBothViews = Boolean(activeAssets?.imageUrl && activeAssets?.pdfUrl)
  const downloadFileName = selectedCertificate
    ? `${selectedCertificate.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'certificate'}.pdf`
    : 'certificate.pdf'

  return (
    <section className='pb-24 pt-32 sm:pt-40'>
      <div className='mx-auto w-full max-w-6xl px-4 sm:px-6'>
        {/* Header */}
        <div className='mb-10'>
          <h1 className='font-serif text-3xl font-bold tracking-tight text-foreground sm:text-4xl'>
            {t('cert_catalog_title')}
          </h1>
          <p className='mt-2 text-sm leading-relaxed text-muted-foreground'>
            {t('cert_catalog_sub')}
          </p>

          {/* Search, Toggle View, and Mobile Indicator */}
          <div className='mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
            <div className='relative w-full sm:max-w-xs'>
              <Search className='absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground' />
              <Input
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder='Cari judul, penerbit, atau ID...'
                className='h-9 rounded-xl pl-9 pr-8 text-xs'
              />
              {searchQuery && (
                <button
                  type='button'
                  onClick={() => setSearchQuery('')}
                  className='absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground'
                  aria-label='Hapus pencarian'
                >
                  <X className='h-3.5 w-3.5' />
                </button>
              )}
            </div>

            <div className='flex flex-wrap items-center gap-2.5'>
              <div className='flex items-center gap-2'>
                <span className='text-xs font-medium text-muted-foreground'>
                  {t('cert_display_mode')}
                </span>
                <Button
                  variant={groupByCompany ? 'default' : 'outline'}
                  size='sm'
                  className='h-8 rounded-xl text-xs'
                  onClick={() => setGroupByCompany(prev => !prev)}
                >
                  {groupByCompany
                    ? t('cert_grouped_company')
                    : t('cert_list_all')}
                </Button>
              </div>

              <div className='inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card/60 px-3 py-1 text-[0.72rem] text-muted-foreground shadow-2xs'>
                <Smartphone className='h-3.5 w-3.5 shrink-0 text-primary' />
                <span>{t('cert_mobile_pdf_tip')}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Content Grid */}
        {loading ? (
          <div className='flex min-h-[400px] items-center justify-center'>
            <div className='text-center'>
              <div className='mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent' />
              <p className='text-xs text-muted-foreground'>
                {t('cert_loading')}
              </p>
            </div>
          </div>
        ) : filteredCertificates.length > 0 ? (
          <div className='space-y-8'>
            {groupByCompany ? (
              <div className='space-y-12'>
                {Object.entries(groupedCertificates).map(([company, certs]) => (
                  <div key={company}>
                    <div className='mb-5 flex items-center justify-between border-b border-border/60 pb-2.5'>
                      <h2 className='font-serif text-xl font-bold tracking-tight sm:text-2xl'>
                        {company}
                      </h2>
                      <span className='rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground'>
                        {certs.length} Sertifikat
                      </span>
                    </div>
                    <div className='grid gap-6 sm:grid-cols-2'>
                      {certs.map(cert => (
                        <CertificateCard
                          key={cert.id}
                          cert={cert}
                          formattedDate={formatCertDate(cert.issued_date)}
                          verifyBadgeLabel={verifyBadgeLabel}
                          viewLabel={viewLabel}
                          onOpenPreview={openPreview}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className='grid gap-6 sm:grid-cols-2'>
                {paginatedCertificates.map(cert => (
                  <CertificateCard
                    key={cert.id}
                    cert={cert}
                    formattedDate={formatCertDate(cert.issued_date)}
                    verifyBadgeLabel={verifyBadgeLabel}
                    viewLabel={viewLabel}
                    onOpenPreview={openPreview}
                  />
                ))}
              </div>
            )}

            <PaginationControls
              currentPage={currentPage}
              totalItems={filteredCertificates.length}
              pageSize={pageSize}
              pageSizeOptions={[8, 16, 24]}
              itemLabel='sertifikat'
              onPageChange={nextPage => {
                setCurrentPage(nextPage)
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
              onPageSizeChange={nextSize => {
                setPageSize(nextSize)
                setCurrentPage(1)
              }}
            />
          </div>
        ) : (
          <div className='flex min-h-[300px] items-center justify-center rounded-2xl border border-dashed border-border p-8'>
            <div className='text-center'>
              <p className='text-sm text-muted-foreground'>
                {t('cert_no_found')}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* On-Demand Certificate Preview Modal (Zero-iframe Mobile & Desktop Canvas Viewer) */}
      <AnimatePresence>
        {showModal && selectedCertificate && activeAssets && (
          <div
            className='fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 backdrop-blur-sm sm:p-4'
            onClick={closeModal}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.2 }}
              className='relative flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-border/80 bg-background shadow-2xl'
              onClick={e => e.stopPropagation()}
            >
              {/* Modal Top Bar */}
              <div className='flex shrink-0 items-center justify-between gap-2 border-b border-border/70 bg-card/60 px-3 py-3 backdrop-blur-md sm:px-6'>
                {hasBothViews ? (
                  <div className='flex items-center gap-1 rounded-xl border border-border/60 bg-muted/70 p-1'>
                    <button
                      type='button'
                      onClick={() => {
                        setPreviewTab('visual')
                        setZoomLevel(1)
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all sm:px-3 ${
                        previewTab === 'visual'
                          ? 'bg-background text-foreground shadow-xs'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <Eye className='h-3.5 w-3.5' />
                      <span>{t('cert_tab_visual')}</span>
                    </button>

                    <button
                      type='button'
                      onClick={() => setPreviewTab('pdf')}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all sm:px-3 ${
                        previewTab === 'pdf'
                          ? 'bg-background text-foreground shadow-xs'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <FileText className='h-3.5 w-3.5 text-red-500' />
                      <span>{t('cert_tab_pdf')}</span>
                    </button>
                  </div>
                ) : (
                  <div className='inline-flex items-center gap-2 text-xs font-semibold text-foreground'>
                    <FileText className='h-4 w-4 text-red-500' />
                    <span className='truncate'>
                      {activeAssets.pdfUrl
                        ? t('cert_tab_pdf')
                        : t('cert_tab_visual')}
                    </span>
                  </div>
                )}

                {/* Right controls: Zoom (for visual image tab) & Close */}
                <div className='flex items-center gap-2'>
                  {previewTab === 'visual' && activeAssets.imageUrl && (
                    <div className='mr-1 hidden items-center gap-1 border-r border-border/60 pr-2 text-xs sm:flex'>
                      <button
                        type='button'
                        onClick={() =>
                          setZoomLevel(prev => Math.max(0.75, prev - 0.25))
                        }
                        className='rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground'
                        title='Zoom out'
                      >
                        <ZoomOut className='h-4 w-4' />
                      </button>
                      <span className='px-1 font-mono text-[0.7rem] text-muted-foreground'>
                        {Math.round(zoomLevel * 100)}%
                      </span>
                      <button
                        type='button'
                        onClick={() =>
                          setZoomLevel(prev => Math.min(2, prev + 0.25))
                        }
                        className='rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground'
                        title='Zoom in'
                      >
                        <ZoomIn className='h-4 w-4' />
                      </button>
                      <button
                        type='button'
                        onClick={() => setZoomLevel(1)}
                        className='rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground'
                        title='Reset zoom'
                      >
                        <RotateCcw className='h-3.5 w-3.5' />
                      </button>
                    </div>
                  )}

                  <button
                    type='button'
                    className='rounded-full bg-muted/80 p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground'
                    onClick={closeModal}
                    aria-label='Tutup pratinjau'
                  >
                    <X className='h-4 w-4 sm:h-5 sm:w-5' />
                  </button>
                </div>
              </div>

              {/* Modal Main Scrollable Content */}
              <div className='flex-1 overflow-y-auto overscroll-contain'>
                {/* 1. VISUAL IMAGE VIEW */}
                {previewTab === 'visual' && (
                  <div className='relative flex min-h-[280px] items-center justify-center overflow-auto bg-muted/30 p-3 sm:min-h-[420px] sm:p-6'>
                    {activeAssets.imageUrl ? (
                      <div
                        className='relative w-full max-w-3xl origin-center overflow-hidden rounded-xl border border-border/80 bg-card shadow-lg transition-transform duration-200'
                        style={{ transform: `scale(${zoomLevel})` }}
                      >
                        <Image
                          src={activeAssets.imageUrl}
                          alt={selectedCertificate.title}
                          width={1000}
                          height={680}
                          sizes='(max-width: 768px) 95vw, 768px'
                          referrerPolicy='no-referrer'
                          priority
                          className='h-auto w-full object-contain'
                        />
                      </div>
                    ) : (
                      <div className='flex flex-col items-center justify-center p-12 text-center text-muted-foreground'>
                        <ShieldCheck className='mb-3 h-12 w-12 text-primary/60' />
                        <p className='text-sm'>{t('cert_no_preview')}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* 2. ON-DEMAND PDF.JS CANVAS VIEWER (Mobile & Desktop) */}
                {previewTab === 'pdf' && activeAssets.pdfUrl && (
                  <PdfCanvasViewer
                    pdfUrl={activeAssets.pdfUrl}
                    title={selectedCertificate.title}
                    downloadFileName={downloadFileName}
                  />
                )}

                {/* Certificate Details & Verification Metadata */}
                <div className='space-y-4 p-4 sm:p-6'>
                  <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
                    <div>
                      <span className='rounded-md border border-border/60 bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground'>
                        {selectedCertificate.company}
                      </span>
                      <h2 className='mt-2 font-serif text-lg font-bold tracking-tight text-foreground sm:text-2xl'>
                        {selectedCertificate.title}
                      </h2>
                    </div>

                    {activeAssets.credentialId && (
                      <div className='flex items-center gap-2 self-start sm:self-auto'>
                        <button
                          type='button'
                          onClick={() => handleCopyId(activeAssets.credentialId!)}
                          className='inline-flex items-center gap-1.5 rounded-xl border border-border/70 bg-card/90 px-3 py-1.5 font-mono text-xs text-foreground shadow-2xs transition-colors hover:bg-muted active:scale-95'
                        >
                          {copiedId === activeAssets.credentialId ? (
                            <>
                              <Check className='h-3.5 w-3.5 text-emerald-500' />
                              <span className='font-semibold text-emerald-600 dark:text-emerald-400'>
                                {t('cert_id_copied')}
                              </span>
                            </>
                          ) : (
                            <>
                              <Copy className='h-3.5 w-3.5 text-muted-foreground' />
                              <span>ID: {activeAssets.credentialId}</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>

                  <div className='flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground'>
                    <div>
                      <span className='font-medium text-foreground'>
                        {t('cert_issued')}:
                      </span>{' '}
                      {formatCertDate(selectedCertificate.issued_date)}
                    </div>
                    <div>
                      <span className='font-medium text-foreground'>
                        Penerima:
                      </span>{' '}
                      Nanda Safiq Alfiansyah
                    </div>
                    <div className='inline-flex items-center gap-1 font-medium text-muted-foreground'>
                      <ShieldCheck className='h-3.5 w-3.5' />
                      <span>
                        {selectedCertificate.certificate_url
                          ? t('cert_verify_link_available')
                          : t('cert_verify_link_missing')}
                      </span>
                    </div>
                  </div>

                  {selectedCertificate.description && (
                    <div className='rounded-xl border border-border/50 bg-muted/30 p-3.5 text-xs leading-relaxed text-muted-foreground sm:text-sm'>
                      <h3 className='mb-1 font-mono text-xs font-semibold uppercase tracking-wider text-foreground'>
                        {t('cert_description')}
                      </h3>
                      <p>{selectedCertificate.description}</p>
                    </div>
                  )}

                  {/* Primary Action Buttons */}
                  <div className='flex flex-wrap gap-2.5 border-t border-border/60 pt-4'>
                    {selectedCertificate.certificate_url && (
                      <Button
                        asChild
                        variant='default'
                        className='h-9 gap-1.5 rounded-xl text-xs'
                      >
                        <a
                          href={selectedCertificate.certificate_url}
                          target='_blank'
                          rel='noopener noreferrer'
                        >
                          <ExternalLink className='h-3.5 w-3.5' />
                          <span>{t('cert_verify_btn')}</span>
                        </a>
                      </Button>
                    )}

                    {activeAssets.pdfUrl && (
                      <Button
                        asChild
                        variant='secondary'
                        className='h-9 gap-1.5 rounded-xl text-xs'
                      >
                        <a
                          href={activeAssets.pdfUrl}
                          download={downloadFileName}
                        >
                          <Download className='h-3.5 w-3.5' />
                          <span>{t('cert_download_pdf')}</span>
                        </a>
                      </Button>
                    )}

                    {hasBothViews && (
                      <Button
                        type='button'
                        variant='outline'
                        className='h-9 gap-1.5 rounded-xl text-xs'
                        onClick={() =>
                          setPreviewTab(prev =>
                            prev === 'visual' ? 'pdf' : 'visual'
                          )
                        }
                      >
                        {previewTab === 'visual' ? (
                          <>
                            <FileText className='h-3.5 w-3.5 text-red-500' />
                            <span>Buka Tab PDF</span>
                          </>
                        ) : (
                          <>
                            <Eye className='h-3.5 w-3.5' />
                            <span>Buka Gambar Sertifikat</span>
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  )
}
