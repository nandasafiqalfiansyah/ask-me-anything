'use client'

import React from 'react'
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight
} from 'lucide-react'
import { Button } from '@/components/ui/button'

export type PaginationControlsProps = {
  currentPage: number
  totalItems: number
  pageSize: number
  pageSizeOptions?: number[]
  allowShowAll?: boolean
  itemLabel?: string
  onPageChange: (page: number) => void
  onPageSizeChange?: (size: number) => void
  className?: string
}

export default function PaginationControls({
  currentPage,
  totalItems,
  pageSize,
  pageSizeOptions = [10, 20, 50],
  allowShowAll = false,
  itemLabel = 'item',
  onPageChange,
  onPageSizeChange,
  className = ''
}: PaginationControlsProps) {
  if (totalItems === 0) return null

  const effectiveSize = pageSize <= 0 ? totalItems : pageSize
  const totalPages = Math.max(1, Math.ceil(totalItems / effectiveSize))
  const safePage = Math.min(Math.max(1, currentPage), totalPages)

  const startIndex = (safePage - 1) * effectiveSize + 1
  const endIndex = Math.min(safePage * effectiveSize, totalItems)

  // Build compact page number sequence with ellipsis
  const getPageNumbers = (): Array<number | 'ellipsis'> => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1)
    }

    const pages: Array<number | 'ellipsis'> = [1]
    if (safePage > 3) pages.push('ellipsis')

    const start = Math.max(2, safePage - 1)
    const end = Math.min(totalPages - 1, safePage + 1)
    for (let p = start; p <= end; p++) {
      pages.push(p)
    }

    if (safePage < totalPages - 2) pages.push('ellipsis')
    pages.push(totalPages)

    return pages
  }

  const pages = getPageNumbers()

  return (
    <div
      className={`flex flex-col gap-3 rounded-2xl border border-border/70 bg-card/60 px-3.5 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between ${className}`}
    >
      <div className='flex flex-wrap items-center justify-between gap-3 sm:justify-start'>
        <span className='text-muted-foreground'>
          Menampilkan{' '}
          <span className='font-semibold text-foreground'>
            {startIndex}–{endIndex}
          </span>{' '}
          dari{' '}
          <span className='font-semibold text-foreground'>{totalItems}</span>{' '}
          {itemLabel}
        </span>

        {onPageSizeChange && (
          <div className='flex items-center gap-1.5'>
            <span className='text-[0.7rem] text-muted-foreground'>Per halaman:</span>
            <select
              value={pageSize}
              onChange={e => {
                onPageSizeChange(Number(e.target.value))
                onPageChange(1)
              }}
              aria-label='Jumlah item per halaman'
              className='h-7 rounded-lg border border-border/80 bg-background px-2 text-xs font-medium text-foreground focus:outline-none focus:ring-1 focus:ring-primary'
            >
              {pageSizeOptions.map(opt => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
              {allowShowAll && <option value={0}>Semua (Virtual)</option>}
            </select>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className='flex items-center justify-center gap-1 sm:justify-end'>
          <Button
            type='button'
            size='icon'
            variant='ghost'
            disabled={safePage <= 1}
            onClick={() => onPageChange(1)}
            className='hidden h-7 w-7 rounded-lg sm:inline-flex'
            aria-label='Halaman pertama'
          >
            <ChevronsLeft className='h-3.5 w-3.5' />
          </Button>
          <Button
            type='button'
            size='icon'
            variant='outline'
            disabled={safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
            className='h-7 w-7 rounded-lg'
            aria-label='Halaman sebelumnya'
          >
            <ChevronLeft className='h-3.5 w-3.5' />
          </Button>

          <div className='flex items-center gap-1 px-1'>
            {pages.map((p, idx) =>
              p === 'ellipsis' ? (
                <span
                  key={`ellipsis-${idx}`}
                  className='px-1 text-muted-foreground'
                >
                  …
                </span>
              ) : (
                <Button
                  key={p}
                  type='button'
                  size='sm'
                  variant={p === safePage ? 'default' : 'ghost'}
                  onClick={() => onPageChange(p)}
                  className='h-7 min-w-[28px] rounded-lg px-2 text-xs font-medium'
                >
                  {p}
                </Button>
              )
            )}
          </div>

          <Button
            type='button'
            size='icon'
            variant='outline'
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
            className='h-7 w-7 rounded-lg'
            aria-label='Halaman berikutnya'
          >
            <ChevronRight className='h-3.5 w-3.5' />
          </Button>
          <Button
            type='button'
            size='icon'
            variant='ghost'
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(totalPages)}
            className='hidden h-7 w-7 rounded-lg sm:inline-flex'
            aria-label='Halaman terakhir'
          >
            <ChevronsRight className='h-3.5 w-3.5' />
          </Button>
        </div>
      )}
    </div>
  )
}
