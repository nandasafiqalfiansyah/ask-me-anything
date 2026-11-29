import { supabaseAdmin } from './supabaseAdmin'

const KEY_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

function hasSupabaseServerConfig(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  return Boolean(
    url &&
      key &&
      url.startsWith('https://') &&
      !url.includes('placeholder') &&
      key !== 'placeholder'
  )
}

function isValidKey(key: string): boolean {
  return KEY_REGEX.test(key)
}

export async function getPageViewCount(key: string): Promise<number> {
  if (!isValidKey(key) || !hasSupabaseServerConfig()) {
    return 0
  }

  try {
    const { data, error } = await supabaseAdmin
      .from('page_views')
      .select('views')
      .eq('page_key', key)
      .maybeSingle()

    if (error) {
      if (error.code === 'PGRST205' || error.code === '42P01') {
        return 0
      }
      console.error('Error fetching page view count:', error)
      return 0
    }

    return Number(data?.views ?? 0)
  } catch (error) {
    console.error('Error fetching page view count:', error)
    return 0
  }
}

export async function incrementPageViewCount(key: string): Promise<number> {
  if (!isValidKey(key) || !hasSupabaseServerConfig()) {
    return 0
  }

  try {
    const { data: existing, error: selectError } = await supabaseAdmin
      .from('page_views')
      .select('views')
      .eq('page_key', key)
      .maybeSingle()

    if (selectError) {
      if (selectError.code === 'PGRST205' || selectError.code === '42P01') {
        return 0
      }
      console.error('Error reading page views before increment:', selectError)
      return 0
    }

    const nextViews = Number(existing?.views ?? 0) + 1
    const { data: upserted, error: upsertError } = await supabaseAdmin
      .from('page_views')
      .upsert(
        {
          page_key: key,
          views: nextViews,
          updated_at: new Date().toISOString()
        },
        { onConflict: 'page_key' }
      )
      .select('views')
      .single()

    if (upsertError) {
      console.error('Error incrementing page views:', upsertError)
      return Number(existing?.views ?? 0)
    }

    return Number(upserted?.views ?? nextViews)
  } catch (error) {
    console.error('Error incrementing page views:', error)
    return getPageViewCount(key)
  }
}
