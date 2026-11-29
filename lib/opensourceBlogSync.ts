import { supabaseAdmin } from './supabaseAdmin'
import { hasSupabaseServerConfig, listPostsFromDb, slugify } from './postsDb'
import { PostMetadata } from './posts'
import { getPostViewsMapStore } from './postViewsStore'
import { getCommentCountsBySlugs } from './commentsDb'
import { getPostLikesMapStore } from './postLikesStore'

const DEVTO_API_ORIGIN = 'https://dev.to'

const CURATED_TOPICS = [
  'nextjs',
  'typescript',
  'webdev',
  'backend',
  'ai',
  'devops',
  'opensource',
  'react',
  'postgresql',
  'javascript'
] as const

const ALLOWED_IMAGE_HOSTS = new Set([
  'media2.dev.to',
  'media.dev.to',
  'dev-to-uploads.s3.amazonaws.com',
  'res.cloudinary.com',
  'github.com',
  'raw.githubusercontent.com'
])

const AUTO_SYNC_COOLDOWN_MS = 10 * 1000 // 10s guard against StrictMode double-mount & rapid spam
const FETCH_TIMEOUT_MS = 6000

let lastSyncCompletedAt = 0
let topicCursor = 0
let pageCursor = 1
let inflightSync: Promise<OpenSourceSyncResult> | null = null

type DevToArticleSummary = {
  id: number
  title: string
  description: string | null
  slug: string
  url: string
  canonical_url: string | null
  cover_image: string | null
  social_image: string | null
  published_at: string
  tag_list: string[] | string
  user?: {
    name?: string
    username?: string
  }
}

type DevToArticleDetail = DevToArticleSummary & {
  body_markdown?: string
}

export type OpenSourceSyncResult = {
  synced: boolean
  addedCount: number
  addedPosts: PostMetadata[]
  posts: PostMetadata[]
  source: 'dev.to'
  topic?: string
  skippedReason?: string
}

function isSafeHttpsUrl(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null
  try {
    const parsed = new URL(raw.trim())
    if (parsed.protocol !== 'https:') return null
    return parsed.toString()
  } catch {
    return null
  }
}

function isAllowedCoverImage(raw: string | null | undefined): string | null {
  const safeUrl = isSafeHttpsUrl(raw)
  if (!safeUrl) return null
  try {
    const parsed = new URL(safeUrl)
    if (!ALLOWED_IMAGE_HOSTS.has(parsed.hostname)) {
      return null
    }
    return safeUrl
  } catch {
    return null
  }
}

function sanitizeInlineProse(segment: string): string {
  // Split by inline code spans (`...`) so code examples remain untouched
  const parts = segment.split(/(`[^`]*`)/g)
  return parts
    .map((part, idx) => {
      if (idx % 2 === 1) return part
      return part
        // Remove Liquid embeds like {% youtube ... %}
        .replace(/\{%[\s\S]*?%\}/g, '')
        // Remove HTML comments
        .replace(/<!--[\s\S]*?-->/g, '')
        // Strip dangerous HTML elements completely
        .replace(/<(script|style|iframe|object|embed|form|svg)[^>]*>[\s\S]*?<\/\1>/gi, '')
        // Convert simple <br> tags to newlines
        .replace(/<br\s*\/?>/gi, '\n')
        // Strip remaining raw HTML tags
        .replace(/<\/?[a-zA-Z][^>]*>/g, '')
        // Neutralize unsafe URI schemes inside Markdown links/images
        .replace(/\]\(\s*(?:javascript|vbscript|data):[^)]*\)/gi, '](#)')
        // Neutralize MDX expression braces and stray angle brackets
        .replace(/\{/g, '\\{')
        .replace(/\}/g, '\\}')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
    })
    .join('')
}

/**
 * Sanitizes third-party Markdown into MDX-safe Markdown:
 * - Preserves fenced code blocks intact
 * - Strips frontmatter, Liquid tags, raw HTML, and JSX/JS expressions
 * - Neutralizes top-level import/export statements outside code blocks
 */
export function sanitizeMarkdownForMdx(
  rawMarkdown: string,
  meta: {
    authorName: string
    sourceUrl: string | null
    tags: string[]
  }
): string {
  let content = (rawMarkdown || '').replace(/\r\n/g, '\n').trim()

  // Strip YAML frontmatter if included at top of body_markdown
  if (content.startsWith('---')) {
    const endIdx = content.indexOf('\n---', 3)
    if (endIdx !== -1) {
      content = content.slice(endIdx + 4).trim()
    }
  }

  // Split by fenced code blocks (```...```) so code blocks stay clean
  const lines = content.split('\n')
  const outLines: string[] = []
  let inCodeFence = false

  for (const line of lines) {
    const trimmed = line.trimStart()
    if (trimmed.startsWith('```')) {
      inCodeFence = !inCodeFence
      // Normalize fence language to simple safe identifier
      if (inCodeFence) {
        const lang = trimmed.slice(3).trim().split(/\s+/)[0]?.replace(/[^a-zA-Z0-9_-]/g, '') || ''
        outLines.push('```' + lang)
      } else {
        outLines.push('```')
      }
      continue
    }

    if (inCodeFence) {
      outLines.push(line)
      continue
    }

    // Preserve markdown blockquotes (`> `) cleanly before escaping angle brackets
    const quoteMatch = line.match(/^(\s*>\s?)(.*)$/)
    if (quoteMatch) {
      outLines.push(`${quoteMatch[1]}${sanitizeInlineProse(quoteMatch[2])}`)
      continue
    }

    // Prevent top-level MDX ESM import/export injection
    if (/^\s*(import|export)\s+/.test(line)) {
      outLines.push(`\`${line.replace(/`/g, "'")}\``)
      continue
    }

    outLines.push(sanitizeInlineProse(line))
  }

  if (inCodeFence) {
    outLines.push('```')
  }

  // Keep article body within reasonable size (~18k chars)
  let cleaned = outLines
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

  if (cleaned.length > 18000) {
    cleaned = `${cleaned.slice(0, 18000).trim()}\n\n...`
  }

  const tagBadges = meta.tags.length > 0 ? `Topik: ${meta.tags.map(t => `\`#${t}\``).join(' ')}` : ''
  const attributionLines = [
    '',
    '---',
    '',
    meta.sourceUrl
      ? `> Sumber artikel open-source oleh **${meta.authorName}** di DEV Community — [Baca artikel asli](${meta.sourceUrl}).`
      : `> Sumber artikel open-source oleh **${meta.authorName}** di DEV Community.`
  ]
  if (tagBadges) {
    attributionLines.push(`> ${tagBadges}`)
  }

  return `${cleaned}\n${attributionLines.join('\n')}`
}

async function fetchJsonWithTimeout<T>(url: string): Promise<T> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
  try {
    const response = await fetch(url, {
      headers: {
        Accept: 'application/vnd.forem.api-v1+json, application/json',
        'User-Agent': 'PortfolioOpenSourceBlogSync/1.0'
      },
      cache: 'no-store',
      signal: controller.signal
    })
    if (!response.ok) {
      throw new Error(`Open-source feed returned HTTP ${response.status}`)
    }
    return (await response.json()) as T
  } finally {
    clearTimeout(timeout)
  }
}

async function getCurrentPostsMetadata(): Promise<PostMetadata[]> {
  const rows = await listPostsFromDb()
  const slugs = rows.map(r => r.slug)
  const [viewsMap, commentsMap, likesData] = await Promise.all([
    getPostViewsMapStore(slugs),
    getCommentCountsBySlugs(slugs),
    getPostLikesMapStore(slugs)
  ])
  return rows.map(post => ({
    title: post.title,
    summary: post.summary,
    image: post.image,
    author: post.author,
    publishedAt: post.publishedAt,
    published: post.published,
    slug: post.slug,
    viewCount: viewsMap[post.slug] ?? 0,
    commentCount: commentsMap[post.slug] ?? 0,
    likeCount: likesData.counts[post.slug] ?? 0
  }))
}

async function runSyncInternal(options: {
  limit: number
}): Promise<OpenSourceSyncResult> {
  if (!hasSupabaseServerConfig()) {
    return {
      synced: false,
      addedCount: 0,
      addedPosts: [],
      posts: [],
      source: 'dev.to',
      skippedReason: 'supabase_not_configured'
    }
  }

  const now = Date.now()
  if (lastSyncCompletedAt > 0 && now - lastSyncCompletedAt < AUTO_SYNC_COOLDOWN_MS) {
    const posts = await getCurrentPostsMetadata()
    return {
      synced: false,
      addedCount: 0,
      addedPosts: [],
      posts,
      source: 'dev.to',
      skippedReason: 'cooldown_active'
    }
  }

  const existingRows = await listPostsFromDb({ includeDrafts: true })
  const existingSlugs = new Set(existingRows.map(r => r.slug))

  let topic: string = CURATED_TOPICS[topicCursor % CURATED_TOPICS.length]
  let candidates: DevToArticleSummary[] = []

  // Rotate through up to 3 topics & pages to reliably find fresh non-duplicate articles
  for (let attempt = 0; attempt < 3 && candidates.length === 0; attempt++) {
    topic = CURATED_TOPICS[topicCursor % CURATED_TOPICS.length]
    const currentPage = pageCursor
    topicCursor = (topicCursor + 1) % CURATED_TOPICS.length
    if (topicCursor === 0) {
      pageCursor = pageCursor >= 10 ? 1 : pageCursor + 1
    }

    const listUrl = `${DEVTO_API_ORIGIN}/api/articles?tag=${encodeURIComponent(topic)}&per_page=15&page=${currentPage}`
    const summaries = await fetchJsonWithTimeout<DevToArticleSummary[]>(listUrl)

    candidates = (Array.isArray(summaries) ? summaries : []).filter(item => {
      if (!item || typeof item.id !== 'number' || !item.title) return false
      const candidateSlug = slugify(item.title).slice(0, 90)
      if (!candidateSlug || existingSlugs.has(candidateSlug)) return false
      return true
    })
  }

  const addedPosts: PostMetadata[] = []

  for (const candidate of candidates) {
    if (addedPosts.length >= options.limit) break

    const slug = slugify(candidate.title).slice(0, 90)
    if (!slug || existingSlugs.has(slug)) continue

    try {
      const detailUrl = `${DEVTO_API_ORIGIN}/api/articles/${encodeURIComponent(String(candidate.id))}`
      const detail = await fetchJsonWithTimeout<DevToArticleDetail>(detailUrl)

      if (!detail.body_markdown || detail.body_markdown.trim().length < 250) {
        continue
      }

      const tags = Array.isArray(detail.tag_list)
        ? detail.tag_list.filter((t): t is string => typeof t === 'string').slice(0, 5)
        : typeof detail.tag_list === 'string'
          ? detail.tag_list
              .split(',')
              .map(t => t.trim())
              .filter(Boolean)
              .slice(0, 5)
          : [topic]

      const authorName =
        detail.user?.name?.trim() ||
        detail.user?.username?.trim() ||
        'DEV Community'
      const sourceUrl = isSafeHttpsUrl(detail.canonical_url || detail.url)
      const coverImage =
        isAllowedCoverImage(detail.cover_image) ||
        isAllowedCoverImage(detail.social_image)

      const safeContent = sanitizeMarkdownForMdx(detail.body_markdown, {
        authorName,
        sourceUrl,
        tags
      })

      const summary =
        (detail.description || candidate.description || '')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 240) || `Artikel open-source tentang ${tags.join(', ') || topic}.`

      const publishedAt = detail.published_at
        ? new Date(detail.published_at).toISOString().slice(0, 10)
        : new Date().toISOString().slice(0, 10)

      const { data: inserted, error } = await supabaseAdmin
        .from('posts')
        .insert({
          slug,
          title: detail.title.trim().slice(0, 180),
          summary,
          image_url: coverImage,
          author: `${authorName} (Open-Source)`,
          published_at: publishedAt,
          published: true,
          content: safeContent
        })
        .select('slug, title, summary, image_url, author, published_at, published')
        .single()

      if (error) {
        // Ignore duplicate slug race condition cleanly
        if (error.code === '23505') {
          existingSlugs.add(slug)
          continue
        }
        console.error('Failed to insert scraped open-source post:', error.message)
        continue
      }

      if (inserted) {
        existingSlugs.add(slug)
        addedPosts.push({
          slug: inserted.slug,
          title: inserted.title,
          summary: inserted.summary ?? '',
          image: inserted.image_url ?? undefined,
          author: inserted.author ?? authorName,
          publishedAt: inserted.published_at,
          published: inserted.published,
          viewCount: 0,
          commentCount: 0,
          likeCount: 0,
          tags
        })
      }
    } catch (itemError) {
      console.error('Error fetching individual open-source article:', itemError)
    }
  }

  lastSyncCompletedAt = Date.now()
  const posts = await getCurrentPostsMetadata()

  return {
    synced: true,
    addedCount: addedPosts.length,
    addedPosts,
    posts,
    source: 'dev.to',
    topic
  }
}

export async function syncOpenSourcePosts(options?: {
  limit?: number
}): Promise<OpenSourceSyncResult> {
  const rawLimit = typeof options?.limit === 'number' ? options.limit : 1
  const limit = Math.max(1, Math.min(3, Math.floor(rawLimit)))

  if (inflightSync) {
    return inflightSync
  }

  inflightSync = runSyncInternal({ limit }).finally(() => {
    inflightSync = null
  })

  return inflightSync
}
