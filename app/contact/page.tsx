'use client'

import ContactForm from '@/components/contact-form'
import { useLanguage } from '@/lib/language-context'

export default function Contact() {
  const { t } = useLanguage()

  return (
    <section className='pb-24 pt-36 sm:pt-40'>
      <div className='mx-auto w-full max-w-6xl px-4 sm:px-6'>
        <div className='mb-10'>
          <h1 className='font-serif text-3xl font-bold tracking-tight text-foreground sm:text-4xl'>
            {t('contact_page_title')}
          </h1>
          <p className='mt-2 text-sm text-muted-foreground'>
            {t('contact_page_sub')}
          </p>
        </div>

        <ContactForm />
      </div>
    </section>
  )
}
