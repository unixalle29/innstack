import { useEffect, useRef, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, Loader2, Search, SearchX } from 'lucide-react'

import { StatePanel } from '@/application/core/root'
import { Button } from '@/library/ui'
import { cn } from '@/library/utils'

import { getHotelById, searchRooms, type CatalogHotel, type CatalogRoom } from '../api'
import { CatalogCardSkeleton, HotelCard, RoomCard } from './catalog-cards'

type Section = 'hotels' | 'rooms'
type Sort = 'asc' | 'desc'

const sortOptions: Array<{ value: Sort; label: string }> = [
  { value: 'asc', label: 'Сначала дешевле' },
  { value: 'desc', label: 'Сначала дороже' }
]

type CatalogExplorerProps = {
  section: Section
  hotels: CatalogHotel[]
  rooms: CatalogRoom[]
  total: number
  loading: boolean
  error: string
  hasSearched: boolean
  sort: Sort
  onSortChange: (sort: Sort) => void
  page: number
  pageSize: number
  onPageChange: (page: number) => void
  favorites: Set<string>
  onToggleFavorite: (itemId: string) => void
  compactCards?: boolean
}

function paginationItems(page: number, totalPages: number): Array<number | 'ellipsis'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1)
  }

  const pages = [...new Set([1, totalPages, page - 1, page, page + 1])]
    .filter((item) => item >= 1 && item <= totalPages)
    .sort((first, second) => first - second)

  const result: Array<number | 'ellipsis'> = []
  let previous = 0
  for (const current of pages) {
    if (current - previous > 1) {
      result.push('ellipsis')
    }
    result.push(current)
    previous = current
  }
  return result
}

export function CatalogExplorer({
  section,
  hotels,
  rooms,
  total,
  loading,
  error,
  hasSearched,
  sort,
  onSortChange,
  page,
  pageSize,
  onPageChange,
  favorites,
  onToggleFavorite,
  compactCards = false
}: CatalogExplorerProps) {
  const isRooms = section === 'rooms'
  const [sortOpen, setSortOpen] = useState(false)
  const [hotelCache, setHotelCache] = useState<Record<string, CatalogHotel | null>>({})
  const [hotelPrices, setHotelPrices] = useState<Record<string, number | null>>({})
  const requestedHotels = useRef(new Set<string>())
  const requestedPrices = useRef(new Set<string>())
  const sortRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!sortOpen) {
      return
    }

    function handlePointerDown(event: PointerEvent) {
      if (sortRef.current && !sortRef.current.contains(event.target as Node)) {
        setSortOpen(false)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [sortOpen])

  useEffect(() => {
    if (!isRooms || rooms.length === 0) {
      return
    }

    const missing = [...new Set(rooms.map((room) => room.hotelId))].filter(
      (hotelId) => !requestedHotels.current.has(hotelId)
    )
    if (missing.length === 0) {
      return
    }

    missing.forEach((hotelId) => requestedHotels.current.add(hotelId))
    let active = true

    void Promise.all(
      missing.map(async (hotelId) => {
        try {
          return [hotelId, await getHotelById(hotelId)] as const
        } catch {
          return [hotelId, null] as const
        }
      })
    ).then((entries) => {
      if (active) {
        setHotelCache((current) => ({ ...current, ...Object.fromEntries(entries) }))
      }
    })

    return () => {
      active = false
    }
  }, [isRooms, rooms])

  useEffect(() => {
    if (isRooms || hotels.length === 0) {
      return
    }

    const missing = [...new Set(hotels.map((hotel) => hotel.id))].filter(
      (hotelId) => !requestedPrices.current.has(hotelId)
    )
    if (missing.length === 0) {
      return
    }

    missing.forEach((hotelId) => requestedPrices.current.add(hotelId))
    let active = true

    void Promise.all(
      missing.map(async (hotelId) => {
        try {
          const page = await searchRooms({ hotelId }, { limit: 1, offset: 0, sort: 'asc' })
          return [hotelId, page.items[0]?.price.amount ?? null] as const
        } catch {
          return [hotelId, null] as const
        }
      })
    ).then((entries) => {
      if (active) {
        setHotelPrices((current) => ({ ...current, ...Object.fromEntries(entries) }))
      }
    })

    return () => {
      active = false
    }
  }, [hotels, isRooms])

  const sortLabel = sortOptions.find((option) => option.value === sort)?.label ?? 'Сначала дешевле'
  const itemsCount = isRooms ? rooms.length : hotels.length
  const skeletonCount = 8
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1
  const end = Math.min(page * pageSize, total)
  const missingHotel = isRooms && rooms.length > 0 && rooms.some((room) => !(room.hotelId in hotelCache))

  return (
    <div id='catalog-results' className='mt-4 scroll-mt-6'>
      <div className='hidden flex-col gap-3 rounded-card border border-line bg-card px-4 py-3 min-[1024px]:flex sm:flex-row sm:items-center sm:justify-between'>
        <div>
          <p className='text-sm font-medium tracking-[-0.02em] text-ink'>{isRooms ? 'Номера' : 'Отели'}</p>
          <p className='mt-0.5 text-xs text-muted'>
            {loading
              ? 'Подбираем варианты…'
              : hasSearched
                ? `Найдено ${total.toLocaleString('ru-RU')}`
                : 'Заполните поиск и нажмите «Найти»'}
          </p>
        </div>

        {hasSearched && (
          <div ref={sortRef} className='relative shrink-0'>
            <button
              type='button'
              onClick={() => setSortOpen((current) => !current)}
              className='flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-line bg-card px-3 text-xs font-medium text-ink transition-colors hover:border-accent/30 sm:w-auto'
              aria-expanded={sortOpen}
            >
              {sortLabel}
              <ChevronDown
                aria-hidden='true'
                className={cn('size-3.5 text-muted transition-transform', sortOpen && 'rotate-180')}
              />
            </button>

            {sortOpen && (
              <div className='absolute right-0 top-full z-30 mt-2 w-full min-w-44 rounded-xl border border-line bg-card p-1 shadow-[0_18px_50px_rgb(25_21_36_/_0.14)]'>
                {sortOptions.map((option) => (
                  <button
                    key={option.value}
                    type='button'
                    onClick={() => {
                      onSortChange(option.value)
                      setSortOpen(false)
                    }}
                    className={cn(
                      'flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-xs transition-colors hover:bg-paper',
                      sort === option.value ? 'font-medium text-accent-deep' : 'text-ink'
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {!hasSearched ? (
        <StatePanel
          icon={Search}
          title={isRooms ? 'Здесь появятся номера' : 'Здесь появятся отели'}
          description='Задайте параметры поиска — и мы покажем подходящие варианты в этом окне.'
          action={
            <div className='flex flex-wrap justify-center gap-2 text-xs text-muted'>
              {(isRooms
                ? ['Выберите город', 'Укажите даты', 'Добавьте гостей']
                : ['Выберите город', 'Укажите тип размещения', 'Выберите звёздность']
              ).map((item) => (
                <span key={item} className='rounded-full border border-line bg-card px-3 py-1.5'>
                  {item}
                </span>
              ))}
            </div>
          }
          className='mt-4'
        />
      ) : loading ? (
        <div className='mt-4 grid gap-4'>
          {Array.from({ length: skeletonCount }, (_, index) => (
            <CatalogCardSkeleton key={index} variant={isRooms ? 'room' : 'hotel'} />
          ))}
        </div>
      ) : error ? (
        <StatePanel
          variant='error'
          title='Не удалось загрузить каталог'
          description={error}
          action={
            <Button type='button' variant='secondary' onClick={() => window.location.reload()}>
              Повторить
            </Button>
          }
          className='mt-4'
        />
      ) : itemsCount === 0 ? (
        <StatePanel
          icon={SearchX}
          title='Ничего не нашли'
          description='Попробуйте изменить город, цену или другие параметры поиска.'
          action={
            <Button
              type='button'
              variant='secondary'
              onClick={() =>
                document.getElementById('catalog-search')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
              }
            >
              Изменить параметры
            </Button>
          }
          className='mt-4'
        />
      ) : (
        <>
          <div className='mt-4 grid gap-4'>
            {isRooms
              ? rooms.map((room) => (
                  <RoomCard
                    key={room.id}
                    room={room}
                    hotel={hotelCache[room.hotelId] ?? null}
                    favorite={favorites.has(room.id)}
                    onToggleFavorite={onToggleFavorite}
                    compact={compactCards}
                  />
                ))
              : hotels.map((hotel) => <HotelCard key={hotel.id} hotel={hotel} priceFrom={hotelPrices[hotel.id]} />)}
          </div>

          {missingHotel && (
            <div className='mt-4 flex items-center justify-center gap-2 text-xs text-muted'>
              <Loader2 aria-hidden='true' className='size-4 animate-spin text-accent' />
              Подтягиваем отели…
            </div>
          )}

          <div className='mt-6 flex flex-col gap-3 rounded-card border border-line bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between'>
            <p className='text-center text-[11px] text-muted sm:text-left sm:text-xs'>
              Показано {start}–{end} из {total.toLocaleString('ru-RU')}
            </p>

            <div className='flex w-full items-center justify-center gap-1.5 sm:w-auto sm:justify-end'>
              <button
                type='button'
                onClick={() => onPageChange(page - 1)}
                disabled={page <= 1 || loading}
                aria-label='Предыдущая страница'
                className='flex size-8 shrink-0 items-center justify-center rounded-lg border border-ink bg-ink text-white transition-colors hover:border-accent-deep hover:bg-accent-deep disabled:cursor-not-allowed disabled:opacity-30 sm:size-9'
              >
                <ChevronLeft aria-hidden='true' className='size-4' />
              </button>

              <div className='flex items-center gap-0.5 sm:gap-1'>
                {paginationItems(page, totalPages).map((item, index) =>
                  item === 'ellipsis' ? (
                    <span key={`ellipsis-${index}`} className='px-1 text-xs text-muted'>
                      …
                    </span>
                  ) : (
                    <button
                      key={item}
                      type='button'
                      onClick={() => onPageChange(item)}
                      disabled={loading}
                      aria-current={item === page ? 'page' : undefined}
                      className={cn(
                        'flex size-8 items-center justify-center rounded-lg border text-[11px] font-medium transition-all sm:size-9 sm:text-xs',
                        item === page
                          ? 'border-accent bg-accent text-white shadow-[0_5px_14px_rgb(91_66_189_/_0.25)]'
                          : 'border-line bg-card text-muted hover:border-accent/30 hover:text-ink',
                        loading && 'cursor-not-allowed opacity-50'
                      )}
                    >
                      {item}
                    </button>
                  )
                )}
              </div>

              <button
                type='button'
                onClick={() => onPageChange(page + 1)}
                disabled={page >= totalPages || loading}
                aria-label='Следующая страница'
                className='flex size-8 shrink-0 items-center justify-center rounded-lg border border-ink bg-ink text-white transition-colors hover:border-accent-deep hover:bg-accent-deep disabled:cursor-not-allowed disabled:opacity-30 sm:size-9'
              >
                <ChevronRight aria-hidden='true' className='size-4' />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
