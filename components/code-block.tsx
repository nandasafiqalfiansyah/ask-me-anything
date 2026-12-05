'use client'

import { useEffect, useState } from 'react'
import { highlight } from 'sugar-high'

export default function CodeBlock({
  children,
  ...props
}: React.HTMLAttributes<HTMLElement>) {
  const raw = typeof children === 'string' ? children : String(children ?? '')
  const [highlighted, setHighlighted] = useState<string | null>(null)

  useEffect(() => {
    if (!raw || raw.length > 20000) return
    try {
      setHighlighted(highlight(raw))
    } catch {
      setHighlighted(null)
    }
  }, [raw])

  if (highlighted !== null) {
    return <code dangerouslySetInnerHTML={{ __html: highlighted }} {...props} />
  }

  return <code {...props}>{raw}</code>
}
