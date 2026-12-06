import { PHASE_DEVELOPMENT_SERVER } from 'next/constants.js'

/** @type {(phase: string) => import('next').NextConfig} */
const nextConfig = phase => ({
  distDir: phase === PHASE_DEVELOPMENT_SERVER ? 'build/.next-dev' : '.next',
  output: 'standalone',
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'github.com',
        port: '',
        pathname: '/**'
      },
      {
        protocol: 'https',
        hostname: 'raw.githubusercontent.com',
        port: '',
        pathname: '/**'
      },
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        port: '',
        pathname: '/storage/v1/object/public/**'
      },
      {
        protocol: 'https',
        hostname: 'media2.dev.to',
        port: '',
        pathname: '/**'
      },
      {
        protocol: 'https',
        hostname: 'media.dev.to',
        port: '',
        pathname: '/**'
      },
      {
        protocol: 'https',
        hostname: 'dev-to-uploads.s3.amazonaws.com',
        port: '',
        pathname: '/**'
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        port: '',
        pathname: '/**'
      },
      {
        protocol: 'https',
        hostname: 'fw-fileupload-id.s3.ap-southeast-1.amazonaws.com',
        port: '',
        pathname: '/**'
      }
    ]
  },
  experimental: {
    optimizePackageImports: [
      'lucide-react',
      '@radix-ui/react-icons',
      'framer-motion'
    ]
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: '/sitemap.xml',
          destination: '/api/sitemap'
        },
        {
          source: '/rss.xml',
          destination: '/api/rss'
        },
        {
          source: '/feed.xml',
          destination: '/api/feed'
        },
        {
          source: '/posts/sitemap.xml',
          destination: '/api/blog-sitemap'
        }
      ]
    }
  }
})

export default nextConfig
