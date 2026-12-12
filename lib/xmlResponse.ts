const DEFAULT_CONTENT_TYPE = 'application/xml; charset=utf-8'
const DEFAULT_CACHE_CONTROL =
  'public, max-age=300, s-maxage=300, stale-while-revalidate=3600'

interface XmlResponseOptions {
  contentType?: string
  cacheControl?: string
}

export function createXmlHeadResponse(options?: XmlResponseOptions): Response {
  const headers = new Headers({
    'Content-Type': options?.contentType ?? DEFAULT_CONTENT_TYPE,
    'Cache-Control': options?.cacheControl ?? DEFAULT_CACHE_CONTROL,
    'X-Content-Type-Options': 'nosniff'
  })

  return new Response(null, {
    status: 200,
    headers
  })
}

/**
 * Returns clean UTF-8 XML and lets the platform edge (Vercel/Cloudflare)
 * handle transport compression natively. Manually setting Content-Encoding: br
 * inside a Next.js Route Handler causes double-encoding / cache-variant errors
 * with Google Search Console's Sitemap Fetcher.
 */
export function createCompressedXmlResponse(
  xml: string,
  _request?: Request,
  options?: XmlResponseOptions
): Response {
  const headers = new Headers({
    'Content-Type': options?.contentType ?? DEFAULT_CONTENT_TYPE,
    'Cache-Control': options?.cacheControl ?? DEFAULT_CACHE_CONTROL,
    'X-Content-Type-Options': 'nosniff'
  })

  return new Response(xml, {
    status: 200,
    headers
  })
}
