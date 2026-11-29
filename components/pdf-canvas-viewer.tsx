'use client'

import { useEffect, useRef, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileWarning,
  Loader2,
  RotateCcw,
  ZoomIn,
  ZoomOut
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { getPdfJs, type PdfDocumentProxy } from '@/lib/pdf-renderer'

type PdfCanvasViewerProps = {
  pdfUrl: string
  title: string
  downloadFileName: string
}

export default function PdfCanvasViewer({
  pdfUrl,
  title,
  downloadFileName
}: PdfCanvasViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const [pdfDoc, setPdfDoc] = useState<PdfDocumentProxy | null>(null)
  const [numPages, setNumPages] = useState<number>(0)
  const [pageNumber, setPageNumber] = useState<number>(1)
  const [zoom, setZoom] = useState<number>(1)
  const [containerWidth, setContainerWidth] = useState<number>(0)
  const [loadingDoc, setLoadingDoc] = useState<boolean>(true)
  const [renderingPage, setRenderingPage] = useState<boolean>(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  // Track container width smoothly without reacting to vertical address-bar height changes
  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const updateWidth = () => {
      const nextWidth = Math.max(240, Math.floor(el.clientWidth - 24))
      setContainerWidth(prev => (Math.abs(prev - nextWidth) > 8 ? nextWidth : prev))
    }

    updateWidth()

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(() => updateWidth())
      observer.observe(el)
      return () => observer.disconnect()
    }

    window.addEventListener('resize', updateWidth)
    return () => window.removeEventListener('resize', updateWidth)
  }, [])

  // Load PDF document on-demand when modal opens or pdfUrl changes
  useEffect(() => {
    let cancelled = false
    let loadedDoc: PdfDocumentProxy | null = null

    setLoadingDoc(true)
    setErrorMessage(null)
    setPdfDoc(null)
    setNumPages(0)
    setPageNumber(1)
    setZoom(1)

    const load = async () => {
      try {
        const pdfjs = await getPdfJs()
        const loadingTask = pdfjs.getDocument({
          url: pdfUrl,
          withCredentials: false,
          isEvalSupported: false,
          disableAutoFetch: true,
          disableStream: false
        })

        loadedDoc = await loadingTask.promise

        if (cancelled) {
          await loadedDoc.destroy()
          return
        }

        setPdfDoc(loadedDoc)
        setNumPages(loadedDoc.numPages || 1)
      } catch (err) {
        if (!cancelled) {
          console.error('Error loading PDF in canvas viewer:', err)
          setErrorMessage(
            'Pratinjau langsung tidak dapat dimuat. Gunakan tombol Buka PDF atau Unduh di bawah.'
          )
        }
      } finally {
        if (!cancelled) {
          setLoadingDoc(false)
        }
      }
    }

    load()

    return () => {
      cancelled = true
      if (loadedDoc) {
        loadedDoc.destroy().catch(() => {})
      }
    }
  }, [pdfUrl])

  // Render active page to canvas with HiDPI clarity (capped at 2x to protect mobile RAM)
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current || containerWidth <= 0) return

    let cancelled = false
    let cancelRender: (() => void) | null = null

    const renderPage = async () => {
      setRenderingPage(true)

      try {
        const page = await pdfDoc.getPage(pageNumber)
        if (cancelled || !canvasRef.current) return

        const baseViewport = page.getViewport({ scale: 1 })
        const fitScale = containerWidth / baseViewport.width
        const displayScale = Math.max(0.35, fitScale * zoom)

        // Cap device pixel ratio at 2 on mobile to prevent canvas memory crashes
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        const displayViewport = page.getViewport({ scale: displayScale })
        const renderViewport = page.getViewport({ scale: displayScale * dpr })

        const canvas = canvasRef.current
        const ctx = canvas.getContext('2d', { alpha: false })
        if (!ctx) return

        canvas.width = Math.max(1, Math.floor(renderViewport.width))
        canvas.height = Math.max(1, Math.floor(renderViewport.height))
        canvas.style.width = `${Math.floor(displayViewport.width)}px`
        canvas.style.height = `${Math.floor(displayViewport.height)}px`

        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)

        const task = page.render({
          canvasContext: ctx,
          viewport: renderViewport
        })
        cancelRender = () => task.cancel()

        await task.promise
        page.cleanup?.()
      } catch (err: unknown) {
        const isCancelled =
          cancelled ||
          (err instanceof Error && err.name === 'RenderingCancelledException')
        if (!isCancelled) {
          console.error('Error rendering PDF page:', err)
          setErrorMessage('Gagal merender halaman PDF ini.')
        }
      } finally {
        if (!cancelled) {
          setRenderingPage(false)
        }
      }
    }

    renderPage()

    return () => {
      cancelled = true
      try {
        cancelRender?.()
      } catch {}
    }
  }, [pdfDoc, pageNumber, zoom, containerWidth])

  return (
    <div className='flex flex-col bg-muted/20'>
      {/* Viewer Controls Bar (works cleanly on mobile & desktop) */}
      <div className='flex flex-wrap items-center justify-between gap-2 border-b border-border/60 bg-card/90 px-3 py-2.5 sm:px-5'>
        {/* Zoom Controls */}
        <div className='flex items-center gap-1 rounded-xl border border-border/60 bg-muted/60 p-1 text-xs'>
          <button
            type='button'
            onClick={() => setZoom(prev => Math.max(0.75, Number((prev - 0.25).toFixed(2))))}
            disabled={loadingDoc || zoom <= 0.75}
            className='rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-background hover:text-foreground disabled:opacity-40'
            aria-label='Zoom out'
            title='Perkecil'
          >
            <ZoomOut className='h-3.5 w-3.5' />
          </button>
          <span className='min-w-[44px] text-center font-mono text-[0.7rem] font-medium text-foreground'>
            {Math.round(zoom * 100)}%
          </span>
          <button
            type='button'
            onClick={() => setZoom(prev => Math.min(2.25, Number((prev + 0.25).toFixed(2))))}
            disabled={loadingDoc || zoom >= 2.25}
            className='rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-background hover:text-foreground disabled:opacity-40'
            aria-label='Zoom in'
            title='Perbesar'
          >
            <ZoomIn className='h-3.5 w-3.5' />
          </button>
          {zoom !== 1 && (
            <button
              type='button'
              onClick={() => setZoom(1)}
              className='rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-background hover:text-foreground'
              aria-label='Reset zoom'
              title='Reset zoom'
            >
              <RotateCcw className='h-3.5 w-3.5' />
            </button>
          )}
        </div>

        {/* Multi-page Controls (shown only if PDF has > 1 page) */}
        {numPages > 1 && (
          <div className='flex items-center gap-1 rounded-xl border border-border/60 bg-muted/60 p-1 text-xs'>
            <button
              type='button'
              onClick={() => setPageNumber(p => Math.max(1, p - 1))}
              disabled={pageNumber <= 1 || renderingPage}
              className='rounded-lg p-1 text-muted-foreground transition-colors hover:bg-background hover:text-foreground disabled:opacity-40'
              aria-label='Halaman sebelumnya'
            >
              <ChevronLeft className='h-4 w-4' />
            </button>
            <span className='px-1.5 font-mono text-[0.72rem] text-foreground'>
              {pageNumber} / {numPages}
            </span>
            <button
              type='button'
              onClick={() => setPageNumber(p => Math.min(numPages, p + 1))}
              disabled={pageNumber >= numPages || renderingPage}
              className='rounded-lg p-1 text-muted-foreground transition-colors hover:bg-background hover:text-foreground disabled:opacity-40'
              aria-label='Halaman berikutnya'
            >
              <ChevronRight className='h-4 w-4' />
            </button>
          </div>
        )}

        {/* Quick Open / Download */}
        <div className='flex items-center gap-1.5'>
          <Button
            asChild
            size='sm'
            variant='outline'
            className='h-8 gap-1.5 rounded-xl px-2.5 text-xs'
          >
            <a href={pdfUrl} target='_blank' rel='noopener noreferrer'>
              <ExternalLink className='h-3.5 w-3.5' />
              <span className='hidden xs:inline sm:inline'>Buka PDF</span>
            </a>
          </Button>
          <Button
            asChild
            size='sm'
            variant='default'
            className='h-8 gap-1.5 rounded-xl px-2.5 text-xs'
          >
            <a href={pdfUrl} download={downloadFileName}>
              <Download className='h-3.5 w-3.5' />
              <span>Unduh</span>
            </a>
          </Button>
        </div>
      </div>

      {/* Canvas Container: safe horizontal & vertical scrolling when zoomed on mobile */}
      <div
        ref={containerRef}
        className='relative flex min-h-[300px] max-h-[60dvh] w-full items-start justify-center overflow-auto bg-muted/40 p-3 sm:min-h-[420px] sm:max-h-[66vh] sm:p-5'
      >
        {loadingDoc && (
          <div className='flex min-h-[260px] flex-col items-center justify-center gap-2.5 text-center'>
            <Loader2 className='h-7 w-7 animate-spin text-primary' />
            <p className='text-xs text-muted-foreground'>
              Memuat dokumen sertifikat...
            </p>
          </div>
        )}

        {errorMessage && !loadingDoc && (
          <div className='flex min-h-[260px] max-w-sm flex-col items-center justify-center gap-3 p-4 text-center'>
            <div className='flex h-11 w-11 items-center justify-center rounded-full bg-destructive/10 text-destructive'>
              <FileWarning className='h-5 w-5' />
            </div>
            <p className='text-xs leading-relaxed text-muted-foreground'>
              {errorMessage}
            </p>
            <div className='flex flex-wrap items-center justify-center gap-2'>
              <Button asChild size='sm' variant='outline' className='h-8 rounded-xl text-xs gap-1.5'>
                <a href={pdfUrl} target='_blank' rel='noopener noreferrer'>
                  <ExternalLink className='h-3.5 w-3.5' />
                  <span>Buka di Tab Baru</span>
                </a>
              </Button>
              <Button asChild size='sm' variant='default' className='h-8 rounded-xl text-xs gap-1.5'>
                <a href={pdfUrl} download={downloadFileName}>
                  <Download className='h-3.5 w-3.5' />
                  <span>Unduh PDF</span>
                </a>
              </Button>
            </div>
          </div>
        )}

        {!errorMessage && (
          <div
            className={`relative mx-auto transition-opacity duration-200 ${
              loadingDoc ? 'hidden' : 'block'
            }`}
          >
            <canvas
              ref={canvasRef}
              aria-label={`${title} PDF preview`}
              className='block rounded-lg border border-border/70 bg-white shadow-md'
            />
            {renderingPage && (
              <div className='pointer-events-none absolute inset-0 flex items-center justify-center rounded-lg bg-background/40 backdrop-blur-[1px]'>
                <Loader2 className='h-6 w-6 animate-spin text-primary' />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
