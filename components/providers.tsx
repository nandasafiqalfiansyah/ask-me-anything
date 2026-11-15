'use client'

import { Suspense, useState, useEffect } from 'react'
import { ThemeProvider, useTheme } from 'next-themes'
import { Toaster } from '@/components/ui/sonner'
import { LanguageProvider } from '@/lib/language-context'
import RouteProgress from '@/components/route-progress'
import LanguageSwitchEffect from '@/components/language-switch-effect'
import WaveDotsBackground from '@/components/wave-dots-background'

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      enableSystem
      attribute='class'
      defaultTheme='system'
      disableTransitionOnChange={false}
    >
      <LanguageProvider>
        <WaveDotsBackground />
        <Suspense fallback={null}>
          <RouteProgress />
        </Suspense>
        <LanguageSwitchEffect />
        {children}
        <ToasterProvider />
      </LanguageProvider>
    </ThemeProvider>
  )
}

function ToasterProvider() {
  const { resolvedTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) return null

  return (
    <Toaster
      position='top-right'
      theme={resolvedTheme === 'dark' ? 'dark' : 'light'}
    />
  )
}
