import { NextResponse } from 'next/server'
import { getAuthUserFromRequest } from '@/lib/authApi'
import { isSupabaseAdminConfigured, supabaseAdmin } from '@/lib/supabaseAdmin'

function formatPagePath(key: string): string {
  if (key === 'home') return '/'
  if (key.startsWith('posts-')) return `/posts/${key.slice('posts-'.length)}`
  if (key.startsWith('projects-')) return `/projects/${key.slice('projects-'.length)}`
  return `/${key}`
}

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
  let missingEventsTable = false

  for (let offset = 0; ; offset += 1000) {
    const { data: batch, error } = await supabaseAdmin
      .from('page_view_events')
      .select('page_key, visitor_id, created_at')
      .gte('created_at', since.toISOString())
      .order('created_at', { ascending: true })
      .range(offset, offset + 999)

    if (error) {
      if (error.code === 'PGRST205' || error.code === '42P01') {
        missingEventsTable = true
        break
      }
      console.error('Error fetching visitor analytics:', error)
      return NextResponse.json(
        { error: 'Visitor analytics are unavailable. Check the Supabase analytics migration.' },
        { status: 503 }
      )
    }

    data.push(...(batch || []))
    if (!batch || batch.length < 1000) break
  }

  // Fallback to aggregate page_views table when granular page_view_events table has not been migrated yet
  if (missingEventsTable) {
    const { data: aggregateRows } = await supabaseAdmin
      .from('page_views')
      .select('page_key, views, updated_at')
      .order('views', { ascending: false })

    const rows = aggregateRows || []
    const totalViews = rows.reduce((sum, r) => sum + Number(r.views ?? 0), 0)
    const pages = rows.slice(0, 5).map(r => ({
      path: formatPagePath(r.page_key),
      views: Number(r.views ?? 0)
    }))

    const days = Array.from({ length: 30 }, (_, index) => {
      const date = new Date(since)
      date.setDate(date.getDate() + index)
      const key = date.toISOString().slice(0, 10)
      const dayViews = rows
        .filter(r => typeof r.updated_at === 'string' && r.updated_at.slice(0, 10) === key)
        .reduce((sum, r) => sum + Number(r.views ?? 0), 0)
      return {
        date: date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }),
        pageviews: dayViews,
        uniqueVisitors: dayViews
      }
    })

    return NextResponse.json(
      { days, pages, totalViews, uniqueVisitors: totalViews },
      { headers: { 'Cache-Control': 'no-store' } }
    )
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
  for (const row of data) {
    pageCounts.set(row.page_key, (pageCounts.get(row.page_key) || 0) + 1)
  }
  const totalViews = data.length
  const uniqueVisitors = new Set(data.map(row => row.visitor_id)).size
  const pages = Array.from(pageCounts, ([key, views]) => ({
    path: formatPagePath(key),
    views
  }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 5)

  return NextResponse.json(
    { days, pages, totalViews, uniqueVisitors },
    { headers: { 'Cache-Control': 'no-store' } }
  )
}
