'use client'

type PdfViewport = {
  width: number
  height: number
}

type PdfRenderTask = {
  promise: Promise<void>
  cancel: () => void
}

export type PdfPageProxy = {
  getViewport: (params: { scale: number }) => PdfViewport
  render: (params: {
    canvasContext: CanvasRenderingContext2D
    viewport: PdfViewport
  }) => PdfRenderTask
  cleanup?: () => void
}

export type PdfDocumentProxy = {
  numPages: number
  getPage: (pageNumber: number) => Promise<PdfPageProxy>
  destroy: () => Promise<void>
}

type PdfLoadingTask = {
  promise: Promise<PdfDocumentProxy>
  destroy: () => Promise<void>
}

type PdfJsModule = {
  GlobalWorkerOptions: {
    workerSrc: string
  }
  getDocument: (src: {
    url?: string
    data?: ArrayBuffer | Uint8Array
    withCredentials?: boolean
    isEvalSupported?: boolean
    disableAutoFetch?: boolean
    disableStream?: boolean
  }) => PdfLoadingTask
}

let pdfjsPromise: Promise<PdfJsModule> | null = null

export async function getPdfJs(): Promise<PdfJsModule> {
  if (typeof window === 'undefined') {
    throw new Error('PDF renderer can only run in the browser')
  }

  if (!pdfjsPromise) {
    const modulePath = '/pdfjs/pdf.min.mjs'
    pdfjsPromise = import(/* webpackIgnore: true */ modulePath)
      .then((mod: PdfJsModule) => {
        if (mod?.GlobalWorkerOptions) {
          mod.GlobalWorkerOptions.workerSrc = '/pdfjs/pdf.worker.min.mjs'
        }
        return mod
      })
      .catch(err => {
        pdfjsPromise = null
        throw err
      })
  }

  return pdfjsPromise
}

// In-memory cache of rendered thumbnail data URLs keyed by pdfUrl
const thumbnailCache = new Map<string, string>()
const failedThumbnailCache = new Set<string>()

// Concurrency limiter so mobile devices never download/decode dozens of PDFs at once
const MAX_CONCURRENT_RENDERS = 2
let activeRenders = 0

type QueueEntry = {
  run: () => void
  cancel: () => void
}

const renderQueue: QueueEntry[] = []

function pumpQueue() {
  while (activeRenders < MAX_CONCURRENT_RENDERS && renderQueue.length > 0) {
    const next = renderQueue.shift()
    if (next) {
      activeRenders++
      next.run()
    }
  }
}

export function getCachedPdfThumbnail(pdfUrl: string): string | null {
  return thumbnailCache.get(pdfUrl) ?? null
}

export function hasPdfThumbnailFailed(pdfUrl: string): boolean {
  return failedThumbnailCache.has(pdfUrl)
}

/**
 * Queues a lightweight page-1 PDF thumbnail render (max 2 concurrent) with AbortSignal support.
 * Returns a data URL (WebP/JPEG) suitable for instant card preview.
 */
export function renderPdfThumbnailQueued(
  pdfUrl: string,
  options?: { targetWidth?: number; signal?: AbortSignal }
): Promise<string> {
  const cached = thumbnailCache.get(pdfUrl)
  if (cached) {
    return Promise.resolve(cached)
  }

  if (failedThumbnailCache.has(pdfUrl)) {
    return Promise.reject(new Error('Previously failed to render PDF thumbnail'))
  }

  const targetWidth = options?.targetWidth ?? 560
  const signal = options?.signal

  if (signal?.aborted) {
    return Promise.reject(new DOMException('Aborted', 'AbortError'))
  }

  return new Promise<string>((resolve, reject) => {
    let settled = false
    let started = false
    let loadingTask: PdfLoadingTask | null = null
    let renderTask: PdfRenderTask | null = null

    const finish = (cb: () => void) => {
      if (settled) return
      settled = true
      signal?.removeEventListener('abort', handleAbort)
      cb()
    }

    const handleAbort = () => {
      if (!started) {
        const idx = renderQueue.indexOf(entry)
        if (idx !== -1) renderQueue.splice(idx, 1)
        finish(() => reject(new DOMException('Aborted', 'AbortError')))
        return
      }
      try {
        renderTask?.cancel()
      } catch {}
      try {
        loadingTask?.destroy()
      } catch {}
      finish(() => reject(new DOMException('Aborted', 'AbortError')))
    }

    const entry: QueueEntry = {
      cancel: handleAbort,
      run: async () => {
        started = true
        let pdfDoc: PdfDocumentProxy | null = null

        try {
          if (signal?.aborted) {
            throw new DOMException('Aborted', 'AbortError')
          }

          const pdfjs = await getPdfJs()
          loadingTask = pdfjs.getDocument({
            url: pdfUrl,
            withCredentials: false,
            isEvalSupported: false,
            disableAutoFetch: true,
            disableStream: false
          })

          pdfDoc = await loadingTask.promise
          if (signal?.aborted) {
            throw new DOMException('Aborted', 'AbortError')
          }

          const page = await pdfDoc.getPage(1)
          const baseViewport = page.getViewport({ scale: 1 })
          const scale = Math.min(
            Math.max(targetWidth / baseViewport.width, 0.4),
            1.6
          )
          const viewport = page.getViewport({ scale })

          const canvas = document.createElement('canvas')
          canvas.width = Math.max(1, Math.floor(viewport.width))
          canvas.height = Math.max(1, Math.floor(viewport.height))

          const ctx = canvas.getContext('2d', { alpha: false })
          if (!ctx) {
            throw new Error('Canvas 2D context unavailable')
          }

          ctx.fillStyle = '#ffffff'
          ctx.fillRect(0, 0, canvas.width, canvas.height)

          renderTask = page.render({ canvasContext: ctx, viewport })
          await renderTask.promise

          if (signal?.aborted) {
            throw new DOMException('Aborted', 'AbortError')
          }

          // Prefer compact WebP where supported, fallback to JPEG
          let dataUrl = canvas.toDataURL('image/webp', 0.82)
          if (!dataUrl.startsWith('data:image/webp')) {
            dataUrl = canvas.toDataURL('image/jpeg', 0.82)
          }

          // Release canvas backing memory immediately
          canvas.width = 0
          canvas.height = 0
          page.cleanup?.()

          thumbnailCache.set(pdfUrl, dataUrl)
          finish(() => resolve(dataUrl))
        } catch (err: unknown) {
          const isAbort =
            signal?.aborted ||
            (err instanceof Error &&
              (err.name === 'AbortError' ||
                err.name === 'RenderingCancelledException'))

          if (!isAbort) {
            failedThumbnailCache.add(pdfUrl)
          }
          finish(() => reject(err))
        } finally {
          if (pdfDoc) {
            try {
              await pdfDoc.destroy()
            } catch {}
          }
          activeRenders = Math.max(0, activeRenders - 1)
          pumpQueue()
        }
      }
    }

    signal?.addEventListener('abort', handleAbort, { once: true })
    renderQueue.push(entry)
    pumpQueue()
  })
}

/**
 * Generates a lightweight WebP/PNG Blob thumbnail from a local PDF File object.
 * Used during dashboard certificate upload so cards load static images instead of PDFs.
 */
export async function renderPdfFileToThumbnailBlob(
  file: File,
  targetWidth = 900
): Promise<{ blob: Blob; ext: 'webp' | 'jpg'; mimeType: string } | null> {
  let pdfDoc: PdfDocumentProxy | null = null

  try {
    const pdfjs = await getPdfJs()
    const arrayBuffer = await file.arrayBuffer()
    const loadingTask = pdfjs.getDocument({
      data: new Uint8Array(arrayBuffer),
      isEvalSupported: false
    })

    pdfDoc = await loadingTask.promise
    const page = await pdfDoc.getPage(1)
    const baseViewport = page.getViewport({ scale: 1 })
    const scale = Math.min(Math.max(targetWidth / baseViewport.width, 0.5), 2)
    const viewport = page.getViewport({ scale })

    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.floor(viewport.width))
    canvas.height = Math.max(1, Math.floor(viewport.height))

    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) return null

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    await page.render({ canvasContext: ctx, viewport }).promise
    page.cleanup?.()

    const blob = await new Promise<Blob | null>(resolve => {
      canvas.toBlob(
        result => {
          if (result && result.size > 0) {
            resolve(result)
          } else {
            canvas.toBlob(jpeg => resolve(jpeg), 'image/jpeg', 0.86)
          }
        },
        'image/webp',
        0.85
      )
    })

    canvas.width = 0
    canvas.height = 0

    if (!blob) return null
    const isWebp = blob.type === 'image/webp'
    return {
      blob,
      ext: isWebp ? 'webp' : 'jpg',
      mimeType: isWebp ? 'image/webp' : 'image/jpeg'
    }
  } catch (err) {
    console.warn('Could not auto-generate PDF thumbnail:', err)
    return null
  } finally {
    if (pdfDoc) {
      try {
        await pdfDoc.destroy()
      } catch {}
    }
  }
}
