import { useEffect, useRef, useState } from 'react'
import { ArrowUpDown, List, Map, SlidersHorizontal, X } from 'lucide-react'

import { AppLayout } from '@/application/core/root'
import { useFavorites } from '@/application/modules/favorites'
import { CatalogExplorer, HotelSearchBar, RoomsFilters, RoomsMap } from '@/application/modules/hotels'
import {
  searchRoomMap,
  searchRooms,
  type CatalogRoom,
  type CatalogSearchRequest,
  type RoomMapMarker,
  type RoomSearchInput
} from '@/application/modules/hotels/api'
import { cn } from '@/library/utils'
import {
  emptyRoomFilters,
  roomCategoryOptions,
  roomFiltersCount,
  roomFiltersParams,
  roomPropertyOptions,
  type RoomFiltersState
} from '@/application/modules/hotels/ui/rooms-filters'

type Sort = 'asc' | 'desc'

const PAGE_SIZE = 10
const initialSearch: RoomSearchInput = { guests: 2, maxPrice: 300000 }
const areaLabels: Record<string, string> = {
  lt18: 'до 18 м²',
  '18-24': '18–24 м²',
  '25-34': '25–34 м²',
  '35plus': 'от 35 м²'
}

export function AppScreen() {
  const [criteria, setCriteria] = useState<RoomSearchInput>(initialSearch)
  const [rooms, setRooms] = useState<CatalogRoom[]>([])
  const [markers, setMarkers] = useState<RoomMapMarker[]>([])
  const [filters, setFilters] = useState<RoomFiltersState>(emptyRoomFilters)
  const [total, setTotal] = useState(0)
  const [sort, setSort] = useState<Sort>('asc')
  const [hasSearched, setHasSearched] = useState(false)
  const [loading, setLoading] = useState(false)
  const [mapLoading, setMapLoading] = useState(false)
  const [page, setPage] = useState(1)
  const [error, setError] = useState('')
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)
  const [mobileView, setMobileView] = useState<'list' | 'map'>('list')
  const [wide, setWide] = useState(() => window.matchMedia('(min-width: 1280px)').matches)
  const { favoriteIds, toggleFavorite } = useFavorites()
  const requestId = useRef(0)
  const mapRequestId = useRef(0)

  useEffect(() => {
    void loadPage(initialSearch, emptyRoomFilters, 'asc', 1)
  }, [])

  useEffect(() => {
    const media = window.matchMedia('(min-width: 1280px)')
    const handleChange = () => setWide(media.matches)
    media.addEventListener('change', handleChange)
    return () => media.removeEventListener('change', handleChange)
  }, [])

  async function loadPage(input: RoomSearchInput, nextFilters: RoomFiltersState, nextSort: Sort, nextPage: number) {
    const currentRequest = ++requestId.current
    const currentMapRequest = ++mapRequestId.current
    const offset = (nextPage - 1) * PAGE_SIZE
    const searchInput = { ...input, ...roomFiltersParams(nextFilters) }
    setLoading(true)
    setMapLoading(true)
    setHasSearched(true)
    setError('')

    void searchRoomMap(searchInput)
      .then((items) => {
        if (currentMapRequest === mapRequestId.current) {
          setMarkers(items)
        }
      })
      .catch(() => {
        if (currentMapRequest === mapRequestId.current) {
          setMarkers([])
        }
      })
      .finally(() => {
        if (currentMapRequest === mapRequestId.current) {
          setMapLoading(false)
        }
      })

    try {
      const result = await searchRooms(searchInput, { limit: PAGE_SIZE, offset, sort: nextSort })
      if (currentRequest !== requestId.current) return
      setRooms(result.items)
      setTotal(result.total)
      setPage(nextPage)
    } catch (requestError) {
      if (currentRequest !== requestId.current) return
      setError(requestError instanceof Error ? requestError.message : 'Не удалось загрузить каталог.')
      setRooms([])
      setTotal(0)
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false)
      }
    }
  }

  function handleSearch(request: CatalogSearchRequest) {
    if (request.section !== 'rooms') {
      return
    }
    setCriteria(request.input)
    setSort('asc')
    void loadPage(request.input, filters, 'asc', 1)
  }

  function handleFiltersChange(nextFilters: RoomFiltersState) {
    setFilters(nextFilters)
    void loadPage(criteria, nextFilters, sort, 1)
  }

  function handleResetFilters() {
    setFilters(emptyRoomFilters)
    void loadPage(criteria, emptyRoomFilters, sort, 1)
  }

  function handleSortChange(nextSort: Sort) {
    setSort(nextSort)
    void loadPage(criteria, filters, nextSort, 1)
  }

  function handlePageChange(nextPage: number) {
    if (loading) return
    void loadPage(criteria, filters, sort, nextPage)
    document.getElementById('catalog-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function handleApplyFilters() {
    document.getElementById('catalog-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <AppLayout fullBleed>
      <section className='relative z-20 rounded-b-[2rem] bg-accent px-5 py-8 text-white sm:px-8 sm:py-10'>
        <div className='relative z-10 mx-auto w-full max-w-[1280px] px-3 sm:px-5'>
          <div className='mx-auto flex max-w-3xl flex-col items-center text-center'>
            <h1 className='text-[clamp(1.9rem,3.2vw,2.85rem)] font-medium leading-[0.98] tracking-[-0.065em] whitespace-nowrap max-md:whitespace-normal'>
              Найдите номер для следующей поездки
            </h1>
            <p className='mt-3 text-[clamp(.86rem,1.05vw,1rem)] leading-6 text-white/70'>
              Сравнивайте цены и отзывы, бронируйте за пару минут
            </p>
          </div>
          <div className='mt-6'>
            <HotelSearchBar key='rooms' section='rooms' onSearch={handleSearch} />
          </div>
        </div>
        <div className='pointer-events-none absolute inset-0 overflow-hidden rounded-b-[2rem]' aria-hidden='true'>
          <div className='absolute -right-20 -top-28 size-80 rounded-full border border-white/10' />
          <div className='absolute -bottom-40 left-1/3 size-96 rounded-full border border-white/10' />
        </div>
      </section>

      <div className='sticky top-[6.75rem] z-10 border-y border-line bg-paper px-3 py-2.5 min-[1024px]:hidden'>
        <div className='flex items-center gap-2'>
          <button
            type='button'
            onClick={() => setMobileFiltersOpen(true)}
            className='flex h-12 flex-1 items-center justify-between gap-2 rounded-xl border border-line bg-card px-3 text-sm font-medium text-ink shadow-[0_6px_18px_rgb(25_21_36_/_0.04)]'
            aria-expanded={mobileFiltersOpen}
          >
            <span className='flex items-center gap-2'>
              <SlidersHorizontal aria-hidden='true' className='size-4' />
              Фильтры
            </span>
            {roomFiltersCount(filters) > 0 && (
              <span className='flex min-w-5 items-center justify-center rounded-full bg-accent px-1.5 py-0.5 text-[10px] text-white'>
                {roomFiltersCount(filters)}
              </span>
            )}
          </button>

          <button
            type='button'
            onClick={() => handleSortChange(sort === 'asc' ? 'desc' : 'asc')}
            className='flex size-12 shrink-0 items-center justify-center rounded-xl border border-line bg-card text-muted transition-colors hover:text-ink'
            aria-label={sort === 'asc' ? 'Сначала дешёвые' : 'Сначала дорогие'}
            title={sort === 'asc' ? 'Сначала дешёвые' : 'Сначала дорогие'}
          >
            <ArrowUpDown aria-hidden='true' className='size-4' />
          </button>
        </div>

        <div className='mt-2 flex rounded-xl border border-line bg-card p-1'>
          <button
            type='button'
            onClick={() => setMobileView('list')}
            className={`flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-colors ${
              mobileView === 'list' ? 'bg-ink text-white' : 'text-muted'
            }`}
            aria-pressed={mobileView === 'list'}
          >
            <List aria-hidden='true' className='size-3.5' />
            Списком
          </button>
          <button
            type='button'
            onClick={() => setMobileView('map')}
            className={`flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-colors ${
              mobileView === 'map' ? 'bg-ink text-white' : 'text-muted'
            }`}
            aria-pressed={mobileView === 'map'}
          >
            <Map aria-hidden='true' className='size-3.5' />
            На карте
          </button>
        </div>
      </div>

      <div className='mt-4 w-full min-[1024px]:grid min-[1024px]:grid-cols-[300px_minmax(0,1fr)] min-[1024px]:gap-5'>
        <div className='rooms-filters-col px-3 sm:px-5 min-[1024px]:min-w-0'>
          <RoomsFilters
            filters={filters}
            loading={loading}
            open={mobileFiltersOpen}
            onChange={handleFiltersChange}
            onReset={handleResetFilters}
            onApply={handleApplyFilters}
            onClose={() => setMobileFiltersOpen(false)}
          />
        </div>

        <div
          className={cn(
            'rooms-results-col min-w-0 px-3 sm:px-5',
            !wide && mobileView === 'map' && 'rooms-results-col-map'
          )}
        >
          <div className='min-[1280px]:grid min-[1280px]:grid-cols-[minmax(0,1fr)_390px] min-[1280px]:gap-5'>
            <div className={cn('min-w-0', !wide && mobileView === 'map' && 'hidden min-[1280px]:block')}>
              {(() => {
                const chips: Array<{ key: string; label: string; next: RoomFiltersState }> = [
                  ...filters.categories.map((value) => ({
                    key: `category-${value}`,
                    label: roomCategoryOptions.find((option) => option.value === value)?.label ?? value,
                    next: { ...filters, categories: filters.categories.filter((item) => item !== value) }
                  })),
                  ...filters.stars.map((value) => ({
                    key: `star-${value}`,
                    label: `${value} ${value === 1 ? 'звезда' : value < 5 ? 'звезды' : 'звёзд'}`,
                    next: { ...filters, stars: filters.stars.filter((item) => item !== value) }
                  })),
                  ...filters.propertyTypes.map((value) => ({
                    key: `property-${value}`,
                    label: roomPropertyOptions.find((option) => option.value === value)?.label ?? value,
                    next: { ...filters, propertyTypes: filters.propertyTypes.filter((item) => item !== value) }
                  })),
                  ...(filters.area === 'any'
                    ? []
                    : [
                        {
                          key: 'area',
                          label: areaLabels[filters.area] ?? 'Площадь',
                          next: { ...filters, area: 'any' as const }
                        }
                      ])
                ]
                if (chips.length === 0) {
                  return null
                }
                return (
                  <div className='mb-2 flex flex-wrap items-center gap-2 px-1'>
                    <span className='text-[10px] font-semibold uppercase tracking-[0.12em] text-muted'>Выбрано</span>
                    {chips.map((chip) => (
                      <button
                        key={chip.key}
                        type='button'
                        onClick={() => handleFiltersChange(chip.next)}
                        className='group inline-flex h-8 items-center gap-1.5 rounded-full border border-accent/15 bg-accent-soft px-3 text-[11px] font-medium text-accent-deep transition-colors hover:border-accent/30 hover:bg-accent/10'
                      >
                        {chip.label}
                        <X
                          aria-hidden='true'
                          className='size-3 text-accent/60 transition-colors group-hover:text-accent'
                        />
                      </button>
                    ))}
                    <button
                      type='button'
                      onClick={handleResetFilters}
                      className='ml-1 text-[11px] font-medium text-muted underline decoration-line underline-offset-4 transition-colors hover:text-ink'
                    >
                      Сбросить
                    </button>
                  </div>
                )
              })()}
              <CatalogExplorer
                section='rooms'
                hotels={[]}
                rooms={rooms}
                total={total}
                loading={loading}
                error={error}
                hasSearched={hasSearched}
                sort={sort}
                onSortChange={handleSortChange}
                page={page}
                pageSize={PAGE_SIZE}
                onPageChange={handlePageChange}
                favorites={favoriteIds}
                onToggleFavorite={toggleFavorite}
                compactCards
              />
            </div>
            {(wide || mobileView === 'map') && <RoomsMap markers={markers} loading={mapLoading} mobile={!wide} />}
            {!wide && mobileView === 'map' && <div className='h-4' aria-hidden='true' />}
          </div>
        </div>
      </div>
    </AppLayout>
  )
}
