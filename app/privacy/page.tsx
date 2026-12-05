'use client'

import Link from 'next/link'
import { useLanguage } from '@/lib/language-context'

export default function PrivacyPage() {
  const { t } = useLanguage()

  return (
    <article className='py-6 pb-24 pt-40'>
      <div className='mx-auto grid w-full max-w-6xl gap-10 px-4 sm:px-6 lg:gap-16 xl:gap-20'>
        <header className='space-y-2'>
          <h1 className='text-3xl font-bold tracking-tighter sm:text-5xl md:text-6xl'>
            {t('privacy_title')}
          </h1>
          <p className='text-gray-500 dark:text-gray-400'>
            {t('privacy_updated')}
          </p>
        </header>
        <div className='space-y-6'>
          <section className='space-y-3'>
            <h2 className='text-2xl font-bold tracking-tight'>
              {t('privacy_sec1_title')}
            </h2>
            <p className='text-gray-500 dark:text-gray-400'>
              {t('privacy_sec1_desc')}
            </p>
          </section>
          <section className='space-y-3'>
            <h2 className='text-2xl font-bold tracking-tight'>
              {t('privacy_sec2_title')}
            </h2>
            <p className='text-gray-500 dark:text-gray-400'>
              {t('privacy_sec2_desc')}
            </p>
            <ul className='list-inside list-disc space-y-1 text-sm text-gray-500 dark:text-gray-400'>
              <li>{t('privacy_sec2_li1')}</li>
              <li>{t('privacy_sec2_li2')}</li>
              <li>{t('privacy_sec2_li3')}</li>
            </ul>
          </section>
          <section className='space-y-3'>
            <h2 className='text-2xl font-bold tracking-tight'>
              {t('privacy_sec3_title')}
            </h2>
            <p className='text-gray-500 dark:text-gray-400'>
              {t('privacy_sec3_desc')}
            </p>
          </section>
          <section className='space-y-3'>
            <h2 className='text-2xl font-bold tracking-tight'>
              {t('privacy_sec4_title')}
            </h2>
            <p className='text-gray-500 dark:text-gray-400'>
              {t('privacy_sec4_desc')}
            </p>
          </section>
          <section className='space-y-3'>
            <h2 className='text-2xl font-bold tracking-tight'>
              {t('privacy_sec5_title')}
            </h2>
            <p className='text-gray-500 dark:text-gray-400'>
              {t('privacy_sec5_desc')}
            </p>
          </section>
          <section className='space-y-3'>
            <h2 className='text-2xl font-bold tracking-tight'>
              {t('privacy_sec6_title')}
            </h2>
            <p className='text-gray-500 dark:text-gray-400'>
              {t('privacy_sec6_desc')}
            </p>
          </section>
          <section className='space-y-3'>
            <h2 className='text-2xl font-bold tracking-tight'>
              {t('privacy_sec7_title')}
            </h2>
            <p className='text-gray-500 dark:text-gray-400'>
              {t('privacy_sec7_desc')}
            </p>
          </section>
          <section className='space-y-3'>
            <h2 className='text-2xl font-bold tracking-tight'>
              Hak Pengunjung &amp; Penghapusan Data
            </h2>
            <p className='text-gray-500 dark:text-gray-400'>
              Pengunjung berhak meminta penjelasan mengenai data yang tersimpan melalui formulir
              kontak, newsletter, maupun komentar artikel, serta meminta pembaruan atau penghapusan
              data pribadi kapan saja. Situs ini hanya menggunakan analitik agregat anonim untuk
              meningkatkan performa halaman dan pengalaman membaca. Untuk permintaan terkait
              privasi, silakan kirim pesan melalui{' '}
              <Link
                href='/contact'
                className='font-medium text-foreground underline underline-offset-4 hover:text-primary'
              >
                halaman kontak resmi
              </Link>
              .
            </p>
          </section>
        </div>
      </div>
    </article>
  )
}
