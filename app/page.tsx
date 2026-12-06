import Intro from '@/components/intro'
import NewsletterForm from '@/components/newsletter-form'
import RecentPosts from '@/components/recent-posts'
import RecentProjects from '@/components/recent-projects'
import CareerTree from '@/components/career-tree'
import RecentSkill from '@/components/recent-skill'
import ExperienceLogos from '@/components/experience-logos'
import { getProjects } from '@/lib/projects'
import { getPosts } from '@/lib/posts'
import {
  getEducationServer,
  getExperiencesServer,
  getSkillsServer
} from '@/lib/portfolioServer'
import { getSiteUrl, SITE_DESCRIPTION, SITE_NAME } from '@/lib/site'

// Keep the recent-articles section fresh without caching old/sampled entries
// for the previous five-minute interval.
export const revalidate = 60

export default async function Home() {
  const [projects, posts, experiences, education, skills] = await Promise.all([
    getProjects(6),
    getPosts(3, { fallbackToFiles: false }),
    getExperiencesServer(),
    getEducationServer(),
    getSkillsServer()
  ])

  const siteUrl = getSiteUrl()
  const homeJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    '@id': `${siteUrl}/#profilepage`,
    url: siteUrl,
    name: `${SITE_NAME} – Software Engineer & Portfolio`,
    description: SITE_DESCRIPTION,
    inLanguage: 'id-ID',
    isPartOf: {
      '@id': `${siteUrl}/#website`
    },
    mainEntity: {
      '@id': `${siteUrl}/#person`
    },
    hasPart: [
      ...projects.slice(0, 6).map(project => ({
        '@type': 'CreativeWork',
        name: project.title || project.slug,
        url: `${siteUrl}/projects/${encodeURIComponent(project.slug)}`
      })),
      ...posts.slice(0, 3).map(post => ({
        '@type': 'BlogPosting',
        headline: post.title || post.slug,
        url: `${siteUrl}/posts/${encodeURIComponent(post.slug)}`
      }))
    ]
  }

  return (
    <section className='relative pb-24 pt-32 sm:pt-36'>
      <script
        type='application/ld+json'
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(homeJsonLd).replace(/</g, '\\u003c')
        }}
      />
      <div className='relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6'>
        <Intro />
        <ExperienceLogos initialExperiences={experiences} />
        <CareerTree
          initialExperiences={experiences}
          initialEducation={education}
        />
        <RecentSkill initialSkills={skills} />
        <RecentProjects initialProjects={projects} />
        <RecentPosts initialPosts={posts} />
        <NewsletterForm />
      </div>
    </section>
  )
}
