import { constants as zlibConstants, brotliCompressSync, gzipSync } from 'node:zlib'

const DEFAULT_CONTENT_TYPE = 'application/xml; charset=utf-8'
const DEFAULT_CACHE_CONTROL =
  'public, max-age=300, s-maxage=300, stale-while-revalidate=3600'

interface XmlResponseOptions {
  contentType?: string
  cacheControl?: string
}

function acceptsEncoding(
  acceptEncoding: string,
  encoding: 'br' | 'gzip'
): boolean {
  if (!acceptEncoding) return false
  const parts = acceptEncoding.toLowerCase().split(',')
  for (const rawPart of parts) {
    const [rawName, ...params] = rawPart.trim().split(';')
    if (rawName.trim() !== encoding) continue
    const qParam = params.find(p => p.trim().startsWith('q='))
    if (qParam) {
      const q = Number.parseFloat(qParam.split('=')[1])
      if (Number.isFinite(q) && q <= 0) return false
    }
    return true
  }
  return false
}

export function createXmlHeadResponse(options?: XmlResponseOptions): Response {
  const headers = new Headers({
    'Content-Type': options?.contentType ?? DEFAULT_CONTENT_TYPE,
    'Cache-Control': options?.cacheControl ?? DEFAULT_CACHE_CONTROL,
    Vary: 'Accept-Encoding',
    'X-Content-Type-Options': 'nosniff'
  })

  return new Response(null, {
    status: 200,
    headers
  })
}

export function createCompressedXmlResponse(
  xml: string,
  request: Request,
  options?: XmlResponseOptions
): Response {
  const rawBuffer = Buffer.from(xml, 'utf-8')
  const acceptEncoding = request.headers.get('accept-encoding') ?? ''

  const headers = new Headers({
    'Content-Type': options?.contentType ?? DEFAULT_CONTENT_TYPE,
    'Cache-Control': options?.cacheControl ?? DEFAULT_CACHE_CONTROL,
    Vary: 'Accept-Encoding',
    'X-Content-Type-Options': 'nosniff'
  })

  let body: Buffer = rawBuffer

  if (acceptsEncoding(acceptEncoding, 'br')) {
    body = brotliCompressSync(rawBuffer, {
      params: {
        [zlibConstants.BROTLI_PARAM_MODE]: zlibConstants.BROTLI_MODE_TEXT,
        [zlibConstants.BROTLI_PARAM_QUALITY]: zlibConstants.BROTLI_MAX_QUALITY,
        [zlibConstants.BROTLI_PARAM_SIZE_HINT]: rawBuffer.length
      }
    })
    headers.set('Content-Encoding', 'br')
  } else if (acceptsEncoding(acceptEncoding, 'gzip')) {
    body = gzipSync(rawBuffer, {
      level: zlibConstants.Z_BEST_COMPRESSION
    })
    headers.set('Content-Encoding', 'gzip')
  }

  headers.set('Content-Length', String(body.length))

  return new Response(new Uint8Array(body), {
    status: 200,
    headers
  })
}
