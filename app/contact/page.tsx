'use client'

import Link from 'next/link'
import ContactForm from '@/components/contact-form'
import { useLanguage } from '@/lib/language-context'

export default function Contact() {
  const { t } = useLanguage()

  return (
    <article className='pb-24 pt-36 sm:pt-40'>
      <div className='mx-auto w-full max-w-6xl px-4 sm:px-6'>
        <header className='mb-10 max-w-3xl'>
          <h1 className='font-serif text-3xl font-bold tracking-tight text-foreground sm:text-4xl'>
            {t('contact_page_title')}
          </h1>
          <p className='mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base'>
            {t('contact_page_sub')}
          </p>
        </header>

        <section aria-labelledby='contact-form-heading'>
          <h2 id='contact-form-heading' className='sr-only'>
            Formulir Kontak
          </h2>
          <ContactForm />
        </section>

        <section
          aria-labelledby='collaboration-guide-heading'
          className='mt-16 grid grid-cols-1 gap-6 border-t border-border/60 pt-12 md:grid-cols-3'
        >
          <div className='rounded-2xl border border-border/60 bg-card/40 p-6'>
            <h2
              id='collaboration-guide-heading'
              className='font-serif text-lg font-bold text-foreground'
            >
              Layanan &amp; Kolaborasi
            </h2>
            <p className='mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm'>
              Tersedia untuk pengembangan aplikasi web full-stack menggunakan Next.js, React,
              dan TypeScript, perancangan arsitektur backend skalabel, integrasi API, kustomisasi
              Shopify, serta implementasi fitur berbasis AI untuk kebutuhan bisnis dan produk digital.
            </p>
          </div>

          <div className='rounded-2xl border border-border/60 bg-card/40 p-6'>
            <h2 className='font-serif text-lg font-bold text-foreground'>
              Alur Diskusi Proyek
            </h2>
            <p className='mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm'>
              Sertakan ringkasan tujuan proyek, target jadwal pengerjaan, serta tantangan teknis
              yang ingin diselesaikan. Setiap pesan akan ditinjau langsung dan dibalas dalam 1
              hingga 2 hari kerja melalui email untuk menjadwalkan sesi diskusi lanjutan.
            </p>
          </div>

          <div className='rounded-2xl border border-border/60 bg-card/40 p-6'>
            <h2 className='font-serif text-lg font-bold text-foreground'>
              Eksplorasi Portofolio
            </h2>
            <p className='mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm'>
              Sebelum memulai diskusi, Anda dapat meninjau{' '}
              <Link href='/projects' className='font-medium text-foreground underline underline-offset-4 hover:text-primary'>
                studi kasus proyek
              </Link>
              , membaca{' '}
              <Link href='/posts' className='font-medium text-foreground underline underline-offset-4 hover:text-primary'>
                artikel teknis Software Engineering
              </Link>
              , atau melihat{' '}
              <Link href='/certificate' className='font-medium text-foreground underline underline-offset-4 hover:text-primary'>
                sertifikasi profesional
              </Link>{' '}
              untuk mengenal pendekatan rekayasa perangkat lunak yang diterapkan.
            </p>
          </div>
        </section>

        <section
          aria-labelledby='contact-faq-heading'
          className='mt-10 rounded-2xl border border-border/60 bg-card/30 p-6 sm:p-8'
        >
          <h2
            id='contact-faq-heading'
            className='font-serif text-lg font-bold text-foreground sm:text-xl'
          >
            Pertanyaan yang Sering Diajukan
          </h2>
          <dl className='mt-4 grid grid-cols-1 gap-6 md:grid-cols-2'>
            <div>
              <dt className='text-xs font-semibold text-foreground sm:text-sm'>
                Jenis proyek apa yang dapat dikerjakan?
              </dt>
              <dd className='mt-1.5 text-xs leading-relaxed text-muted-foreground sm:text-sm'>
                Mulai dari pembuatan aplikasi web modern berbasis Next.js dan React, pengembangan
                REST API serta database PostgreSQL atau Supabase, optimasi performa dan SEO teknis,
                hingga pengembangan toko online Shopify dan integrasi fitur kecerdasan buatan.
              </dd>
            </div>
            <div>
              <dt className='text-xs font-semibold text-foreground sm:text-sm'>
                Bagaimana sistem kerja sama dan estimasi waktu pengerjaan?
              </dt>
              <dd className='mt-1.5 text-xs leading-relaxed text-muted-foreground sm:text-sm'>
                Kerja sama dapat dilakukan secara remote maupun berbasis kontrak proyek dengan
                tahapan yang terukur, mencakup analisis kebutuhan, desain arsitektur, implementasi,
                pengujian, serta dokumentasi deployment hingga aplikasi siap digunakan di produksi.
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </article>
  )
}
