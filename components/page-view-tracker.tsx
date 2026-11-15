'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'

export default function PageViewTracker() {
  const pathname = usePathname()
  const trackedPath = useRef('')

  useEffect(() => {
    if (!pathname || pathname.startsWith('/dashboard') || pathname.startsWith('/login') || /^\/projects\/[^/]+/.test(pathname)) return
    if (trackedPath.current === pathname) return
    trackedPath.current = pathname
    const key = pathname === '/' ? 'home' : pathname.slice(1).replaceAll('/', '-')
    const visitorKey = 'portfolio_analytics_visitor'
    let visitorId = localStorage.getItem(visitorKey)
    if (!visitorId) {
      visitorId = crypto.randomUUID()
      localStorage.setItem(visitorKey, visitorId)
    }
    void fetch('/api/v1/views', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key, visitorId }),
      cache: 'no-store'
    }).catch(() => {})
  }, [pathname])

  return null
}
