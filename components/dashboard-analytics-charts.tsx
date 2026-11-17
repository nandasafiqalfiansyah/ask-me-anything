'use client'

import { useEffect, useMemo, useState } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Eye, RefreshCw, Users } from 'lucide-react'
import { supabase } from '@/lib/supabaseClient'

type Day = { date: string; pageviews: number; uniqueVisitors: number }
type Analytics = { days: Day[]; pages: { path: string; views: number }[]; totalViews: number; uniqueVisitors: number }

export function VisitorAnalyticsChart() {
  const [range, setRange] = useState<7 | 14 | 30>(14)
  const [analytics, setAnalytics] = useState<Analytics>({ days: [], pages: [], totalViews: 0, uniqueVisitors: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    const loadAnalytics = async () => {
      setLoading(true)
      setError(null)

      try {
        const { data, error: sessionError } = await supabase.auth.getSession()
        if (sessionError) throw sessionError
        if (!data.session) {
          throw new Error('Sesi admin tidak ditemukan. Silakan login ulang.')
        }

        const response = await fetch('/api/v1/analytics', {
          headers: { Authorization: `Bearer ${data.session.access_token}` },
          cache: 'no-store'
        })
        if (!response.ok) {
          if (response.status === 503) {
            throw new Error('Analitik belum siap. Pastikan migrasi Supabase sudah diterapkan.')
          }
          if (response.status === 401) {
            throw new Error('Sesi admin berakhir. Silakan login ulang.')
          }
          throw new Error('Tidak dapat memuat analitik kunjungan.')
        }

        const result = (await response.json()) as Analytics
        if (!cancelled) setAnalytics(result)
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : 'Tidak dapat memuat analitik kunjungan.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void loadAnalytics()
    return () => { cancelled = true }
  }, [reloadKey])

  const chartData = useMemo(() => analytics.days.slice(-range), [analytics.days, range])

  return (
    <section className='rounded-3xl border border-border/80 bg-card/70 p-5 shadow-xs sm:p-7'>
      <div className='flex flex-col gap-4 border-b border-border/60 pb-5 sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <p className='mb-2 text-xs font-medium text-blue-600 dark:text-blue-400'>Trafik Pengunjung</p>
          <h3 className='text-lg font-bold sm:text-xl'>Analitik Kunjungan Website</h3>
          <p className='mt-1 text-xs text-muted-foreground'>Berdasarkan kunjungan yang tercatat sejak analytics diaktifkan.</p>
        </div>
        <div className='flex items-center gap-2'>
          <div className='flex gap-1 rounded-xl border border-border bg-muted/40 p-1'>
            {([7, 14, 30] as const).map(value => (
              <button key={value} onClick={() => setRange(value)} className={`rounded-lg px-3 py-1 text-xs ${range === value ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}>
                {value} hari
              </button>
            ))}
          </div>
          <button
            type='button'
            onClick={() => setReloadKey(key => key + 1)}
            disabled={loading}
            className='inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50'
            aria-label='Muat ulang analitik'
            title='Muat ulang analitik'
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <div className='grid grid-cols-2 gap-3 py-5'>
        <div className='rounded-2xl border border-border/60 p-4'>
          <div className='flex items-center gap-2 text-xs text-muted-foreground'><Eye className='h-4 w-4 text-blue-500' />Pageviews (30 hari)</div>
          <p className='mt-2 font-mono text-2xl font-bold'>{loading ? '…' : error ? '—' : analytics.totalViews.toLocaleString('id-ID')}</p>
        </div>
        <div className='rounded-2xl border border-border/60 p-4'>
          <div className='flex items-center gap-2 text-xs text-muted-foreground'><Users className='h-4 w-4 text-indigo-500' />Pengunjung unik (30 hari)</div>
          <p className='mt-2 font-mono text-2xl font-bold'>{loading ? '…' : error ? '—' : analytics.uniqueVisitors.toLocaleString('id-ID')}</p>
        </div>
      </div>

      <div className='h-[260px] w-full'>
        {error ? (
          <div role='alert' className='flex h-full flex-col items-center justify-center gap-3 text-center'>
            <p className='text-sm text-destructive'>{error}</p>
            <button
              type='button'
              onClick={() => setReloadKey(key => key + 1)}
              className='text-xs font-medium text-foreground underline underline-offset-4'
            >
              Coba lagi
            </button>
          </div>
        ) : (
          <ResponsiveContainer width='100%' height='100%'>
            <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <defs><linearGradient id='realPageViews' x1='0' y1='0' x2='0' y2='1'><stop offset='5%' stopColor='#3b82f6' stopOpacity={0.35} /><stop offset='95%' stopColor='#3b82f6' stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid strokeDasharray='3 3' stroke='currentColor' className='text-border/40' />
              <XAxis dataKey='date' tickLine={false} tick={{ fontSize: 10 }} />
              <YAxis allowDecimals={false} tickLine={false} tick={{ fontSize: 10 }} />
              <Tooltip />
              <Area type='monotone' dataKey='pageviews' name='Pageviews' stroke='#3b82f6' fill='url(#realPageViews)' />
              <Area type='monotone' dataKey='uniqueVisitors' name='Pengunjung unik' stroke='#6366f1' fillOpacity={0} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className='mt-5 border-t border-border/60 pt-4'>
        <h4 className='mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground'>Halaman teratas (30 hari)</h4>
        {analytics.pages.length ? <div className='space-y-2'>{analytics.pages.map(page => <div key={page.path} className='flex justify-between text-xs'><span className='font-mono'>{page.path}</span><span className='text-muted-foreground'>{page.views.toLocaleString('id-ID')} views</span></div>)}</div> : <p className='text-xs text-muted-foreground'>{loading ? 'Memuat data…' : error ? 'Data tidak tersedia.' : 'Belum ada kunjungan yang tercatat.'}</p>}
      </div>
    </section>
  )
}
