import { useEffect, useRef, useState } from 'react'
import { ChevronDown, RotateCcw, SlidersHorizontal } from 'lucide-react'

import { cn } from '@/library/utils'

export type RoomAreaPreset = 'any' | 'lt18' | '18-24' | '25-34' | '35plus'

export type RoomFiltersState = {
  categories: string[]
  stars: number[]
  propertyTypes: string[]
  area: RoomAreaPreset
}

export const emptyRoomFilters: RoomFiltersState = {
  categories: [],
  stars: [],
  propertyTypes: [],
  area: 'any'
}

export const roomCategoryOptions = [
  { value: 'standard', label: 'Стандарт' },
  { value: 'comfort', label: 'Комфорт' },
  { value: 'suite', label: 'Люкс' },
  { value: 'family', label: 'Семейный' }
]

export const roomPropertyOptions = [
  { value: 'hotel', label: 'Отель' },
  { value: 'apartment', label: 'Апартаменты' },
  { value: 'guest_house', label: 'Гостевой дом' }
]

const areaOptions: Array<{ value: RoomAreaPreset; label: string }> = [
  { value: 'any', label: 'Любая' },
  { value: 'lt18', label: 'до 18 м²' },
  { value: '18-24', label: '18–24 м²' },
  { value: '25-34', label: '25–34 м²' },
  { value: '35plus', label: 'от 35 м²' }
]

export function roomFiltersParams(filters: RoomFiltersState) {
  const areaParams =
    filters.area === 'lt18'
      ? { maxArea: 18 }
      : filters.area === '18-24'
        ? { minArea: 18, maxArea: 24 }
        : filters.area === '25-34'
          ? { minArea: 25, maxArea: 34 }
          : filters.area === '35plus'
            ? { minArea: 35 }
            : {}

  return {
    categories: filters.categories,
    stars: filters.stars,
    propertyTypes: filters.propertyTypes,
    ...areaParams
  }
}

export function roomFiltersCount(filters: RoomFiltersState) {
  return (
    filters.categories.length + filters.stars.length + filters.propertyTypes.length + (filters.area === 'any' ? 0 : 1)
  )
}

export function RoomsFilters({
  filters,
  loading,
  open,
  onChange,
  onReset,
  onApply,
  onClose
}: {
  filters: RoomFiltersState
  loading: boolean
  open: boolean
  onChange: (filters: RoomFiltersState) => void
  onReset: () => void
  onApply: () => void
  onClose: () => void
}) {
  const [draft, setDraft] = useState(filters)
  const [rendered, setRendered] = useState(open)
  const [closing, setClosing] = useState(false)
  const [dragY, setDragY] = useState(0)
  const dragStart = useRef<number | null>(null)
  const count = roomFiltersCount(draft)

  useEffect(() => {
    setDraft(filters)
  }, [filters])

  useEffect(() => {
    if (open) {
      setRendered(true)
      setClosing(false)
      setDragY(0)
      return
    }

    if (!rendered) {
      return
    }

    setClosing(true)
    const timer = window.setTimeout(() => {
      setRendered(false)
      setClosing(false)
    }, 280)

    return () => window.clearTimeout(timer)
  }, [open, rendered])

  useEffect(() => {
    if (!rendered) {
      return
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [rendered])

  function handleTouchStart(event: React.TouchEvent<HTMLDivElement>) {
    if (event.touches.length !== 1) {
      return
    }
    dragStart.current = event.touches[0].clientY
    setDragY(0)
  }

  function handleTouchMove(event: React.TouchEvent<HTMLDivElement>) {
    if (dragStart.current === null || event.touches.length !== 1) {
      return
    }
    const delta = event.touches[0].clientY - dragStart.current
    setDragY(Math.max(0, Math.min(delta, 150)))
  }

  function handleTouchEnd() {
    dragStart.current = null
    if (dragY > 90) {
      setDragY(0)
      onClose()
      return
    }
    setDragY(0)
  }

  function toggleList(key: 'categories' | 'propertyTypes', value: string) {
    const current = draft[key]
    setDraft({
      ...draft,
      [key]: current.includes(value) ? current.filter((item) => item !== value) : [...current, value]
    })
  }

  function toggleStar(value: number) {
    setDraft({
      ...draft,
      stars: draft.stars.includes(value) ? draft.stars.filter((item) => item !== value) : [...draft.stars, value]
    })
  }

  return (
    <>
      {rendered && (
        <button
          type='button'
          className={`filters-backdrop fixed inset-0 z-40 bg-ink/40 backdrop-blur-[2px] min-[1024px]:hidden ${
            closing ? 'is-closing' : ''
          }`}
          onClick={onClose}
          aria-label='Закрыть фильтры'
        />
      )}

      <aside
        className={cn(
          'filters-sheet min-w-0 min-[1024px]:sticky min-[1024px]:top-[5.5rem] min-[1024px]:block min-[1024px]:h-[calc(100vh-5.5rem)]',
          rendered ? (closing ? 'is-closing' : 'is-open') : 'hidden min-[1024px]:block'
        )}
        style={dragY > 0 ? { transform: `translateY(${dragY}px)`, transition: 'none' } : undefined}
      >
        <div className='flex max-h-[calc(100vh-7rem)] flex-col overflow-hidden rounded-[1.5rem] border border-line bg-card shadow-[0_18px_55px_rgb(25_21_36_/_0.08)] min-[1024px]:max-h-none min-[1024px]:h-full min-[1024px]:rounded-l-none min-[1024px]:border-l-0'>
          <div
            className='mx-auto mt-2 flex h-6 w-full shrink-0 cursor-grab touch-none items-center justify-center active:cursor-grabbing min-[1024px]:hidden'
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={handleTouchEnd}
          >
            <span className='h-1.5 w-11 rounded-full bg-line' />
          </div>
          <div
            className='flex touch-none items-center justify-between gap-3 border-b border-line bg-gradient-to-b from-[#f8f5ff] to-card px-5 py-4'
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={handleTouchEnd}
          >
            <div className='flex min-w-0 items-center gap-3'>
              <span className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-deep'>
                <SlidersHorizontal aria-hidden='true' className='size-5' />
              </span>
              <div className='min-w-0'>
                <div className='flex items-center gap-2'>
                  <p className='text-[17px] font-semibold leading-tight tracking-[-0.03em] text-ink'>Фильтры</p>
                  {count > 0 && (
                    <span className='flex min-w-5 items-center justify-center rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-semibold text-white'>
                      {count}
                    </span>
                  )}
                </div>
                <p className='mt-0.5 text-[11px] text-muted'>Подберите номер</p>
              </div>
            </div>
          </div>

          <div className='min-h-0 flex-1 overflow-y-auto [scrollbar-color:var(--color-line)_transparent] [scrollbar-width:thin]'>
            <section className='border-t border-line px-5 py-4 first:border-t-0'>
              <div className='flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted'>
                <span>Тип номера</span>
                <ChevronDown aria-hidden='true' className='size-3.5' />
              </div>
              <div className='mt-2 flex flex-col gap-1'>
                {roomCategoryOptions.map((option) => (
                  <label
                    key={option.value}
                    className='-mx-2 flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-[13px] text-ink transition-colors hover:bg-paper'
                  >
                    <input
                      type='checkbox'
                      checked={draft.categories.includes(option.value)}
                      onChange={() => toggleList('categories', option.value)}
                      className='filter-check'
                    />
                    {option.label}
                  </label>
                ))}
              </div>
            </section>

            <section className='border-t border-line px-5 py-4'>
              <div className='flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted'>
                <span>Звёздность отеля</span>
                <ChevronDown aria-hidden='true' className='size-3.5' />
              </div>
              <div className='mt-2 flex flex-col gap-1'>
                {[5, 4, 3, 2, 1].map((star) => (
                  <label
                    key={star}
                    className='-mx-2 flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-[13px] text-ink transition-colors hover:bg-paper'
                  >
                    <input
                      type='checkbox'
                      checked={draft.stars.includes(star)}
                      onChange={() => toggleStar(star)}
                      className='filter-check'
                    />
                    {star} {star === 1 ? 'звезда' : star < 5 ? 'звезды' : 'звёзд'}
                  </label>
                ))}
              </div>
            </section>

            <section className='border-t border-line px-5 py-4'>
              <div className='flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted'>
                <span>Тип размещения</span>
                <ChevronDown aria-hidden='true' className='size-3.5' />
              </div>
              <div className='mt-2 flex flex-col gap-1'>
                {roomPropertyOptions.map((option) => (
                  <label
                    key={option.value}
                    className='-mx-2 flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-[13px] text-ink transition-colors hover:bg-paper'
                  >
                    <input
                      type='checkbox'
                      checked={draft.propertyTypes.includes(option.value)}
                      onChange={() => toggleList('propertyTypes', option.value)}
                      className='filter-check'
                    />
                    {option.label}
                  </label>
                ))}
              </div>
            </section>

            <section className='border-t border-line px-5 py-4'>
              <div className='text-[11px] font-semibold uppercase tracking-[0.12em] text-muted'>Площадь</div>
              <div className='mt-2 grid grid-cols-2 gap-2'>
                {areaOptions.map((option) => (
                  <button
                    key={option.value}
                    type='button'
                    onClick={() => setDraft({ ...draft, area: option.value })}
                    className={cn(
                      'h-9 rounded-lg border px-2 text-[11px] font-medium transition-colors',
                      draft.area === option.value
                        ? 'border-accent bg-accent text-white'
                        : 'border-line bg-card text-muted hover:border-accent/30 hover:text-ink'
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </section>
          </div>

          <div className='border-t border-line bg-card p-4'>
            <button
              type='button'
              onClick={() => {
                onClose()
                onChange(draft)
                onApply()
              }}
              disabled={loading}
              className='btn btn-primary h-12 w-full text-sm disabled:cursor-wait disabled:opacity-70'
            >
              {loading ? 'Загружаем…' : 'Показать результаты'}
            </button>
            <button
              type='button'
              onClick={() => {
                setDraft(emptyRoomFilters)
                onReset()
              }}
              className='mt-3 flex w-full items-center justify-center gap-1.5 text-[11px] font-medium text-muted min-[1024px]:hidden'
            >
              <RotateCcw aria-hidden='true' className='size-3.5' />
              Сбросить все фильтры
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}
