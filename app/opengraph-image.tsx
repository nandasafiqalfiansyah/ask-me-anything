import { ImageResponse } from 'next/og'

export const runtime = 'edge'

export const alt = 'Nanda Safiq Alfiansyah – Software Engineer & Portfolio'
export const size = {
  width: 1200,
  height: 630
}
export const contentType = 'image/png'

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '72px 80px',
          background:
            'radial-gradient(circle at 85% 20%, #1e293b 0%, #09090b 65%)',
          color: '#fafafa',
          fontFamily: 'system-ui, -apple-system, sans-serif'
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '18px'
          }}
        >
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 14,
              background: 'linear-gradient(135deg, #27272a 0%, #09090b 100%)',
              border: '1px solid rgba(255,255,255,0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 30,
              fontWeight: 900,
              color: '#ffffff'
            }}
          >
            N
          </div>
          <span
            style={{
              fontSize: 24,
              color: '#a1a1aa',
              fontWeight: 600,
              letterSpacing: '0.04em'
            }}
          >
            SOFTWARE ENGINEER PORTFOLIO &amp; TECH BLOG
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div
            style={{
              fontSize: 68,
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: '-0.03em',
              color: '#ffffff'
            }}
          >
            Nanda Safiq Alfiansyah
          </div>
          <div
            style={{
              fontSize: 28,
              lineHeight: 1.4,
              color: '#d4d4d8',
              maxWidth: '940px'
            }}
          >
            Aplikasi Web Modern, Arsitektur Backend Skalabel, Sertifikasi Profesional &amp; Artikel Engineering.
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid rgba(255,255,255,0.14)',
            paddingTop: '28px',
            fontSize: 22,
            color: '#a1a1aa'
          }}
        >
          <span>Next.js • TypeScript • Distributed Backend • Cloud &amp; AI</span>
          <span style={{ color: '#e4e4e7', fontWeight: 600 }}>Portfolio</span>
        </div>
      </div>
    ),
    {
      ...size
    }
  )
}
