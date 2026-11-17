import { NextResponse } from 'next/server'
import { getAuthUserFromRequest } from '@/lib/authApi'
import { isSupabaseAdminConfigured, supabaseAdmin } from '@/lib/supabaseAdmin'

export async function GET(request: Request) {
  const user = await getAuthUserFromRequest(request)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json(
      { error: 'Visitor analytics are not configured.' },
      { status: 503 }
    )
  }

  const since = new Date()
  since.setDate(since.getDate() - 29)
  since.setHours(0, 0, 0, 0)

  const data: { page_key: string; visitor_id: string; created_at: string }[] = []
  for (let offset = 0; ; offset += 1000) {
    const { data: batch, error } = await supabaseAdmin
      .from('page_view_events')
      .select('page_key, visitor_id, created_at')
      .gte('created_at', since.toISOString())
      .order('created_at', { ascending: true })
      .range(offset, offset + 999)
    if (error) {
      console.error('Error fetching visitor analytics:', error)
      return NextResponse.json(
        { error: 'Visitor analytics are unavailable. Check the Supabase analytics migration.' },
        { status: 503 }
      )
    }
    data.push(...(batch || []))
    if (!batch || batch.length < 1000) break
  }

  const days = Array.from({ length: 30 }, (_, index) => {
    const date = new Date(since)
    date.setDate(date.getDate() + index)
    const key = date.toISOString().slice(0, 10)
    const rows = data.filter(row => row.created_at.slice(0, 10) === key)
    return {
      date: date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }),
      pageviews: rows.length,
      uniqueVisitors: new Set(rows.map(row => row.visitor_id)).size
    }
  })
  const pageCounts = new Map<string, number>()
  for (const row of data) pageCounts.set(row.page_key, (pageCounts.get(row.page_key) || 0) + 1)
  const totalViews = data.length
  const uniqueVisitors = new Set(data.map(row => row.visitor_id)).size
  const pages = Array.from(pageCounts, ([key, views]) => {
    let path = `/${key}`
    if (key === 'home') path = '/'
    else if (key.startsWith('posts-')) path = `/posts/${key.slice('posts-'.length)}`
    else if (key.startsWith('projects-')) path = `/projects/${key.slice('projects-'.length)}`
    return { path, views }
  })
    .sort((a, b) => b.views - a.views)
    .slice(0, 5)

  return NextResponse.json({ days, pages, totalViews, uniqueVisitors }, { headers: { 'Cache-Control': 'no-store' } })
}
