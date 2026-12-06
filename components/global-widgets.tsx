'use client'

import dynamic from 'next/dynamic'
import PageViewTracker from '@/components/page-view-tracker'

// The chat includes Markdown rendering and animation libraries.  It is useful
// only after a visitor chooses to open it, so keep it out of the initial route
// bundle and render it on the client after the page becomes interactive.
const AIChatAssistant = dynamic(
  () => import('@/components/ai-chat-assistant'),
  {
    ssr: false,
    loading: () => null
  }
)

export default function GlobalWidgets() {
  return (
    <>
      <AIChatAssistant />
      <PageViewTracker />
    </>
  )
}
