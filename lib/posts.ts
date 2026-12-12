import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import {
  getPostFromDb,
  hasSupabaseServerConfig,
  listPostsFromDb
} from './postsDb'
import {
  getPostViewsMapStore,
  getPostViewCountStore,
  incrementPostViewCountStore
} from './postViewsStore'
import { getCommentCountsBySlugs } from './commentsDb'
import { getPostLikesMapStore } from './postLikesStore'

const rootDirectory = path.join(process.cwd(), 'content', 'posts')
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export type Post = {
  metadata: PostMetadata
  content: string
}

export type PostMetadata = {
  title?: string
  summary?: string
  image?: string
  author?: string
  publishedAt?: string
  published?: boolean
  slug: string
  viewCount?: number
  commentCount?: number
  likeCount?: number
  tags?: string[]
}

export type PostsPage = {
  posts: PostMetadata[]
  hasMore: boolean
  total: number
}

function isValidSlug(slug: string): boolean {
  return SLUG_REGEX.test(slug)
}

async function getPostViewsMap(
  slugs: string[]
): Promise<Record<string, number>> {
  return getPostViewsMapStore(slugs)
}

export async function getPostViewCount(slug: string): Promise<number> {
  return getPostViewCountStore(slug)
}

export async function incrementPostViewCount(slug: string): Promise<number> {
  return incrementPostViewCountStore(slug)
}

async function getPostBySlugFromFiles(slug: string): Promise<Post | null> {
  try {
    const filePath = path.join(rootDirectory, `${slug}.mdx`)
    const fileContent = fs.readFileSync(filePath, { encoding: 'utf8' })
    const { data, content } = matter(fileContent)
    if (data.published === false) {
      return null
    }
    return { metadata: { ...data, slug }, content }
  } catch {
    return null
  }
}

async function getPostsFromFiles(limit?: number): Promise<PostMetadata[]> {
  if (!fs.existsSync(rootDirectory)) {
    return []
  }

  const files = fs.readdirSync(rootDirectory)

  const posts = files
    .map(file => getPostMetadata(file))
    .filter(post => post.published !== false)
    .sort((a, b) => {
      if (new Date(a.publishedAt ?? '') < new Date(b.publishedAt ?? '')) {
        return 1
      }
      return -1
    })

  return limit ? posts.slice(0, limit) : posts
}

export async function getPostBySlug(slug: string): Promise<Post | null> {
  if (hasSupabaseServerConfig()) {
    try {
      const row = await getPostFromDb(slug)
      if (row) {
        return {
          metadata: {
            title: row.title,
            summary: row.summary,
            image: row.image,
            author: row.author,
            publishedAt: row.publishedAt,
            slug: row.slug
          },
          content: row.content
        }
      }
    } catch (error) {
      console.error('Error fetching post from Supabase:', error)
    }
  }

  return getPostBySlugFromFiles(slug)
}

export async function getPosts(
  limit?: number,
  options?: { fallbackToFiles?: boolean }
): Promise<PostMetadata[]> {
  if (hasSupabaseServerConfig()) {
    try {
      const timeoutPromise = new Promise<any[]>((_, reject) =>
        setTimeout(
          () => reject(new Error('Supabase posts query timed out')),
          2500
        )
      )
      const rows = await Promise.race([
        listPostsFromDb({ includeContent: false, limit }),
        timeoutPromise
      ])
      const postList = rows
      const slugs = postList.map(post => post.slug)
      const [viewsMap, commentsMap, likesData] = await Promise.all([
        getPostViewsMap(slugs),
        getCommentCountsBySlugs(slugs),
        getPostLikesMapStore(slugs)
      ])

      return postList.map(post => ({
        title: post.title,
        summary: post.summary,
        image: post.image,
        author: post.author,
        publishedAt: post.publishedAt,
        slug: post.slug,
        viewCount: viewsMap[post.slug] ?? 0,
        commentCount: commentsMap[post.slug] ?? 0,
        likeCount: likesData.counts[post.slug] ?? 0
      }))
    } catch (error) {
      console.error('Error fetching posts from Supabase:', error)
      // For surfaces that must never show bundled sample posts as current data.
      if (options?.fallbackToFiles === false) return []
    }
  }

  const postList = await getPostsFromFiles(limit)
  const slugs = postList.map(post => post.slug)
  const [viewsMap, commentsMap, likesData] = await Promise.all([
    getPostViewsMap(slugs),
    getCommentCountsBySlugs(slugs),
    getPostLikesMapStore(slugs)
  ])

  return postList.map(post => ({
    ...post,
    viewCount: viewsMap[post.slug] ?? 0,
    commentCount: commentsMap[post.slug] ?? 0,
    likeCount: likesData.counts[post.slug] ?? 0
  }))
}

/**
 * Fetch a small chronological slice for the public archive.  Keeping the
 * payload bounded is important once imported articles grow beyond a handful.
 */
export async function getPostsPage({
  page = 1,
  limit = 24
}: {
  page?: number
  limit?: number
} = {}): Promise<PostsPage> {
  const safePage = Math.max(1, Math.floor(page))
  const safeLimit = Math.min(48, Math.max(1, Math.floor(limit)))
  const offset = (safePage - 1) * safeLimit

  if (hasSupabaseServerConfig()) {
    try {
      const { supabaseAdmin } = await import('./supabaseAdmin')
      const { data, error, count } = await supabaseAdmin
        .from('posts')
        .select('slug, title, summary, image_url, author, published_at', {
          count: 'exact'
        })
        .eq('published', true)
        .order('published_at', { ascending: false })
        .range(offset, offset + safeLimit - 1)

      if (error) throw error

      const rows = data ?? []
      const slugs = rows.map(row => row.slug)
      const [viewsMap, commentsMap, likesData] = await Promise.all([
        getPostViewsMap(slugs),
        getCommentCountsBySlugs(slugs),
        getPostLikesMapStore(slugs)
      ])
      const total = count ?? rows.length

      return {
        posts: rows.map(row => ({
          title: row.title,
          summary: row.summary,
          image: row.image_url,
          author: row.author,
          publishedAt: row.published_at,
          slug: row.slug,
          viewCount: viewsMap[row.slug] ?? 0,
          commentCount: commentsMap[row.slug] ?? 0,
          likeCount: likesData.counts[row.slug] ?? 0
        })),
        hasMore: offset + rows.length < total,
        total
      }
    } catch (error) {
      console.error('Error fetching a page of posts from Supabase:', error)
    }
  }

  const allPosts = await getPostsFromFiles()
  const posts = allPosts.slice(offset, offset + safeLimit)
  const slugs = posts.map(post => post.slug)
  const [viewsMap, commentsMap, likesData] = await Promise.all([
    getPostViewsMap(slugs),
    getCommentCountsBySlugs(slugs),
    getPostLikesMapStore(slugs)
  ])

  return {
    posts: posts.map(post => ({
      ...post,
      viewCount: viewsMap[post.slug] ?? 0,
      commentCount: commentsMap[post.slug] ?? 0,
      likeCount: likesData.counts[post.slug] ?? 0
    })),
    hasMore: offset + posts.length < allPosts.length,
    total: allPosts.length
  }
}

export async function getPostsForSitemap(): Promise<PostMetadata[]> {
  const localPosts = await getPostsFromFiles().catch(() => [])
  const merged = new Map<string, PostMetadata>()

  for (const post of localPosts) {
    if (post.slug) {
      merged.set(post.slug, post)
    }
  }

  if (hasSupabaseServerConfig()) {
    try {
      const { supabaseAdmin } = await import('./supabaseAdmin')
      const PAGE_SIZE = 1000
      const MAX_PAGES = 10

      const fetchAllFromDb = async () => {
        const collected: Array<{
          slug: string
          title: string
          summary: string | null
          image_url: string | null
          author: string | null
          published_at: string
        }> = []

        for (let page = 0; page < MAX_PAGES; page++) {
          const from = page * PAGE_SIZE
          const to = from + PAGE_SIZE - 1
          const { data, error } = await supabaseAdmin
            .from('posts')
            .select('slug, title, summary, image_url, author, published_at')
            .eq('published', true)
            .order('published_at', { ascending: false })
            .range(from, to)

          if (error) throw error
          if (!Array.isArray(data) || data.length === 0) break

          collected.push(...data)
          if (data.length < PAGE_SIZE) break
        }

        return collected
      }

      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(
          () => reject(new Error('Supabase sitemap posts query timed out')),
          10000
        )
      )

      const dbRows = await Promise.race([fetchAllFromDb(), timeoutPromise])
      for (const row of dbRows) {
        if (!row.slug) continue
        merged.set(row.slug, {
          slug: row.slug,
          title: row.title,
          summary: row.summary ?? '',
          image: row.image_url ?? undefined,
          author: row.author ?? 'Nanda Safiq Alfiansyah',
          publishedAt: row.published_at
        })
      }
    } catch (error) {
      console.error('Error fetching posts for sitemap:', error)
    }
  }

  return Array.from(merged.values()).sort(
    (a, b) =>
      new Date(b.publishedAt ?? 0).getTime() -
      new Date(a.publishedAt ?? 0).getTime()
  )
}

export async function getRelatedPosts(
  currentSlug: string,
  limit = 4
): Promise<PostMetadata[]> {
  const allPosts = await getPostsForSitemap().catch(() => [])
  if (allPosts.length <= 1) return []

  const current = allPosts.find(p => p.slug === currentSlug)
  const extractTokens = (text: string) =>
    new Set(
      text
        .toLowerCase()
        .replace(/[^a-z0-9\s]+/g, ' ')
        .split(/\s+/)
        .filter(word => word.length >= 3)
    )

  const currentTokens = current
    ? extractTokens(`${current.title || ''} ${current.summary || ''}`)
    : new Set<string>()

  return allPosts
    .filter(p => p.slug !== currentSlug)
    .map(candidate => {
      const candidateTokens = extractTokens(
        `${candidate.title || ''} ${candidate.summary || ''}`
      )
      let overlap = 0
      currentTokens.forEach(token => {
        if (candidateTokens.has(token)) overlap += 1
      })
      return { candidate, overlap }
    })
    .sort((a, b) => {
      if (b.overlap !== a.overlap) return b.overlap - a.overlap
      return (
        new Date(b.candidate.publishedAt ?? 0).getTime() -
        new Date(a.candidate.publishedAt ?? 0).getTime()
      )
    })
    .slice(0, limit)
    .map(item => item.candidate)
}

export async function getAdjacentPosts(currentSlug: string): Promise<{
  prev: PostMetadata | null
  next: PostMetadata | null
}> {
  const allPosts = await getPostsForSitemap().catch(() => [])
  if (allPosts.length <= 1) return { prev: null, next: null }

  const idx = allPosts.findIndex(p => p.slug === currentSlug)
  if (idx === -1) {
    return { prev: allPosts[0] ?? null, next: allPosts[1] ?? null }
  }

  const prev = allPosts[(idx - 1 + allPosts.length) % allPosts.length]
  const next = allPosts[(idx + 1) % allPosts.length]

  return {
    prev: prev && prev.slug !== currentSlug ? prev : null,
    next:
      next && next.slug !== currentSlug && next.slug !== prev?.slug
        ? next
        : null
  }
}

export function getPostMetadata(filepath: string): PostMetadata {
  const slug = filepath.replace(/\.mdx$/, '')
  const filePath = path.join(rootDirectory, filepath)
  const fileContent = fs.readFileSync(filePath, { encoding: 'utf8' })
  const { data } = matter(fileContent)
  return { ...data, slug, published: data.published !== false }
}
