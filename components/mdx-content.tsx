import React, { JSX } from 'react'
import { MDXRemote, MDXRemoteProps } from 'next-mdx-remote/rsc'
import ReactMarkdown from 'react-markdown'

import Counter from '@/components/counter'

const VALID_INTERNAL_EXACT = new Set([
  '/',
  '/posts',
  '/projects',
  '/certificate',
  '/contact',
  '/privacy'
])

const VALID_INTERNAL_PREFIXES = ['/posts/', '/projects/']

const GENERIC_ANCHOR_REGEX =
  /^(here|click here|link|read more|learn more|more|view|details?|this|source|selengkapnya|baca selengkapnya|di sini)$/i

function isValidInternalPath(href: string): boolean {
  const clean = href.split('#')[0].split('?')[0]
  if (VALID_INTERNAL_EXACT.has(clean)) return true
  return VALID_INTERNAL_PREFIXES.some(prefix => clean.startsWith(prefix))
}

function extractText(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node)
  }
  if (Array.isArray(node)) {
    return node.map(extractText).join(' ')
  }
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractText(node.props?.children)
  }
  return ''
}

function getLinkLabelFromHref(href: string): string {
  try {
    const parsed = new URL(href)
    return parsed.hostname.replace(/^www\./, '')
  } catch {
    return href.replace(/^\/+/, '') || 'referensi'
  }
}

const EXTERNAL_URL_REWRITES: Array<{ match: RegExp; replacement: string }> = [
  {
    match: /^https?:\/\/(?:www\.)?ndav\.me\/github\/?$/i,
    replacement: 'https://github.com/nandasafiqalfiansyah'
  },
  {
    match: /^https?:\/\/(?:www\.)?github\.com\/histotalk-team\/?$/i,
    replacement: 'https://github.com/nandasafiqalfiansyah'
  },
  {
    match:
      /^https?:\/\/(?:www\.)?github\.com\/reactwg\/react-server-components\/?$/i,
    replacement: 'https://react.dev/reference/rsc/server-components'
  },
  {
    match: /^https?:\/\/(?:www\.)?npmjs\.com\/package\/schema-dts\/?$/i,
    replacement: 'https://github.com/google/schema-dts'
  }
]

const DEAD_EXTERNAL_PATTERNS: RegExp[] = [
  /^https?:\/\/(?:www\.)?figma\.com\/proto\/IqTrWs7LiiiF9dn2WyB19L\b/i
]

const RESOURCE_EXTENSION_REGEX =
  /\.(js|mjs|cjs|ts|tsx|css|json|xml|svg|png|jpe?g|webp|gif|ico)$/i

const NOFOLLOW_HOSTS = new Set(['chat.ndav.my.id'])

function normalizeExternalHref(rawHref: string): {
  href: string | null
  nofollow: boolean
} {
  if (DEAD_EXTERNAL_PATTERNS.some(pattern => pattern.test(rawHref))) {
    return { href: null, nofollow: false }
  }

  let normalized = rawHref
  for (const rule of EXTERNAL_URL_REWRITES) {
    if (rule.match.test(normalized)) {
      normalized = rule.replacement
      break
    }
  }

  let nofollow = false
  try {
    const parsed = new URL(normalized)
    if (NOFOLLOW_HOSTS.has(parsed.hostname.toLowerCase())) {
      nofollow = true
    }

    // Keep GitHub blob code-viewer links functional while preventing crawlers
    // from classifying .js/.json/.css paths as raw static resource links.
    if (
      (parsed.hostname === 'github.com' ||
        parsed.hostname === 'www.github.com') &&
      parsed.pathname.includes('/blob/') &&
      RESOURCE_EXTENSION_REGEX.test(parsed.pathname) &&
      !parsed.searchParams.has('view')
    ) {
      parsed.searchParams.set('view', 'blob')
      normalized = parsed.toString()
    }
  } catch {
    // Keep normalized string as-is
  }

  return { href: normalized, nofollow }
}

function SafeAnchor({
  href,
  children,
  ...props
}: React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  const cleanHref = typeof href === 'string' ? href.trim() : ''

  if (!cleanHref) {
    return <span>{children}</span>
  }

  // Prevent broken internal relative links imported from external markdown sources (e.g. /services)
  if (cleanHref.startsWith('/') && !cleanHref.startsWith('//')) {
    if (!isValidInternalPath(cleanHref)) {
      return <span className='font-medium text-foreground'>{children}</span>
    }
    return (
      <a href={cleanHref} {...props}>
        {children}
      </a>
    )
  }

  const isExternal = /^https?:\/\//i.test(cleanHref)
  let resolvedHref = cleanHref
  let relValue = 'noopener noreferrer'

  if (isExternal) {
    const normalized = normalizeExternalHref(cleanHref)
    if (!normalized.href) {
      return <span className='font-medium text-foreground'>{children}</span>
    }
    resolvedHref = normalized.href
    if (normalized.nofollow) {
      relValue = 'nofollow noopener noreferrer'
    }
  }

  const anchorText = extractText(children).replace(/\s+/g, ' ').trim()
  const needsDescriptiveContext =
    !anchorText || GENERIC_ANCHOR_REGEX.test(anchorText)

  return (
    <a
      href={resolvedHref}
      {...(isExternal ? { target: '_blank', rel: relValue } : {})}
      {...props}
    >
      {children}
      {needsDescriptiveContext && (
        <span className='sr-only'> ({getLinkLabelFromHref(resolvedHref)})</span>
      )}
    </a>
  )
}

function DemotedHeading1(props: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h2 {...props} />
}

const mdxComponents = {
  h1: DemotedHeading1,
  a: SafeAnchor,
  Counter
}

const markdownComponents = {
  h1: DemotedHeading1,
  a: SafeAnchor
}

export default async function MDXContent(
  props: JSX.IntrinsicAttributes & MDXRemoteProps
) {
  try {
    return await MDXRemote({
      ...props,
      components: { ...mdxComponents, ...(props.components || {}) }
    })
  } catch {
    const fallbackSource =
      typeof props.source === 'string' ? props.source : String(props.source ?? '')
    return (
      <ReactMarkdown components={markdownComponents}>
        {fallbackSource}
      </ReactMarkdown>
    )
  }
}
