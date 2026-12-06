export type FastworkService = {
  title: string
  url: string
  image: string
  sold: number
  rating?: string
}

const PROFILE_URL = 'https://fastwork.id/user/nandasafiq'

const fallbackServices: FastworkService[] = [
  {
    title: 'Jasa Pembuatan Toko Online Shopify & Kustomisasi Ahli',
    url: `${PROFILE_URL}/web-development-87669524?source=user`,
    image:
      'https://fw-fileupload-id.s3.ap-southeast-1.amazonaws.com/products/02d33f9f-59d0-4e2d-83bc-1552a383afdf/images/1823b7b4-9528-44ff-8cb4-de19a5626aa5.jpg',
    sold: 6,
    rating: '5,0'
  },
  {
    title:
      'Jasa Maintenance Website WordPress dan Shopefy : Fix Bug, Input Produk Produk durasi 30 hari kerja',
    url: `${PROFILE_URL}/bugs-fixing-37180757?source=user`,
    image:
      'https://fw-fileupload-id.s3.ap-southeast-1.amazonaws.com/products/ca1cad6a-c5a1-4669-a35e-86c758a45c6e/images/a9d12ae5-fafa-41ab-aa45-c25a0d36a56f.jpg',
    sold: 2
  },
  {
    title: 'Jasa Pembuatan Website & E-commerce WordPress & Kustomisasi Ahli',
    url: `${PROFILE_URL}/web-development-21976022?source=user`,
    image:
      'https://fw-fileupload-id.s3.ap-southeast-1.amazonaws.com/products/a18da64c-50d9-4572-8a92-48781b6ccfb4/images/28fbac7b-275d-4522-8170-12e3a6d8e53a.jpg',
    sold: 2
  },
  {
    title:
      'Jasa Pembuatan Website & Aplikasi Custom Profesional Modern (React JS, Next JS, AI)',
    url: `${PROFILE_URL}/web-development-43163541?source=user`,
    image:
      'https://fw-fileupload-id.s3.ap-southeast-1.amazonaws.com/products/0bfb221f-4cfd-4586-8f40-01398720a6bd/images/b88ebdff-136c-4bcb-8a20-dd2904e5e3e1.jpg',
    sold: 0
  },
  {
    title:
      'Expert Backend & API: Company Profile, E-Commerce, CRM/ERP, API Kustom (Golang/NestJS)',
    url: `${PROFILE_URL}/web-development-22907024?source=user`,
    image:
      'https://fw-fileupload-id.s3.ap-southeast-1.amazonaws.com/products/66cfa9fd-a0fe-489f-80fd-469e4ad47fee/images/0e35eb0e-8cb6-491e-a71d-5a12ebabcad7.jpg',
    sold: 0
  }
]

function decodeHtml(value: string): string {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
}

function parseProfileServices(html: string): FastworkService[] {
  const anchors = Array.from(
    html.matchAll(
      /ProductCard_primaryOverlay[^>]*aria-label="([^"]+)"[^>]*href="([^"]+)"/g
    )
  )

  return anchors.flatMap((match, index) => {
    const start = match.index ?? 0
    const end = anchors[index + 1]?.index ?? html.length
    const card = html.slice(start, end)
    const imageMatch = card.match(/(?:srcSet|src)="[^"\n]*?url=([^&"]+)/i)
    if (!imageMatch) return []

    const image = decodeURIComponent(decodeHtml(imageMatch[1]))
    if (!image.startsWith('https://')) return []

    const sold = Number(card.match(/Terjual\s*(\d+)/i)?.[1] ?? 0)
    const rating = card.match(
      /fa-star[^>]*><\/i>\s*([0-9]+(?:[,.][0-9]+)?)/i
    )?.[1]
    const href = decodeHtml(match[2])

    return [
      {
        title: decodeHtml(match[1]).trim(),
        url: href.startsWith('http') ? href : `https://fastwork.id${href}`,
        image,
        sold: Number.isFinite(sold) ? sold : 0,
        ...(rating ? { rating } : {})
      }
    ]
  })
}

export async function getFastworkServices(): Promise<FastworkService[]> {
  try {
    const response = await fetch(PROFILE_URL, {
      headers: {
        Accept: 'text/html',
        'User-Agent': 'NDAV-Service-Catalog/1.0'
      },
      next: { revalidate: 3600 }
    })
    if (!response.ok) throw new Error(`Fastwork returned ${response.status}`)
    const services = parseProfileServices(await response.text())
    return services.length > 0 ? services : fallbackServices
  } catch (error) {
    console.error('Unable to fetch Fastwork services:', error)
    return fallbackServices
  }
}
