import { NextRequest, NextResponse } from 'next/server'
import { syncOpenSourcePosts } from '@/lib/opensourceBlogSync'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    let limit = 1

    const contentType = req.headers.get('content-type') || ''
    if (contentType.includes('application/json')) {
      try {
        const body = await req.json()
        if (body && typeof body === 'object') {
          if (typeof body.limit === 'number' && Number.isFinite(body.limit)) {
            limit = Math.max(1, Math.min(2, Math.floor(body.limit)))
          }
        }
      } catch {
        // Ignore malformed optional body and use defaults
      }
    }

    const result = await syncOpenSourcePosts({ limit })
    return NextResponse.json(result, { status: 200 })
  } catch (error) {
    console.error('Open-source blog sync failed:', error)
    return NextResponse.json(
      {
        synced: false,
        addedCount: 0,
        addedPosts: [],
        error: 'Gagal menyinkronkan artikel open-source saat ini.'
      },
      { status: 500 }
    )
  }
}
