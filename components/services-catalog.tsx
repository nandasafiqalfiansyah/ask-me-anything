'use client'

import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight, Eye, HelpCircle, Star } from 'lucide-react'
import { Language, useLanguage } from '@/lib/language-context'
import type { FastworkService } from '@/lib/fastwork-services'

const FASTWORK_URL = 'https://fastwork.id/user/nandasafiq'
type Localized = Record<Language, string>
type Service = {
  title: Localized
  description: Localized
  sold: number
  rating?: string
  image: string
  url: string
}

const fallbackServices: Service[] = [
  {
    title: {
      id: 'Jasa Pembuatan Toko Online Shopify & Kustomisasi Ahli',
      en: 'Shopify Online Store Development & Expert Customization',
      ja: 'Shopifyオンラインストア制作・カスタマイズ'
    },
    description: {
      id: 'Toko online Shopify yang siap jual, responsif, dan disesuaikan dengan kebutuhan brand Anda.',
      en: 'A responsive, sales-ready Shopify store tailored to your brand and business needs.',
      ja: 'ブランドと事業ニーズに合わせた、レスポンシブで販売可能なShopifyストアを制作します。'
    },
    sold: 4,
    rating: '5,0',
    url: 'https://fastwork.id/user/nandasafiq/practice/02d33f9f-59d0-4e2d-83bc-1552a383afdf',
    image:
      'https://fw-fileupload-id.s3.ap-southeast-1.amazonaws.com/products/02d33f9f-59d0-4e2d-83bc-1552a383afdf/images/a960d905-8087-4c1f-a58b-1037b5bfb626.jpg'
  },
  {
    title: {
      id: 'Jasa Pembuatan Website & E-commerce WordPress & Kustomisasi Ahli',
      en: 'WordPress Website & E-commerce Development',
      ja: 'WordPressサイト・ECサイト制作'
    },
    description: {
      id: 'Website bisnis dan e-commerce WordPress yang mudah dikelola, cepat, dan siap berkembang.',
      en: 'Fast, manageable WordPress business and e-commerce websites built to grow with you.',
      ja: '管理しやすく、高速で拡張可能なWordPressのビジネス・ECサイトを構築します。'
    },
    sold: 2,
    url: 'https://fastwork.id/user/nandasafiq/practice/a18da64c-50d9-4572-8a92-48781b6ccfb4',
    image:
      'https://fw-fileupload-id.s3.ap-southeast-1.amazonaws.com/products/a18da64c-50d9-4572-8a92-48781b6ccfb4/images/389b8208-2559-4f7e-9ab5-df60896a05a2.jpg'
  },
  {
    title: {
      id: 'Jasa Maintenance Website WordPress dan Shopefy : Fix Bug, Input Produk Produk durasi 30 hari kerja',
      en: 'WordPress Maintenance: Bug Fixes, WooCommerce & Payment Gateway',
      ja: 'WordPress保守：バグ修正・WooCommerce・決済連携'
    },
    description: {
      id: 'Bantuan perbaikan, pembaruan, dan optimasi website agar tetap aman serta berjalan lancar.',
      en: 'Fixes, updates, and optimizations to keep your website secure and running smoothly.',
      ja: 'サイトを安全かつ安定して運用するための修正、更新、最適化を提供します。'
    },
    sold: 2,
    url: 'https://fastwork.id/user/nandasafiq/practice/ca1cad6a-c5a1-4669-a35e-86c758a45c6e',
    image:
      'https://fw-fileupload-id.s3.ap-southeast-1.amazonaws.com/products/ca1cad6a-c5a1-4669-a35e-86c758a45c6e/images/a1eef0b6-6faf-4d56-8b63-ad721cf03dda.jpg'
  },
  {
    title: {
      id: 'Expert Backend & API: Company Profile, E-Commerce, CRM/ERP',
      en: 'Expert Backend & API: Company Profile, E-commerce, CRM/ERP',
      ja: 'バックエンド・API開発：企業サイト、EC、CRM/ERP'
    },
    description: {
      id: 'Backend dan API yang rapi, aman, serta terukur untuk aplikasi web dan proses bisnis Anda.',
      en: 'Clean, secure, and scalable backend systems and APIs for web applications and business workflows.',
      ja: 'Webアプリと業務フローのための、クリーンで安全かつ拡張性の高いバックエンド・APIを開発します。'
    },
    sold: 0,
    url: 'https://fastwork.id/user/nandasafiq/practice/66cfa9fd-a0fe-489f-80fd-469e4ad47fee',
    image:
      'https://fw-fileupload-id.s3.ap-southeast-1.amazonaws.com/products/66cfa9fd-a0fe-489f-80fd-469e4ad47fee/images/3de5f7a1-0801-4fdb-a474-12dfe12b8024.jpg'
  },
  {
    title: {
      id: 'Jasa Pembuatan Website & Aplikasi Custom Profesional Modern (React JS, Next JS, AI)',
      en: 'Modern Custom Website & Application Development (React, Next.js, AI)',
      ja: 'モダンなカスタムWebサイト・アプリ開発（React、Next.js、AI）'
    },
    description: {
      id: 'Website dan aplikasi modern dengan React, Next.js, serta integrasi AI sesuai kebutuhan bisnis Anda.',
      en: 'Modern websites and applications with React, Next.js, and AI integrations tailored to your business.',
      ja: 'React、Next.js、AI連携を活用し、ビジネスに合わせたモダンなサイト・アプリを開発します。'
    },
    sold: 0,
    url: 'https://fastwork.id/user/nandasafiq/practice/0bfb221f-4cfd-4586-8f40-01398720a6bd',
    image:
      'https://fw-fileupload-id.s3.ap-southeast-1.amazonaws.com/products/0bfb221f-4cfd-4586-8f40-01398720a6bd/images/b88ebdff-136c-4bcb-8a20-dd2904e5e3e1.jpg'
  }
]

type Copy = {
  eyebrow: string
  title: string
  subtitle: string
  all: string
  catalog: string
  sold: string
  view: string
  faq: string
  faqSub: string
  help: string
  contact: string
  questions: Array<[string, string]>
}
const copy: Record<Language, Copy> = {
  id: {
    eyebrow: 'Fastwork',
    title: 'Layanan',
    subtitle:
      'Pilih layanan yang sesuai, lalu lanjutkan diskusi dan pemesanan secara aman melalui Fastwork.',
    all: 'Semua layanan',
    catalog: 'Daftar layanan Fastwork',
    sold: 'Terjual',
    view: 'Lihat',
    faq: 'Pertanyaan umum',
    faqSub: 'Informasi singkat sebelum Anda memulai proyek.',
    help: 'Butuh layanan lain?',
    contact: 'Hubungi saya melalui halaman kontak',
    questions: [
      [
        'Bagaimana cara memulai proyek?',
        'Pilih layanan yang sesuai, buka Fastwork, lalu gunakan tombol chat untuk mendiskusikan kebutuhan Anda.'
      ],
      [
        'Apakah saya bisa meminta fitur custom?',
        'Bisa. Jelaskan kebutuhan, referensi, dan target Anda pada chat Fastwork agar ruang lingkup dapat disusun bersama.'
      ],
      [
        'Bagaimana pembayaran dilakukan?',
        'Pembayaran dan kesepakatan proyek diproses melalui Fastwork agar transaksi lebih aman bagi kedua pihak.'
      ],
      [
        'Apakah tersedia revisi?',
        'Ketersediaan revisi mengikuti paket layanan dan kesepakatan proyek di Fastwork.'
      ]
    ]
  },
  en: {
    eyebrow: 'Fastwork',
    title: 'Services',
    subtitle:
      'Choose a suitable service, then continue your project discussion and order securely through Fastwork.',
    all: 'All services',
    catalog: 'Fastwork service catalog',
    sold: 'Sold',
    view: 'View',
    faq: 'Frequently asked questions',
    faqSub: 'Key information before starting your project.',
    help: 'Need another service?',
    contact: 'Contact me through the contact page',
    questions: [
      [
        'How do I start a project?',
        'Choose a service, open Fastwork, and use the chat button to discuss your requirements.'
      ],
      [
        'Can I request custom features?',
        'Yes. Share your requirements, references, and goals in the Fastwork chat so we can define the scope together.'
      ],
      [
        'How is payment handled?',
        'Payments and project agreements are processed through Fastwork for a safer transaction for both parties.'
      ],
      [
        'Are revisions available?',
        'Revision availability follows the selected service package and the agreement made on Fastwork.'
      ]
    ]
  },
  ja: {
    eyebrow: 'Fastwork',
    title: 'サービス',
    subtitle:
      'ご希望のサービスを選び、Fastworkで安全にご相談・ご注文いただけます。',
    all: 'すべてのサービス',
    catalog: 'Fastworkサービス一覧',
    sold: '販売数',
    view: '見る',
    faq: 'よくある質問',
    faqSub: 'プロジェクト開始前にご確認ください。',
    help: '他のサービスが必要ですか？',
    contact: 'お問い合わせページからご連絡ください',
    questions: [
      [
        'プロジェクトはどのように始めますか？',
        'サービスを選択し、Fastworkを開いてチャットからご要件をご相談ください。'
      ],
      [
        'カスタム機能を依頼できますか？',
        '可能です。要件、参考資料、目標をFastworkのチャットで共有いただければ、内容を一緒に整理します。'
      ],
      [
        '支払いはどのように行われますか？',
        'お支払いと契約は、双方が安心して取引できるようFastwork上で行われます。'
      ],
      [
        '修正は可能ですか？',
        '修正の可否・回数は、選択したパッケージおよびFastwork上での合意内容によります。'
      ]
    ]
  }
}

export default function ServicesCatalog({
  services
}: {
  services: FastworkService[]
}) {
  const { language } = useLanguage()
  const text = copy[language]
  const displayedServices: Service[] = services.map(service => {
    const fallback = fallbackServices.find(
      item => item.title.id === service.title
    )
    return {
      ...service,
      title: fallback?.title ?? {
        id: service.title,
        en: service.title,
        ja: service.title
      },
      description: fallback?.description ?? {
        id: 'Lihat detail layanan dan diskusikan kebutuhan proyek Anda melalui Fastwork.',
        en: 'View the service details and discuss your project requirements on Fastwork.',
        ja: 'Fastworkでサービス詳細を確認し、プロジェクトの要件をご相談いただけます。'
      }
    }
  })
  return (
    <article className='pb-24 pt-36 sm:pt-40'>
      <div className='mx-auto w-full max-w-5xl px-4 sm:px-6'>
        <header className='mb-9 flex flex-wrap items-end justify-between gap-4'>
          <div>
            <p className='text-xs font-semibold uppercase tracking-[0.18em] text-primary'>
              {text.eyebrow}
            </p>
            <h1 className='mt-2 font-serif text-3xl font-bold tracking-tight text-foreground sm:text-4xl'>
              {text.title}
            </h1>
            <p className='mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground'>
              {text.subtitle}
            </p>
          </div>
          <a
            href={FASTWORK_URL}
            target='_blank'
            rel='noreferrer'
            className='inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90'
          >
            {text.all} <ArrowUpRight className='h-4 w-4' />
          </a>
        </header>
        <section aria-label={text.catalog} className='space-y-4'>
          {displayedServices.map(service => (
            <a
              key={service.title.id}
              href={service.url}
              target='_blank'
              rel='noreferrer'
              className='group block overflow-hidden rounded-2xl border border-border/60 bg-card/60 transition-colors hover:border-primary/50 hover:bg-card'
            >
              <div className='flex items-start gap-4 p-4 sm:items-center sm:gap-6 sm:p-5'>
                <Image
                  src={service.image}
                  alt=''
                  width={112}
                  height={80}
                  className='h-16 w-24 shrink-0 rounded-lg bg-muted object-contain sm:h-20 sm:w-28'
                />
                <div className='min-w-0 flex-1'>
                  <h2 className='text-base font-semibold leading-snug text-foreground sm:text-xl'>
                    {service.title[language]}
                  </h2>
                  <p className='mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground'>
                    {service.description[language]}
                  </p>
                </div>
              </div>
              <div className='flex items-center gap-3 border-t border-border/60 px-4 py-3 text-sm text-muted-foreground sm:px-5'>
                <Eye className='h-4 w-4' />
                <span>
                  {text.sold} {service.sold}
                </span>
                {service.rating && (
                  <>
                    <span className='h-4 w-px bg-border' />
                    <span className='inline-flex items-center gap-1 text-foreground'>
                      <Star className='h-4 w-4 fill-primary text-primary' />
                      {service.rating}
                    </span>
                  </>
                )}
                <span className='ml-auto font-semibold text-primary'>
                  {text.view}
                </span>
              </div>
            </a>
          ))}
        </section>
        <section
          aria-labelledby='service-faq'
          className='mt-16 border-t border-border/60 pt-12'
        >
          <div className='mb-6 flex items-start gap-3'>
            <span className='rounded-lg bg-primary/10 p-2 text-primary'>
              <HelpCircle className='h-5 w-5' />
            </span>
            <div>
              <h2
                id='service-faq'
                className='font-serif text-2xl font-bold text-foreground'
              >
                {text.faq}
              </h2>
              <p className='mt-1 text-sm text-muted-foreground'>
                {text.faqSub}
              </p>
            </div>
          </div>
          <div className='divide-y divide-border rounded-2xl border border-border/60 bg-card/40 px-5'>
            {text.questions.map(([question, answer]) => (
              <details key={question} className='group py-4'>
                <summary className='cursor-pointer list-none pr-8 text-sm font-semibold text-foreground'>
                  {question}
                  <span className='float-right text-primary transition-transform group-open:rotate-45'>
                    +
                  </span>
                </summary>
                <p className='mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground'>
                  {answer}
                </p>
              </details>
            ))}
          </div>
        </section>
      </div>
      <p className='mx-auto mt-10 w-full max-w-5xl px-4 text-center text-xs text-muted-foreground sm:px-6'>
        {text.help}{' '}
        <Link
          href='/contact'
          className='font-medium text-foreground underline underline-offset-4'
        >
          {text.contact}
        </Link>
        .
      </p>
    </article>
  )
}
