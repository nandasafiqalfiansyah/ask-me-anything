import { supabaseAdmin, isSupabaseAdminConfigured } from './supabaseAdmin'
import type { CertificateItem } from '@/components/certificate-card'
import { FALLBACK_EXPERIENCES, type Experience } from '@/components/recent-work'
import { DEFAULT_EDUCATION, type Education } from '@/components/recent-edu'

export type RawSkillRecord = {
  id?: number | string
  name: string
}

const QUERY_TIMEOUT_MS = 2500

async function withTimeout<T>(promise: PromiseLike<T>, label: string): Promise<T> {
  const timeoutPromise = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error(`${label} timed out`)), QUERY_TIMEOUT_MS)
  )
  return Promise.race([Promise.resolve(promise), timeoutPromise])
}

export async function getCertificatesServer(): Promise<CertificateItem[]> {
  if (!isSupabaseAdminConfigured()) return []

  try {
    const query = supabaseAdmin
      .from('certificates')
      .select('*')
      .order('sort_order', { ascending: true })

    const { data, error } = await withTimeout(query, 'Supabase certificates query')
    if (!error && Array.isArray(data)) {
      return data as CertificateItem[]
    }
  } catch (error) {
    console.error('Error fetching certificates server-side:', error)
  }

  return []
}

export async function getExperiencesServer(): Promise<Experience[]> {
  if (!isSupabaseAdminConfigured()) return FALLBACK_EXPERIENCES

  try {
    const query = supabaseAdmin
      .from('experiences')
      .select('id,title,summary,published_at,logo_url,link,description,sort_order')
      .order('sort_order', { ascending: true })

    const { data, error } = await withTimeout(query, 'Supabase experiences query')
    if (!error && Array.isArray(data) && data.length > 0) {
      return data as Experience[]
    }
  } catch (error) {
    console.error('Error fetching experiences server-side:', error)
  }

  return FALLBACK_EXPERIENCES
}

export async function getEducationServer(): Promise<Education[]> {
  if (!isSupabaseAdminConfigured()) return DEFAULT_EDUCATION

  try {
    const query = supabaseAdmin
      .from('education')
      .select('id,title,summary,published_at,logo_url,link,description,sort_order')
      .order('sort_order', { ascending: true })

    const { data, error } = await withTimeout(query, 'Supabase education query')
    if (!error && Array.isArray(data) && data.length > 0) {
      return data as Education[]
    }
  } catch (error) {
    console.error('Error fetching education server-side:', error)
  }

  return DEFAULT_EDUCATION
}

export async function getSkillsServer(): Promise<RawSkillRecord[]> {
  if (!isSupabaseAdminConfigured()) return []

  try {
    const query = supabaseAdmin
      .from('skills')
      .select('id,name')
      .order('id', { ascending: true })

    const { data, error } = await withTimeout(query, 'Supabase skills query')
    if (!error && Array.isArray(data) && data.length > 0) {
      return data as RawSkillRecord[]
    }
  } catch (error) {
    console.error('Error fetching skills server-side:', error)
  }

  return []
}
