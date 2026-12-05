export function stripMarkdownToPlainText(markdown?: string | null): string {
  if (!markdown) return ''

  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*\d+\.\s+/gm, '')
    .replace(/^\s*>\s+/gm, '')
    .replace(/[*_~]+/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function truncateAtWordBoundary(text: string, maxLength: number): string {
  const clean = text.trim()
  if (clean.length <= maxLength) return clean

  const sliced = clean.slice(0, maxLength - 1)
  const lastSpace = sliced.lastIndexOf(' ')
  const cut = lastSpace > Math.floor(maxLength * 0.6) ? sliced.slice(0, lastSpace) : sliced
  return `${cut.replace(/[.,;:!?-]+$/, '').trim()}…`
}

export function buildSeoTitle(
  rawTitle?: string | null,
  fallback = 'Artikel Teknis',
  maxLength = 51
): string {
  const clean = (rawTitle || '').replace(/[`*_~]+/g, '').replace(/\s+/g, ' ').trim()
  const base = clean || fallback
  if (base.length <= maxLength) return base
  return truncateAtWordBoundary(base, maxLength)
}

export function buildSeoDescription(
  summary?: string | null,
  content?: string | null,
  fallback = 'Artikel teknis, studi kasus, dan panduan Software Engineering oleh Nanda Safiq Alfiansyah.'
): string {
  const cleanSummary = stripMarkdownToPlainText(summary)
  if (cleanSummary.length >= 90) {
    return truncateAtWordBoundary(cleanSummary, 158)
  }

  const cleanContent = stripMarkdownToPlainText(content)
  if (cleanSummary && cleanContent) {
    const combined = cleanContent.toLowerCase().startsWith(cleanSummary.toLowerCase())
      ? cleanContent
      : `${cleanSummary}. ${cleanContent}`
    return truncateAtWordBoundary(combined, 158)
  }

  if (cleanContent) {
    return truncateAtWordBoundary(cleanContent, 158)
  }

  if (cleanSummary) {
    return truncateAtWordBoundary(cleanSummary, 158)
  }

  return truncateAtWordBoundary(fallback, 158)
}

export function countWords(markdown?: string | null): number {
  const plain = stripMarkdownToPlainText(markdown)
  if (!plain) return 0
  return plain.split(/\s+/).filter(Boolean).length
}

export function toIsoDurationMinutes(minutes: number): string {
  const safeMinutes = Math.max(1, Math.round(minutes || 1))
  return `PT${safeMinutes}M`
}

export function toAbsoluteSeoImage(
  image: string | null | undefined,
  siteUrl: string
): string {
  const fallback = `${siteUrl}/opengraph-image`
  if (!image || typeof image !== 'string') return fallback
  const trimmed = image.trim()
  if (!trimmed) return fallback
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed
  }
  if (trimmed.startsWith('/')) {
    return `${siteUrl}${trimmed}`
  }
  return `${siteUrl}/${trimmed}`
}
