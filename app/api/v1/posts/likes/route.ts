import { NextResponse } from 'next/server'
import {
  getPostLikeCountStore,
  getPostLikesMapStore,
  isValidPostSlug,
  isValidVoterId,
  togglePostLikeStore
} from '@/lib/postLikesStore'

const ALLOWED_ACTIONS = new Set(['toggle', 'like', 'unlike'])

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const slugsParam = searchParams.get('slugs')
  const slugParam = searchParams.get('slug') || ''
  const voterId = searchParams.get('voterId') || undefined

  if (voterId && !isValidVoterId(voterId)) {
    return NextResponse.json({ error: 'Invalid voterId' }, { status: 400 })
  }

  // Batched lookup: /api/v1/posts/likes?slugs=a,b,c&voterId=...
  if (slugsParam !== null) {
    const rawSlugs = slugsParam
      .split(',')
      .map(s => s.trim())
      .filter(Boolean)

    if (rawSlugs.length > 100) {
      return NextResponse.json({ error: 'Too many slugs' }, { status: 400 })
    }

    const validSlugs = rawSlugs.filter(isValidPostSlug)
    try {
      const { counts, likedSlugs } = await getPostLikesMapStore(
        validSlugs,
        voterId
      )
      return NextResponse.json(
        { likes: counts, likedSlugs },
        { headers: { 'Cache-Control': 'no-store' } }
      )
    } catch {
      return NextResponse.json(
        { error: 'Could not load likes' },
        { status: 500 }
      )
    }
  }

  // Single-slug lookup: /api/v1/posts/likes?slug=...&voterId=...
  if (!isValidPostSlug(slugParam)) {
    return NextResponse.json({ error: 'Invalid slug' }, { status: 400 })
  }

  try {
    const { likes, liked } = await getPostLikeCountStore(slugParam, voterId)
    return NextResponse.json(
      { likes, liked },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch {
    return NextResponse.json(
      { error: 'Could not load likes' },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      slug?: unknown
      voterId?: unknown
      action?: unknown
    }

    const slug = typeof body.slug === 'string' ? body.slug.trim() : ''
    const voterId = typeof body.voterId === 'string' ? body.voterId.trim() : ''
    const rawAction =
      typeof body.action === 'string' ? body.action.trim() : 'toggle'

    if (
      !isValidPostSlug(slug) ||
      !isValidVoterId(voterId) ||
      !ALLOWED_ACTIONS.has(rawAction)
    ) {
      return NextResponse.json(
        { error: 'Invalid like data' },
        { status: 400 }
      )
    }

    const result = await togglePostLikeStore(
      slug,
      voterId,
      rawAction as 'toggle' | 'like' | 'unlike'
    )

    return NextResponse.json(result, {
      headers: { 'Cache-Control': 'no-store' }
    })
  } catch {
    return NextResponse.json(
      { error: 'Could not save like' },
      { status: 500 }
    )
  }
}
