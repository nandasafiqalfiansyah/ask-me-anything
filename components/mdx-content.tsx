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
  const anchorText = extractText(children).replace(/\s+/g, ' ').trim()
  const needsDescriptiveContext =
    !anchorText || GENERIC_ANCHOR_REGEX.test(anchorText)

  return (
    <a
      href={cleanHref}
      {...(isExternal
        ? { target: '_blank', rel: 'noopener noreferrer' }
        : {})}
      {...props}
    >
      {children}
      {needsDescriptiveContext && (
        <span className='sr-only'> ({getLinkLabelFromHref(cleanHref)})</span>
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
