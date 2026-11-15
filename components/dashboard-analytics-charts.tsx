'use client'

import { useEffect, useMemo, useState } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Eye, Users } from 'lucide-react'

type Day = { date: string; pageviews: number; uniqueVisitors: number }
type Analytics = { days: Day[]; pages: { path: string; views: number }[]; totalViews: number; uniqueVisitors: number }

export function VisitorAnalyticsChart() {
  const [range, setRange] = useState<7 | 14 | 30>(14)
  const [analytics, setAnalytics] = useState<Analytics>({ days: [], pages: [], totalViews: 0, uniqueVisitors: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    fetch('/api/v1/analytics', { cache: 'no-store' })
      .then(response => response.ok ? response.json() : Promise.reject())
      .then(data => { if (!cancelled) setAnalytics(data) })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  const chartData = useMemo(() => analytics.days.slice(-range), [analytics.days, range])

  return (
    <section className='rounded-3xl border border-border/80 bg-card/70 p-5 shadow-xs sm:p-7'>
      <div className='flex flex-col gap-4 border-b border-border/60 pb-5 sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <p className='mb-2 text-xs font-medium text-blue-600 dark:text-blue-400'>Trafik Pengunjung</p>
          <h3 className='text-lg font-bold sm:text-xl'>Analitik Kunjungan Website</h3>
          <p className='mt-1 text-xs text-muted-foreground'>Berdasarkan kunjungan yang tercatat sejak analytics diaktifkan.</p>
        </div>
        <div className='flex gap-1 rounded-xl border border-border bg-muted/40 p-1'>
          {([7, 14, 30] as const).map(value => (
            <button key={value} onClick={() => setRange(value)} className={`rounded-lg px-3 py-1 text-xs ${range === value ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}>
              {value} hari
            </button>
          ))}
        </div>
      </div>

      <div className='grid grid-cols-2 gap-3 py-5'>
        <div className='rounded-2xl border border-border/60 p-4'>
          <div className='flex items-center gap-2 text-xs text-muted-foreground'><Eye className='h-4 w-4 text-blue-500' />Pageviews (30 hari)</div>
          <p className='mt-2 font-mono text-2xl font-bold'>{loading ? '…' : analytics.totalViews.toLocaleString('id-ID')}</p>
        </div>
        <div className='rounded-2xl border border-border/60 p-4'>
          <div className='flex items-center gap-2 text-xs text-muted-foreground'><Users className='h-4 w-4 text-indigo-500' />Pengunjung unik (30 hari)</div>
          <p className='mt-2 font-mono text-2xl font-bold'>{loading ? '…' : analytics.uniqueVisitors.toLocaleString('id-ID')}</p>
        </div>
      </div>

      <div className='h-[260px] w-full'>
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
      </div>

      <div className='mt-5 border-t border-border/60 pt-4'>
        <h4 className='mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground'>Halaman teratas (30 hari)</h4>
        {analytics.pages.length ? <div className='space-y-2'>{analytics.pages.map(page => <div key={page.path} className='flex justify-between text-xs'><span className='font-mono'>{page.path}</span><span className='text-muted-foreground'>{page.views.toLocaleString('id-ID')} views</span></div>)}</div> : <p className='text-xs text-muted-foreground'>{loading ? 'Memuat data…' : 'Belum ada kunjungan yang tercatat.'}</p>}
      </div>
    </section>
  )
}
