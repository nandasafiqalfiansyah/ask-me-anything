'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import PaginationControls from '@/components/ui/pagination-controls'

type PaginatedVirtualListProps<T> = {
  items: T[]
  getItemKey: (item: T, index: number) => string | number
  renderItem: (item: T, index: number) => React.ReactNode
  estimateSize?: number
  maxHeight?: number
  defaultPageSize?: number
  pageSizeOptions?: number[]
  itemLabel?: string
  gap?: number
  className?: string
}

export default function PaginatedVirtualList<T>({
  items,
  getItemKey,
  renderItem,
  estimateSize = 96,
  maxHeight = 560,
  defaultPageSize = 10,
  pageSizeOptions = [10, 20, 50],
  itemLabel = 'item',
  gap = 12,
  className = ''
}: PaginatedVirtualListProps<T>) {
  const scrollParentRef = useRef<HTMLDivElement | null>(null)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(defaultPageSize)

  const effectivePageSize = pageSize <= 0 ? Math.max(1, items.length) : pageSize
  const totalPages = Math.max(1, Math.ceil(items.length / effectivePageSize))

  // Keep page within valid range when filters/search reduce items
  useEffect(() => {
    if (page > totalPages) {
      setPage(1)
    }
  }, [page, totalPages])

  const visibleItems = useMemo(() => {
    if (pageSize <= 0) return items
    const safePage = Math.min(page, totalPages)
    const start = (safePage - 1) * pageSize
    return items.slice(start, start + pageSize)
  }, [items, page, pageSize, totalPages])

  const virtualizer = useVirtualizer({
    count: visibleItems.length,
    getScrollElement: () => scrollParentRef.current,
    estimateSize: () => estimateSize,
    overscan: 4,
    gap
  })

  // Scroll container back to top on page change
  const handlePageChange = (nextPage: number) => {
    setPage(nextPage)
    scrollParentRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Dynamically size container up to maxHeight so short lists don't leave huge empty gaps
  const totalVirtualHeight = virtualizer.getTotalSize()
  const containerHeight = Math.min(maxHeight, Math.max(120, totalVirtualHeight + 8))

  return (
    <div className={`space-y-3 ${className}`}>
      <div
        ref={scrollParentRef}
        style={{ maxHeight: `${maxHeight}px`, height: `${containerHeight}px` }}
        className='overflow-y-auto overscroll-contain rounded-2xl border border-border/50 bg-muted/15 p-2 pr-2.5'
      >
        <div
          style={{
            height: `${totalVirtualHeight}px`,
            width: '100%',
            position: 'relative'
          }}
        >
          {virtualizer.getVirtualItems().map(virtualRow => {
            const item = visibleItems[virtualRow.index]
            if (!item) return null
            const itemKey = getItemKey(item, virtualRow.index)

            return (
              <div
                key={itemKey}
                data-index={virtualRow.index}
                ref={virtualizer.measureElement}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  transform: `translateY(${virtualRow.start}px)`
                }}
              >
                {renderItem(item, virtualRow.index)}
              </div>
            )
          })}
        </div>
      </div>

      <PaginationControls
        currentPage={page}
        totalItems={items.length}
        pageSize={pageSize}
        pageSizeOptions={pageSizeOptions}
        allowShowAll
        itemLabel={itemLabel}
        onPageChange={handlePageChange}
        onPageSizeChange={nextSize => {
          setPageSize(nextSize)
          setPage(1)
          scrollParentRef.current?.scrollTo({ top: 0 })
        }}
      />
    </div>
  )
}
