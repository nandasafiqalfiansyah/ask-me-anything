import fs from 'fs'
import path from 'path'
import { isSupabaseAdminConfigured, supabaseAdmin } from './supabaseAdmin'

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const VOTER_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const STORAGE_DIR = path.join(process.cwd(), '.data')
const STORAGE_FILE = path.join(STORAGE_DIR, 'post-likes.json')

type LocalLikesData = Record<string, string[]>

let memoryLikes: LocalLikesData = Object.create(null)
let isLoadedFromFile = false
let supabaseLikesTableMissing = false

export function isValidPostSlug(slug: string): boolean {
  return slug.length > 0 && slug.length <= 200 && SLUG_REGEX.test(slug)
}

export function isValidVoterId(voterId: string): boolean {
  return VOTER_REGEX.test(voterId)
}

function isMissingTableError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const e = error as { code?: string; message?: string }
  const msg = e.message || ''
  return (
    e.code === 'PGRST205' ||
    e.code === '42P01' ||
    msg.includes('Could not find the table') ||
    msg.includes('does not exist')
  )
}

function loadLocalLikes(): LocalLikesData {
  if (isLoadedFromFile) {
    return memoryLikes
  }

  const next: LocalLikesData = Object.create(null)
  try {
    if (!fs.existsSync(STORAGE_DIR)) {
      fs.mkdirSync(STORAGE_DIR, { recursive: true })
    }

    if (fs.existsSync(STORAGE_FILE)) {
      const raw = fs.readFileSync(STORAGE_FILE, 'utf8')
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        for (const [slug, voters] of Object.entries(parsed)) {
          if (isValidPostSlug(slug) && Array.isArray(voters)) {
            const validVoters = Array.from(
              new Set(
                voters.filter(
                  (v): v is string => typeof v === 'string' && isValidVoterId(v)
                )
              )
            )
            if (validVoters.length > 0) {
              next[slug] = validVoters
            }
          }
        }
      }
    }
  } catch (error) {
    console.error('Failed to load local post likes file:', error)
  }

  memoryLikes = next
  isLoadedFromFile = true
  return memoryLikes
}

function saveLocalLikes(data: LocalLikesData): void {
  try {
    if (!fs.existsSync(STORAGE_DIR)) {
      fs.mkdirSync(STORAGE_DIR, { recursive: true })
    }
    const plain: Record<string, string[]> = {}
    for (const key of Object.keys(data)) {
      if (isValidPostSlug(key) && data[key]?.length) {
        plain[key] = data[key]
      }
    }
    fs.writeFileSync(STORAGE_FILE, JSON.stringify(plain, null, 2), 'utf8')
  } catch (error) {
    console.error('Failed to save local post likes file:', error)
  }
}

export async function getPostLikesMapStore(
  slugs: string[],
  voterId?: string
): Promise<{ counts: Record<string, number>; likedSlugs: string[] }> {
  const validSlugs = Array.from(new Set(slugs.filter(isValidPostSlug))).slice(
    0,
    100
  )
  const validVoter = voterId && isValidVoterId(voterId) ? voterId : undefined

  const counts: Record<string, number> = {}
  const likedSet = new Set<string>()

  const localData = loadLocalLikes()
  for (const slug of validSlugs) {
    const voters = localData[slug] || []
    counts[slug] = voters.length
    if (validVoter && voters.includes(validVoter)) {
      likedSet.add(slug)
    }
  }

  if (
    validSlugs.length === 0 ||
    !isSupabaseAdminConfigured() ||
    supabaseLikesTableMissing
  ) {
    return { counts, likedSlugs: Array.from(likedSet) }
  }

  try {
    const { data, error } = await supabaseAdmin
      .from('post_likes')
      .select('slug, voter_id')
      .in('slug', validSlugs)

    if (error) {
      if (isMissingTableError(error)) {
        supabaseLikesTableMissing = true
        return { counts, likedSlugs: Array.from(likedSet) }
      }
      throw error
    }

    const remoteCounts: Record<string, number> = {}
    const remoteLiked = new Set<string>()
    for (const slug of validSlugs) {
      remoteCounts[slug] = 0
    }

    for (const row of data || []) {
      const s = row.slug as string
      if (s in remoteCounts) {
        remoteCounts[s] += 1
      }
      if (validVoter && row.voter_id === validVoter) {
        remoteLiked.add(s)
      }
    }

    return {
      counts: remoteCounts,
      likedSlugs: Array.from(remoteLiked)
    }
  } catch (error) {
    console.error('Error fetching post likes map from Supabase:', error)
    return { counts, likedSlugs: Array.from(likedSet) }
  }
}

export async function getPostLikeCountStore(
  slug: string,
  voterId?: string
): Promise<{ likes: number; liked: boolean }> {
  if (!isValidPostSlug(slug)) {
    return { likes: 0, liked: false }
  }
  const { counts, likedSlugs } = await getPostLikesMapStore([slug], voterId)
  return {
    likes: counts[slug] ?? 0,
    liked: likedSlugs.includes(slug)
  }
}

export async function togglePostLikeStore(
  slug: string,
  voterId: string,
  action: 'toggle' | 'like' | 'unlike' = 'toggle'
): Promise<{ slug: string; likes: number; liked: boolean }> {
  if (!isValidPostSlug(slug) || !isValidVoterId(voterId)) {
    throw new Error('Invalid like parameters')
  }

  // Try Supabase first if configured and table is not known missing
  if (isSupabaseAdminConfigured() && !supabaseLikesTableMissing) {
    try {
      const { data: existing, error: selectError } = await supabaseAdmin
        .from('post_likes')
        .select('voter_id')
        .eq('slug', slug)
        .eq('voter_id', voterId)
        .maybeSingle()

      if (selectError) {
        if (isMissingTableError(selectError)) {
          supabaseLikesTableMissing = true
        } else {
          throw selectError
        }
      } else {
        const alreadyLiked = Boolean(existing)
        const shouldLike =
          action === 'like' ? true : action === 'unlike' ? false : !alreadyLiked

        if (shouldLike && !alreadyLiked) {
          const { error: upsertError } = await supabaseAdmin
            .from('post_likes')
            .upsert(
              { slug, voter_id: voterId },
              { onConflict: 'slug,voter_id', ignoreDuplicates: true }
            )
          if (upsertError) throw upsertError
        } else if (!shouldLike && alreadyLiked) {
          const { error: deleteError } = await supabaseAdmin
            .from('post_likes')
            .delete()
            .eq('slug', slug)
            .eq('voter_id', voterId)
          if (deleteError) throw deleteError
        }

        const { count, error: countError } = await supabaseAdmin
          .from('post_likes')
          .select('*', { count: 'exact', head: true })
          .eq('slug', slug)

        if (countError) throw countError

        return {
          slug,
          likes: count || 0,
          liked: shouldLike
        }
      }
    } catch (error) {
      if (isMissingTableError(error)) {
        supabaseLikesTableMissing = true
      } else {
        console.error('Supabase post_likes error, falling back to local store:', error)
      }
    }
  }

  // Persistent local fallback when Supabase post_likes table is not yet created
  const localData = loadLocalLikes()
  const currentVoters = new Set(localData[slug] || [])
  const alreadyLiked = currentVoters.has(voterId)
  const shouldLike =
    action === 'like' ? true : action === 'unlike' ? false : !alreadyLiked

  if (shouldLike) {
    currentVoters.add(voterId)
  } else {
    currentVoters.delete(voterId)
  }

  const nextList = Array.from(currentVoters)
  if (nextList.length > 0) {
    localData[slug] = nextList
  } else {
    delete localData[slug]
  }
  saveLocalLikes(localData)

  return {
    slug,
    likes: nextList.length,
    liked: shouldLike
  }
}
