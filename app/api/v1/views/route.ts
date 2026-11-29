import { NextResponse } from 'next/server'
import { getPageViewCount, incrementPageViewCount } from '@/lib/pageViews'

const KEY_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

let pageViewEventsUnavailable = false

function isValidKey(key: string): boolean {
  return KEY_REGEX.test(key)
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const key = searchParams.get('key')

  if (!key || !isValidKey(key)) {
    return NextResponse.json({ error: 'Invalid key' }, { status: 400 })
  }

  const views = await getPageViewCount(key)

  return NextResponse.json(
    { key, views },
    {
      headers: {
        'Cache-Control': 'no-store'
      }
    }
  )
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as { key?: string; visitorId?: string }
    const key = payload.key

    if (!key || !isValidKey(key)) {
      return NextResponse.json({ error: 'Invalid key' }, { status: 400 })
    }

    const views = await incrementPageViewCount(key)

    if (
      !pageViewEventsUnavailable &&
      payload.visitorId &&
      /^[0-9a-f-]{36}$/i.test(payload.visitorId)
    ) {
      const { supabaseAdmin, isSupabaseAdminConfigured } = await import('@/lib/supabaseAdmin')
      if (isSupabaseAdminConfigured()) {
        const { error } = await supabaseAdmin.from('page_view_events').insert({
          page_key: key,
          visitor_id: payload.visitorId
        })
        if (error) {
          if (error.code === 'PGRST205' || error.code === '42P01') {
            pageViewEventsUnavailable = true
          } else {
            console.error('Error recording page view event:', error)
          }
        }
      }
    }

    return NextResponse.json(
      { key, views },
      {
        headers: {
          'Cache-Control': 'no-store'
        }
      }
    )
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }
}
