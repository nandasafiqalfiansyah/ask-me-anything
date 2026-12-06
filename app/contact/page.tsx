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
      </div>
    </article>
  )
}
