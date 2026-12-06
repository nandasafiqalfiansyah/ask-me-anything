'use client'

import { useEffect, useRef } from 'react'
import { useTheme } from 'next-themes'

export default function WaveDotsBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { resolvedTheme } = useTheme()

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches
    const pointer = { x: -1000, y: -1000 }
    let spacing = window.innerWidth < 640 ? 23 : 30
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5)
    let width = 0
    let height = 0
    let frame = 0
    let elapsed = 0
    let lastFrame = 0
    let pageVisible = !document.hidden

    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      spacing = width < 640 ? 23 : 30
      canvas.width = Math.round(width * pixelRatio)
      canvas.height = Math.round(height * pixelRatio)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
      draw(performance.now(), false)
    }

    const draw = (timestamp: number, animate: boolean) => {
      if (!pageVisible) return
      // 20 FPS is visually smooth for this subtle ambient effect while keeping
      // canvas work low on laptops and mobile devices.
      if (!reducedMotion && animate && timestamp - lastFrame < 50) {
        frame = window.requestAnimationFrame(nextTimestamp =>
          draw(nextTimestamp, true)
        )
        return
      }
      lastFrame = timestamp
      if (!reducedMotion) elapsed += 0.032

      context.clearRect(0, 0, width, height)
      const dark = resolvedTheme === 'dark'
      const base = dark ? [222, 226, 235] : [77, 86, 105]
      const columns = Math.ceil(width / spacing) + 1
      const rows = Math.ceil(height / spacing) + 1
      const influenceRadius = Math.min(width, height) * 0.34

      for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
          const x = column * spacing + spacing * 0.5
          const baseY = row * spacing + spacing * 0.5
          const phase = column * 0.24 + elapsed * 1.15 + Math.sin(row * 0.12)
          const wave =
            Math.sin(phase) * 4.2 + Math.sin(row * 0.2 - elapsed * 0.78) * 2.1
          const dx = x - pointer.x
          const dy = baseY - pointer.y
          const distance = Math.sqrt(dx * dx + dy * dy)
          const influence = Math.max(0, 1 - distance / influenceRadius)
          const y = baseY + wave - influence * 7
          const opacity =
            (dark ? 0.17 : 0.11) +
            Math.max(0, Math.sin(column * 0.26 - row * 0.19 + elapsed * 0.8)) *
              (dark ? 0.1 : 0.055) +
            influence * 0.16
          const radius = 1.25 + influence * 0.5
          context.beginPath()
          context.arc(x, y, radius, 0, Math.PI * 2)
          context.fillStyle = `rgba(${base[0]}, ${base[1]}, ${base[2]}, ${opacity})`
          context.fill()
        }
      }

      if (!reducedMotion && animate)
        frame = window.requestAnimationFrame(nextTimestamp =>
          draw(nextTimestamp, true)
        )
    }

    const onPointerMove = (event: PointerEvent) => {
      pointer.x = event.clientX
      pointer.y = event.clientY
      if (reducedMotion) draw(0, false)
    }
    const onPointerLeave = () => {
      pointer.x = -1000
      pointer.y = -1000
      if (reducedMotion) draw(0, false)
    }

    const startAnimation = () => {
      if (!reducedMotion && pageVisible) {
        window.cancelAnimationFrame(frame)
        frame = window.requestAnimationFrame(timestamp => draw(timestamp, true))
      }
    }
    const onVisibilityChange = () => {
      pageVisible = !document.hidden
      if (pageVisible) {
        draw(performance.now(), false)
        startAnimation()
      } else {
        window.cancelAnimationFrame(frame)
      }
    }

    resize()
    startAnimation()
    window.addEventListener('resize', resize, { passive: true })
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerleave', onPointerLeave)
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerleave', onPointerLeave)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [resolvedTheme])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden='true'
      className='pointer-events-none fixed inset-0 -z-10'
    />
  )
}
