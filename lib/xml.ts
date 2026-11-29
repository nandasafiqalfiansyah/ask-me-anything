import { getSiteUrl } from '@/lib/site'

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export function wrapCdata(value: string): string {
  return `<![CDATA[${value.replace(/]]>/g, ']]]]><![CDATA[>')}]]>`
}

export function toValidDate(value?: string | null): Date {
  if (!value) return new Date()
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed
}

export function resolveFeedSiteUrl(request: Request): string {
  const configured =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.APP_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '')

  if (configured) {
    return configured.replace(/\/$/, '')
  }

  const forwardedHost = request.headers.get('x-forwarded-host')
  const host = forwardedHost || request.headers.get('host')
  if (host) {
    const proto =
      request.headers.get('x-forwarded-proto') ||
      (host.includes('localhost') || host.startsWith('127.0.0.1')
        ? 'http'
        : 'https')
    return `${proto}://${host}`.replace(/\/$/, '')
  }

  return getSiteUrl()
}

export function toAbsoluteUrl(
  urlOrPath: string | null | undefined,
  siteUrl: string
): string | null {
  if (!urlOrPath) return null
  const trimmed = urlOrPath.trim()
  if (!trimmed) return null
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  if (trimmed.startsWith('//')) return `https:${trimmed}`
  return `${siteUrl}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`
}

export function inferImageMimeType(url: string): string {
  const clean = url.split('?')[0].toLowerCase()
  if (clean.endsWith('.png')) return 'image/png'
  if (clean.endsWith('.webp')) return 'image/webp'
  if (clean.endsWith('.gif')) return 'image/gif'
  if (clean.endsWith('.svg')) return 'image/svg+xml'
  if (clean.endsWith('.avif')) return 'image/avif'
  return 'image/jpeg'
}
