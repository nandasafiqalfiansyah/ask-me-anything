import { NextResponse } from 'next/server'
import { supabaseAdmin, isSupabaseAdminConfigured } from '@/lib/supabaseAdmin'

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const VOTER_REGEX = /^[0-9a-f-]{36}$/i

async function countLikes(slug: string) {
  const { count, error } = await supabaseAdmin
    .from('post_likes')
    .select('*', { count: 'exact', head: true })
    .eq('slug', slug)
  if (error) throw error
  return count || 0
}

export async function GET(request: Request) {
  const slug = new URL(request.url).searchParams.get('slug') || ''
  if (!SLUG_REGEX.test(slug)) return NextResponse.json({ error: 'Invalid slug' }, { status: 400 })
  if (!isSupabaseAdminConfigured()) return NextResponse.json({ likes: 0 })
  try { return NextResponse.json({ likes: await countLikes(slug) }, { headers: { 'Cache-Control': 'no-store' } }) }
  catch { return NextResponse.json({ error: 'Could not load likes' }, { status: 503 }) }
}

export async function POST(request: Request) {
  if (!isSupabaseAdminConfigured()) return NextResponse.json({ error: 'Likes storage is not configured' }, { status: 503 })
  try {
    const { slug = '', voterId = '' } = await request.json()
    if (typeof slug !== 'string' || !SLUG_REGEX.test(slug) || typeof voterId !== 'string' || !VOTER_REGEX.test(voterId)) {
      return NextResponse.json({ error: 'Invalid like data' }, { status: 400 })
    }
    const { error } = await supabaseAdmin.from('post_likes').upsert(
      { slug, voter_id: voterId },
      { onConflict: 'slug,voter_id', ignoreDuplicates: true }
    )
    if (error) throw error
    return NextResponse.json({ slug, likes: await countLikes(slug) }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return NextResponse.json({ error: 'Could not save like' }, { status: 503 })
  }
}
