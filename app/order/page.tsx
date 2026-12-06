import type { Metadata } from 'next'
import ServicesCatalog from '@/components/services-catalog'
import { getFastworkServices } from '@/lib/fastwork-services'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Pesan Proyek',
  description:
    'Kirim brief proyek website, aplikasi, backend, atau integrasi AI kepada Nanda Safiq melalui Fastwork.'
}

export default async function OrderPage() {
  const services = await getFastworkServices()
  return <ServicesCatalog services={services} />
}
