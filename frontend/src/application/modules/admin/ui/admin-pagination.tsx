import { ChevronLeft, ChevronRight } from 'lucide-react'

import { cn } from '@/library/utils'

export function AdminPagination({
  page,
  pageCount,
  pageStart,
  pageEnd,
  total,
  pageSize = 20,
  onPageChange,
  ariaLabel = 'Пагинация',
  className
}: {
  page: number
  pageCount: number
  pageStart: number
  pageEnd: number
  total: number
  pageSize?: number
  onPageChange: (page: number) => void
  ariaLabel?: string
  className?: string
}) {
  const pages = paginationItems(page, pageCount)

  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-2 px-4 py-3', className)}>
      <p className='text-[10px] text-muted'>Показано {pageStart + 1}–{pageEnd} из {total}<span className='hidden sm:inline'> · по {pageSize}</span></p>
      <nav className='flex shrink-0 items-center gap-1' aria-label={ariaLabel}>
        <button
          type='button'
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page === 1}
          className='flex size-8 items-center justify-center rounded-lg border border-line bg-card text-muted transition-colors hover:border-ink/25 hover:text-ink disabled:cursor-not-allowed disabled:opacity-35'
          aria-label='Предыдущая страница'
        >
          <ChevronLeft aria-hidden='true' className='size-4' />
        </button>
        <div className='hidden items-center gap-1 sm:flex'>
          {pages.map((item, index) =>
            item === 'ellipsis' ? (
              <span key={`ellipsis-${index}`} className='flex size-8 items-center justify-center text-[11px] text-muted'>…</span>
            ) : (
              <button
                key={item}
                type='button'
                onClick={() => onPageChange(item)}
                aria-current={item === page ? 'page' : undefined}
                className={cn(
                  'flex size-8 items-center justify-center rounded-lg text-[11px] font-medium transition-colors',
                  item === page ? 'bg-ink text-white' : 'text-muted hover:bg-paper hover:text-ink'
                )}
              >
                {item}
              </button>
            )
          )}
        </div>
        <span className='px-2 text-[10px] tabular-nums text-muted sm:hidden'>{page} / {pageCount}</span>
        <button
          type='button'
          onClick={() => onPageChange(Math.min(pageCount, page + 1))}
          disabled={page === pageCount}
          className='flex size-8 items-center justify-center rounded-lg border border-line bg-card text-muted transition-colors hover:border-ink/25 hover:text-ink disabled:cursor-not-allowed disabled:opacity-35'
          aria-label='Следующая страница'
        >
          <ChevronRight aria-hidden='true' className='size-4' />
        </button>
      </nav>
    </div>
  )
}

function paginationItems(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1)
  const selected = Array.from(new Set([1, total, current - 1, current, current + 1]))
    .filter((value) => value > 0 && value <= total)
    .sort((a, b) => a - b)
  const result: Array<number | 'ellipsis'> = []
  selected.forEach((value, index) => {
    if (index > 0 && value - selected[index - 1] > 1) result.push('ellipsis')
    result.push(value)
  })
  return result
}
