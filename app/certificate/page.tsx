import { getCertificatesServer } from '@/lib/portfolioServer'
import { getSiteUrl, SITE_NAME } from '@/lib/site'
import CertificateCatalogClient from '@/components/certificate-catalog-client'

export const revalidate = 300

export default async function CertificatePage() {
  const certificates = await getCertificatesServer()
  const siteUrl = getSiteUrl()

  const certificateJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${siteUrl}/certificate#collection`,
        url: `${siteUrl}/certificate`,
        name: `Sertifikat & Lisensi Profesional | ${SITE_NAME}`,
        description:
          'Katalog lengkap sertifikat keahlian, kredensial terverifikasi, dan lisensi pengembangan perangkat lunak, Cloud, dan AI milik Nanda Safiq Alfiansyah.',
        inLanguage: 'id-ID',
        isPartOf: { '@id': `${siteUrl}/#website` },
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: certificates.length,
          itemListElement: certificates.map((cert, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            item: {
              '@type': 'EducationalOccupationalCredential',
              name: cert.title,
              ...(cert.description ? { description: cert.description } : {}),
              credentialCategory: 'certificate',
              recognizedBy: {
                '@type': 'Organization',
                name: cert.company
              },
              ...(cert.issued_date ? { dateCreated: cert.issued_date } : {}),
              ...(cert.certificate_url ? { url: cert.certificate_url } : {})
            }
          }))
        }
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Beranda',
            item: siteUrl
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Sertifikat',
            item: `${siteUrl}/certificate`
          }
        ]
      }
    ]
  }

  return (
    <>
      <script
        type='application/ld+json'
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(certificateJsonLd).replace(/</g, '\\u003c')
        }}
      />

      <CertificateCatalogClient initialCertificates={certificates} />

      {certificates.length > 8 && (
        <section
          aria-labelledby='cert-archive-heading'
          className='mx-auto w-full max-w-6xl px-4 pb-20 sm:px-6'
        >
          <div className='rounded-2xl border border-border/60 bg-card/40 p-6 sm:p-8'>
            <h2
              id='cert-archive-heading'
              className='mb-5 border-b border-border/60 pb-3 font-serif text-lg font-bold tracking-tight text-foreground sm:text-xl'
            >
              Ringkasan Seluruh Sertifikasi ({certificates.length})
            </h2>
            <ol className='grid grid-cols-1 gap-x-8 gap-y-2.5 sm:grid-cols-2'>
              {certificates.map(cert => (
                <li
                  key={cert.id}
                  className='flex items-baseline justify-between gap-3 border-b border-border/30 pb-2 text-xs'
                >
                  <span className='line-clamp-1 font-medium text-foreground/90'>
                    {cert.title}
                  </span>
                  <span className='shrink-0 font-mono text-[0.68rem] text-muted-foreground'>
                    {cert.company}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}
    </>
  )
}
