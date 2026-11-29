export const SITE_NAME = 'Nanda Safiq Alfiansyah'
export const SITE_TITLE =
  'Nanda Safiq Alfiansyah – Software Engineer & Portfolio'
export const SITE_DESCRIPTION =
  'Jelajahi portofolio, studi kasus proyek web modern, sertifikasi profesional, dan artikel teknis Software Engineering oleh Nanda Safiq Alfiansyah.'

export const SITE_KEYWORDS = [
  'Nanda Safiq Alfiansyah',
  'Software Engineer Indonesia',
  'Full Stack Web Developer',
  'Next.js Developer',
  'TypeScript',
  'React',
  'Backend Engineer',
  'Portfolio Developer',
  'Tech Blog Indonesia'
]

export function getSiteUrl(): string {
  const url =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.APP_URL ||
    (process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : 'http://localhost:3000')

  return url.replace(/\/$/, '')
}

export function getGoogleSiteVerification(): string | undefined {
  const token = (
    process.env.GOOGLE_SITE_VERIFICATION ||
    process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ||
    ''
  ).trim()

  return token || undefined
}
