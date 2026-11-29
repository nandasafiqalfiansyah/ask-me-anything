'use client'

import { useEffect, useState, useCallback, useMemo } from 'react'
import { supabase } from '../lib/supabaseClient'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import DragDropPdfUpload from '@/components/drag-drop-pdf-upload'
import PaginationControls from '@/components/ui/pagination-controls'
import { renderPdfFileToThumbnailBlob } from '@/lib/pdf-renderer'
import { Search, X } from 'lucide-react'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

type Certificate = {
  id: number
  title: string
  company: string
  issued_date: string
  certificate_url: string | null
  credential_id: string | null
  image_url?: string | null
  pdf_url: string | null
  description: string | null
  sort_order: number
}

type CertificateFormData = {
  title: string
  company: string
  issued_date: string
  certificate_url: string
  credential_id: string
  image_url: string
  pdf_url: string
  description: string
}

const initialFormData: CertificateFormData = {
  title: '',
  company: '',
  issued_date: '',
  certificate_url: '',
  credential_id: '',
  image_url: '',
  pdf_url: '',
  description: ''
}

function SortableCertificateItem({
  certificate,
  onEdit,
  onDelete,
  loading
}: {
  certificate: Certificate
  onEdit: (cert: Certificate) => void
  onDelete: (id: number) => void
  loading: boolean
}) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id: certificate.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className='flex items-center gap-3 rounded-lg border bg-background p-3'
    >
      <div
        {...attributes}
        {...listeners}
        className='cursor-grab touch-none p-1 text-muted-foreground hover:text-foreground'
      >
        <svg
          xmlns='http://www.w3.org/2000/svg'
          width='20'
          height='20'
          viewBox='0 0 24 24'
          fill='none'
          stroke='currentColor'
          strokeWidth='2'
          strokeLinecap='round'
          strokeLinejoin='round'
        >
          <circle cx='9' cy='5' r='1' />
          <circle cx='9' cy='12' r='1' />
          <circle cx='9' cy='19' r='1' />
          <circle cx='15' cy='5' r='1' />
          <circle cx='15' cy='12' r='1' />
          <circle cx='15' cy='19' r='1' />
        </svg>
      </div>

      <div className='flex h-12 w-12 flex-shrink-0 items-center justify-center rounded bg-primary/10'>
        <svg
          xmlns='http://www.w3.org/2000/svg'
          width='22'
          height='22'
          viewBox='0 0 24 24'
          fill='none'
          stroke='currentColor'
          strokeWidth='2'
          strokeLinecap='round'
          strokeLinejoin='round'
          className='text-primary/80'
        >
          <path d='M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z' />
          <polyline points='14 2 14 8 20 8' />
          <path d='M9 15h6' />
          <path d='M9 18h6' />
        </svg>
      </div>

      <div className='min-w-0 flex-1'>
        <div className='truncate font-semibold'>{certificate.title}</div>
        <div className='truncate text-sm text-muted-foreground'>
          {certificate.company}
        </div>
        <div className='text-xs text-muted-foreground'>
          {new Date(certificate.issued_date).toLocaleDateString()}
        </div>
        <div className='text-xs text-primary'>
          {certificate.pdf_url ? 'PDF ready' : 'PDF missing'}
        </div>
      </div>

      <div className='flex flex-shrink-0 gap-2'>
        <Button
          size='sm'
          variant='secondary'
          onClick={() => onEdit(certificate)}
          disabled={loading}
        >
          Edit
        </Button>
        <Button
          size='sm'
          variant='destructive'
          onClick={() => onDelete(certificate.id)}
          disabled={loading}
        >
          Delete
        </Button>
      </div>
    </div>
  )
}

export default function CrudCertificates() {
  const [certificates, setCertificates] = useState<Certificate[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [importUrl, setImportUrl] = useState('')
  const [importing, setImporting] = useState(false)
  const [formData, setFormData] = useState<CertificateFormData>(initialFormData)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [pdfFile, setPdfFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [groupByCompany, setGroupByCompany] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates
    })
  )

  const fetchCertificates = useCallback(async () => {
    setLoading(true)
    setError(null)
    const { data, error } = await supabase
      .from('certificates')
      .select('*')
      .order('sort_order', { ascending: true })

    if (error) setError(error.message)
    if (data) setCertificates(data as Certificate[])
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchCertificates()
  }, [fetchCertificates])

  const handleImportDicoding = async () => {
    const sourceUrl = (importUrl || formData.certificate_url).trim()

    if (!sourceUrl) {
      setError('Please enter a Dicoding certificate URL first.')
      return
    }

    setImporting(true)
    setError(null)

    try {
      const response = await fetch('/api/v1/certificates/dicoding', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ url: sourceUrl })
      })

      const payload = await response.json()

      if (!response.ok || !payload?.success) {
        throw new Error(
          payload?.error || 'Failed to import Dicoding certificate'
        )
      }

      const imported = payload.data as {
        title?: string
        company?: string
        issued_date?: string | null
        certificate_url?: string
        credential_id?: string
        pdf_url?: string | null
        description?: string | null
      }

      setFormData(prev => ({
        ...prev,
        title: imported.title || prev.title,
        company: imported.company || prev.company || 'Dicoding',
        issued_date: imported.issued_date || prev.issued_date,
        certificate_url: imported.certificate_url || sourceUrl,
        credential_id: imported.credential_id || prev.credential_id,
        pdf_url: imported.pdf_url || prev.pdf_url,
        description: imported.description || prev.description
      }))
      if (imported.pdf_url) {
        setPdfFile(null)
      }
      setImportUrl(imported.certificate_url || sourceUrl)
    } catch (err: any) {
      setError(err?.message || 'Failed to import Dicoding certificate')
    } finally {
      setImporting(false)
    }
  }

  const uploadPDF = async (file: File): Promise<string | null> => {
    if (file.type !== 'application/pdf') {
      setError('Invalid file type. Please upload a PDF file.')
      return null
    }

    const maxSize = 10 * 1024 * 1024 // 10MB for PDFs
    if (file.size > maxSize) {
      setError('PDF too large. Maximum size is 10MB.')
      return null
    }

    const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.pdf`
    const filePath = `certificates/${fileName}`

    setUploading(true)
    const { error: uploadError } = await supabase.storage
      .from('certificate-pdfs')
      .upload(filePath, file)

    if (uploadError) {
      setError(`PDF upload failed: ${uploadError.message}`)
      setUploading(false)
      return null
    }

    const {
      data: { publicUrl }
    } = supabase.storage.from('certificate-pdfs').getPublicUrl(filePath)

    setUploading(false)
    return publicUrl
  }

  const uploadPdfThumbnail = async (file: File): Promise<string | null> => {
    try {
      const rendered = await renderPdfFileToThumbnailBlob(file, 900)
      if (!rendered) return null

      const thumbName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${rendered.ext}`
      const thumbPath = `certificates/${thumbName}`

      const { error: thumbError } = await supabase.storage
        .from('certificate-images')
        .upload(thumbPath, rendered.blob, {
          contentType: rendered.mimeType,
          upsert: false
        })

      if (thumbError) {
        console.warn('Thumbnail upload skipped:', thumbError.message)
        return null
      }

      const {
        data: { publicUrl }
      } = supabase.storage.from('certificate-images').getPublicUrl(thumbPath)

      return publicUrl
    } catch {
      return null
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.title.trim() || !formData.company.trim()) return

    setLoading(true)
    setError(null)

    let pdfUrl = formData.pdf_url.trim()
    let imageUrl: string | null = formData.image_url.trim() || null

    if (pdfFile) {
      const [uploadedPdfUrl, uploadedThumbUrl] = await Promise.all([
        uploadPDF(pdfFile),
        uploadPdfThumbnail(pdfFile)
      ])
      if (!uploadedPdfUrl) {
        setLoading(false)
        return
      }
      pdfUrl = uploadedPdfUrl
      if (uploadedThumbUrl) {
        imageUrl = uploadedThumbUrl
      }
    }

    if (!pdfUrl) {
      setError('Certificate PDF is required. Upload or import a PDF URL first.')
      setLoading(false)
      return
    }

    const certificateData = {
      title: formData.title.trim(),
      company: formData.company.trim(),
      issued_date: formData.issued_date,
      certificate_url: formData.certificate_url.trim() || null,
      credential_id: formData.credential_id.trim() || null,
      image_url: imageUrl,
      pdf_url: pdfUrl,
      description: formData.description.trim() || null
    }

    if (editingId) {
      const { error } = await supabase
        .from('certificates')
        .update({ ...certificateData, updated_at: new Date().toISOString() })
        .eq('id', editingId)

      if (error) {
        setError(error.message)
      } else {
        setEditingId(null)
        setFormData(initialFormData)
        setPdfFile(null)
        await fetchCertificates()
      }
    } else {
      const maxSortOrder =
        certificates.length > 0
          ? Math.max(...certificates.map(c => c.sort_order))
          : -1

      const { error } = await supabase.from('certificates').insert({
        ...certificateData,
        sort_order: maxSortOrder + 1
      })

      if (error) {
        setError(error.message)
      } else {
        setFormData(initialFormData)
        setPdfFile(null)
        await fetchCertificates()
      }
    }

    setLoading(false)
  }

  const handleEdit = (cert: Certificate) => {
    setEditingId(cert.id)
    setFormData({
      title: cert.title,
      company: cert.company,
      issued_date: cert.issued_date,
      certificate_url: cert.certificate_url || '',
      credential_id: cert.credential_id || '',
      image_url: cert.image_url || '',
      pdf_url: cert.pdf_url || '',
      description: cert.description || ''
    })
    setPdfFile(null)
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this certificate?')) return

    setLoading(true)
    setError(null)

    const { error } = await supabase.from('certificates').delete().eq('id', id)

    if (error) {
      setError(error.message)
    } else {
      await fetchCertificates()
    }

    setLoading(false)
  }

  const handleCancel = () => {
    setEditingId(null)
    setFormData(initialFormData)
    setPdfFile(null)
  }

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event

    if (over && active.id !== over.id) {
      const oldIndex = certificates.findIndex(c => c.id === active.id)
      const newIndex = certificates.findIndex(c => c.id === over.id)

      const newCertificates = arrayMove(certificates, oldIndex, newIndex)
      setCertificates(newCertificates)

      setLoading(true)
      const updates = newCertificates.map((cert, index) =>
        supabase
          .from('certificates')
          .update({ sort_order: index })
          .eq('id', cert.id)
      )

      await Promise.all(updates)
      setLoading(false)
    }
  }

  const filteredCertificates = useMemo(() => {
    const q = searchQuery.toLowerCase().trim()
    if (!q) return certificates
    return certificates.filter(
      c =>
        c.title.toLowerCase().includes(q) ||
        c.company.toLowerCase().includes(q) ||
        (c.credential_id && c.credential_id.toLowerCase().includes(q))
    )
  }, [certificates, searchQuery])

  const effectivePageSize =
    pageSize <= 0 ? Math.max(1, filteredCertificates.length) : pageSize
  const totalPages = Math.max(
    1,
    Math.ceil(filteredCertificates.length / effectivePageSize)
  )

  useEffect(() => {
    if (page > totalPages) setPage(1)
  }, [page, totalPages])

  const paginatedCertificates = useMemo(() => {
    if (pageSize <= 0) return filteredCertificates
    const safePage = Math.min(page, totalPages)
    const start = (safePage - 1) * pageSize
    return filteredCertificates.slice(start, start + pageSize)
  }, [filteredCertificates, page, pageSize, totalPages])

  // Group paginated certificates by company
  const groupedCertificates = useMemo(
    () =>
      paginatedCertificates.reduce(
        (acc, cert) => {
          if (!acc[cert.company]) {
            acc[cert.company] = []
          }
          acc[cert.company].push(cert)
          return acc
        },
        {} as Record<string, Certificate[]>
      ),
    [paginatedCertificates]
  )

  return (
    <div className='space-y-6'>
      <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <div className='flex items-center gap-2'>
            <h3 className='text-lg font-bold tracking-tight text-foreground sm:text-xl'>
              Manajemen Sertifikat & Lisensi
            </h3>
            <span className='rounded-md bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary'>
              {certificates.length} Sertifikat
            </span>
          </div>
          <p className='text-xs text-muted-foreground mt-0.5'>
            Daftar sertifikat keahlian dengan fitur drag-and-drop sort order dan auto-import Dicoding.
          </p>
        </div>
        {(loading || uploading) && (
          <span className='text-xs text-muted-foreground animate-pulse'>
            {uploading ? 'Mengunggah file...' : 'Memuat data...'}
          </span>
        )}
      </div>

      {error && (
        <div className='rounded-2xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive'>
          {error}
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className='space-y-5 rounded-3xl border border-border/80 bg-background/90 p-5 sm:p-7 shadow-sm backdrop-blur-md'>
        <div className='flex items-center justify-between border-b border-border/70 pb-3'>
          <h4 className='text-base font-bold text-foreground'>
            {editingId ? 'Edit Sertifikat' : 'Tambah Sertifikat Baru'}
          </h4>
          {editingId && (
            <Button
              type='button'
              variant='ghost'
              size='sm'
              onClick={() => {
                setEditingId(null)
                setFormData(initialFormData)
                setPdfFile(null)
              }}
              className='rounded-xl text-xs'
            >
              Batal Edit
            </Button>
          )}
        </div>

        <div className='rounded-2xl border border-primary/20 bg-primary/5 p-4'>
          <label className='mb-1.5 block text-xs font-bold uppercase tracking-wider text-primary'>
            Auto-Import dari URL Dicoding
          </label>
          <div className='flex flex-col gap-2 sm:flex-row'>
            <Input
              placeholder='https://www.dicoding.com/certificates/1OP8WLV31XQK'
              value={importUrl}
              onChange={e => setImportUrl(e.target.value)}
              disabled={loading || importing}
              className='rounded-xl text-xs'
            />
            <Button
              type='button'
              variant='secondary'
              onClick={handleImportDicoding}
              disabled={loading || importing}
              className='sm:w-auto rounded-xl text-xs font-semibold'
            >
              {importing ? 'Mengimport...' : 'Import Dicoding'}
            </Button>
          </div>
          <p className='mt-1.5 text-[0.72rem] text-muted-foreground'>
            Sistem akan secara otomatis mengekstrak Judul, Penerbit, Tanggal Terbit, dan file PDF dari halaman sertifikat Dicoding.
          </p>
        </div>

        <div className='grid gap-4 sm:grid-cols-2'>
          <div>
            <label className='mb-1 block text-sm font-medium'>
              Certificate Title *
            </label>
            <Input
              placeholder='e.g., Machine Learning Specialization'
              value={formData.title}
              onChange={e =>
                setFormData(prev => ({ ...prev, title: e.target.value }))
              }
              disabled={loading}
              required
            />
          </div>
          <div>
            <label className='mb-1 block text-sm font-medium'>
              Company/Issuer *
            </label>
            <Input
              placeholder='e.g., Dicoding, Coursera, Google'
              value={formData.company}
              onChange={e =>
                setFormData(prev => ({ ...prev, company: e.target.value }))
              }
              disabled={loading}
              required
            />
          </div>
        </div>

        <div>
          <label className='mb-1 block text-sm font-medium'>Credential ID</label>
          <Input
            placeholder='ID yang tercantum pada sertifikat resmi'
            value={formData.credential_id}
            onChange={e => setFormData(prev => ({ ...prev, credential_id: e.target.value }))}
            disabled={loading}
          />
        </div>

        <div className='grid gap-4 sm:grid-cols-2'>
          <div>
            <label className='mb-1 block text-sm font-medium'>
              Issued Date *
            </label>
            <Input
              type='date'
              value={formData.issued_date}
              onChange={e =>
                setFormData(prev => ({ ...prev, issued_date: e.target.value }))
              }
              disabled={loading}
              required
            />
          </div>
          <div>
            <label className='mb-1 block text-sm font-medium'>
              Certificate URL
            </label>
            <Input
              placeholder='https://coursera.org/verify/...'
              value={formData.certificate_url}
              onChange={e =>
                setFormData(prev => ({
                  ...prev,
                  certificate_url: e.target.value
                }))
              }
              disabled={loading}
            />
          </div>
        </div>

        <div>
          <DragDropPdfUpload
            onPdfSelect={file => {
              setPdfFile(file)
              setFormData(prev => ({ ...prev, pdf_url: '' }))
            }}
            currentPdfUrl={formData.pdf_url}
            disabled={loading}
          />
          {formData.pdf_url && !pdfFile && (
            <div className='mt-2 flex items-center gap-2'>
              <a
                href={formData.pdf_url}
                target='_blank'
                rel='noopener noreferrer'
                className='text-sm text-primary hover:underline'
              >
                View current PDF
              </a>
            </div>
          )}
          {pdfFile && (
            <p className='mt-1 text-xs text-muted-foreground'>
              Selected: {pdfFile.name} (
              {(pdfFile.size / 1024 / 1024).toFixed(2)} MB)
            </p>
          )}
          <p className='mt-1 text-xs text-muted-foreground'>
            Hanya PDF yang diperbolehkan (max 10MB). Upload via drag & drop atau
            klik area.
          </p>
        </div>

        <div>
          <label className='mb-1 block text-sm font-medium'>Description</label>
          <Textarea
            placeholder='Description or notes about the certificate...'
            value={formData.description}
            onChange={e =>
              setFormData(prev => ({ ...prev, description: e.target.value }))
            }
            disabled={loading}
            rows={3}
          />
        </div>

        <div className='flex gap-2'>
          <Button
            type='submit'
            className='inline-flex items-center gap-2'
            disabled={
              loading ||
              importing ||
              uploading ||
              !formData.title.trim() ||
              !formData.company.trim() ||
              (!formData.pdf_url.trim() && !pdfFile)
            }
          >
            {(loading || uploading) && (
              <svg
                className='h-4 w-4 animate-spin text-current'
                xmlns='http://www.w3.org/2000/svg'
                fill='none'
                viewBox='0 0 24 24'
              >
                <circle
                  className='opacity-25'
                  cx='12'
                  cy='12'
                  r='10'
                  stroke='currentColor'
                  strokeWidth='4'
                />
                <path
                  className='opacity-75'
                  fill='currentColor'
                  d='M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z'
                />
              </svg>
            )}
            <span>
              {uploading
                ? 'Uploading PDF...'
                : loading
                ? 'Saving...'
                : editingId
                ? 'Update Certificate'
                : 'Add Certificate'}
            </span>
          </Button>
          {editingId && (
            <Button
              type='button'
              variant='secondary'
              onClick={handleCancel}
              disabled={loading}
            >
              Cancel
            </Button>
          )}
        </div>
      </form>

      {/* List Controls: Search & Group Toggle */}
      <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
        <div className='relative flex-1 max-w-md'>
          <Search className='absolute left-3 top-2.5 h-4 w-4 text-muted-foreground' />
          <Input
            placeholder='Cari judul sertifikat, penerbit, atau ID...'
            value={searchQuery}
            onChange={e => {
              setSearchQuery(e.target.value)
              setPage(1)
            }}
            className='h-9 rounded-xl pl-9 pr-8 text-xs'
          />
          {searchQuery && (
            <button
              type='button'
              onClick={() => {
                setSearchQuery('')
                setPage(1)
              }}
              className='absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground'
            >
              <X className='h-4 w-4' />
            </button>
          )}
        </div>

        <div className='flex items-center gap-2'>
          <label className='text-xs font-medium text-muted-foreground'>
            Kelompokkan Penerbit:
          </label>
          <Button
            type='button'
            variant={groupByCompany ? 'default' : 'outline'}
            size='sm'
            className='h-8 rounded-xl text-xs'
            onClick={() => setGroupByCompany(prev => !prev)}
          >
            {groupByCompany ? 'Ya' : 'Tidak'}
          </Button>
        </div>
      </div>

      {/* Paginated & Bounded Scrollable Certificate List with Drag and Drop */}
      <div className='space-y-3'>
        <div className='flex items-center justify-between'>
          <h4 className='text-sm font-semibold'>
            Daftar Sertifikat (Drag untuk ubah urutan)
          </h4>
          <span className='text-xs text-muted-foreground'>
            {filteredCertificates.length} hasil
          </span>
        </div>

        {filteredCertificates.length === 0 && !loading ? (
          <p className='rounded-2xl border border-dashed border-border/80 py-8 text-center text-xs text-muted-foreground'>
            {searchQuery
              ? 'Tidak ada sertifikat yang cocok dengan pencarian.'
              : 'Belum ada sertifikat. Tambahkan di atas!'}
          </p>
        ) : (
          <>
            <div className='max-h-[540px] overflow-y-auto overscroll-contain rounded-2xl border border-border/50 bg-muted/15 p-2.5'>
              {groupByCompany ? (
                <div className='space-y-5'>
                  {Object.entries(groupedCertificates).map(
                    ([company, certs]) => (
                      <div key={company} className='space-y-2'>
                        <h5 className='px-1 text-sm font-semibold text-primary'>
                          {company} ({certs.length})
                        </h5>
                        <DndContext
                          sensors={sensors}
                          collisionDetection={closestCenter}
                          onDragEnd={handleDragEnd}
                        >
                          <SortableContext
                            items={certs.map(c => c.id)}
                            strategy={verticalListSortingStrategy}
                          >
                            <div className='space-y-2'>
                              {certs.map(cert => (
                                <SortableCertificateItem
                                  key={cert.id}
                                  certificate={cert}
                                  onEdit={handleEdit}
                                  onDelete={handleDelete}
                                  loading={loading}
                                />
                              ))}
                            </div>
                          </SortableContext>
                        </DndContext>
                      </div>
                    )
                  )}
                </div>
              ) : (
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={handleDragEnd}
                >
                  <SortableContext
                    items={paginatedCertificates.map(c => c.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    <div className='space-y-2'>
                      {paginatedCertificates.map(cert => (
                        <SortableCertificateItem
                          key={cert.id}
                          certificate={cert}
                          onEdit={handleEdit}
                          onDelete={handleDelete}
                          loading={loading}
                        />
                      ))}
                    </div>
                  </SortableContext>
                </DndContext>
              )}
            </div>

            <PaginationControls
              currentPage={page}
              totalItems={filteredCertificates.length}
              pageSize={pageSize}
              pageSizeOptions={[10, 20, 50]}
              allowShowAll
              itemLabel='sertifikat'
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
            />
          </>
        )}
      </div>
    </div>
  )
}
