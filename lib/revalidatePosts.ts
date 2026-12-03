import { revalidatePath } from 'next/cache'

export function revalidatePostPaths(slug?: string) {
  try {
    revalidatePath('/posts')
    revalidatePath('/')
    revalidatePath('/sitemap.xml')
    revalidatePath('/api/sitemap')
    revalidatePath('/api/blog-sitemap')
    revalidatePath('/api/rss')
    revalidatePath('/api/feed')
    if (slug) {
      revalidatePath(`/posts/${slug}`)
    }
  } catch (error) {
    console.error('revalidatePath failed:', error)
  }
}
