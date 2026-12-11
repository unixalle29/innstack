import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Heart,
  Loader2,
  MapPin,
  Maximize2,
  MessageSquare,
  Navigation,
  Star,
  Users
} from 'lucide-react'
import { Link, useParams } from 'react-router-dom'

import { routes } from '@/application/core/config'
import { ReviewsSection, useReviewSummary, type ReviewRatingSummary } from '@/application/modules/reviews'
import { AppLayout, StatePanel } from '@/application/core/root'
import { loadOccupiedRoomIds } from '@/application/modules/bookings/api'
import { useFavorites } from '@/application/modules/favorites'
import { Button } from '@/library/ui'
import { cn } from '@/library/utils'

import { getHotelById, searchRooms, type CatalogHotel, type CatalogRoom } from '../api'
import { DateRangePicker, DropdownPicker, toDateParam } from '../ui/hotel-search'
import { PhotoMosaic, PhotoStrip, useCatalogImages } from '../ui/catalog-images'
import {
  priceLabel,
  propertyTypeLabels,
  ratingBarTone,
  ratingTextTone,
  reviewsLabel,
  roomCategoryLabels
} from '../ui/catalog-cards'

const roomGuestLabels = ['1 гость', '2 гостя', '3 гостя', '4 гостя', '5 гостей']

type HotelFilter = {
  checkIn: string
  checkOut: string
  guests: number
}

function Stars({ count }: { count: number }) {
  return (
    <div className='flex items-center gap-1 text-amber-500' aria-label={`${count} звезды`}>
      {Array.from({ length: 5 }).map((_, index) => (
        <Star
          key={index}
          aria-hidden='true'
          className={cn('size-4', index < count ? 'fill-current' : 'fill-transparent text-line')}
          strokeWidth={1.6}
        />
      ))}
    </div>
  )
}

function HotelGallery({ hotel }: { hotel: CatalogHotel }) {
  const { images } = useCatalogImages('hotel', hotel.id, 5)

  return <PhotoMosaic images={images} alt={hotel.details.name} priority className='sm:h-[28rem]' />
}

function DescriptionBlock({ hotel }: { hotel: CatalogHotel }) {
  const [expanded, setExpanded] = useState(false)
  const propertyType = propertyTypeLabels[hotel.classification.propertyType] ?? hotel.classification.propertyType
  const isLong = hotel.details.description.trim().length > 180

  return (
    <section>
      <div className='flex items-end justify-between gap-3'>
        <h2 className='text-lg font-medium tracking-[-0.035em] text-ink'>Об отеле</h2>
        <span className='text-[10px] font-semibold uppercase tracking-[0.14em] text-muted'>{propertyType}</span>
      </div>
      <p className={cn('mt-3 whitespace-pre-line text-sm leading-7 text-muted', isLong && !expanded && 'line-clamp-3')}>
        {hotel.details.description}
      </p>
      {isLong && (
        <button
          type='button'
          onClick={() => setExpanded((current) => !current)}
          className='mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-accent-deep transition-colors hover:text-accent'
        >
          {expanded ? 'Свернуть' : 'Развернуть'}
          {expanded ? (
            <ChevronUp aria-hidden='true' className='size-3.5' />
          ) : (
            <ChevronDown aria-hidden='true' className='size-3.5' />
          )}
        </button>
      )}
    </section>
  )
}

function PriceRange({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const progress = ((value - 1000) / (300000 - 1000)) * 100

  return (
    <div className='flex flex-col gap-3 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between'>
      <div>
        <p className='text-[10px] font-semibold uppercase tracking-[0.14em] text-muted'>Бюджет за ночь</p>
        <p className='mt-1 text-xl font-medium tracking-[-0.04em] text-ink'>до {value.toLocaleString('ru-RU')} ₽</p>
      </div>
      <div className='flex items-center gap-3 sm:w-[22rem]'>
        <span className='text-[10px] text-muted'>1 000</span>
        <input
          type='range'
          min={1000}
          max={300000}
          step={1000}
          value={value}
          onChange={(event) => onChange(Number(event.target.value))}
          aria-label='Максимальная цена за ночь'
          className='price-range min-w-0 flex-1'
          style={{ '--price-progress': `${progress}%` } as React.CSSProperties}
        />
        <span className='text-[10px] text-muted'>300 000</span>
      </div>
    </div>
  )
}

function RoomVisuals({ room, images }: { room: CatalogRoom; images: string[] }) {
  return <PhotoStrip images={images} alt={room.details.name} />
}

function HotelRoomCard({
  room,
  hotel,
  favorite,
  onToggleFavorite
}: {
  room: CatalogRoom
  hotel: CatalogHotel
  favorite: boolean
  onToggleFavorite: () => void
}) {
  const { images: roomImages } = useCatalogImages('room', room.id, 4)
  const { summary } = useReviewSummary('room', room.id)
  const rating = summary?.average ?? 0
  const reviews = summary?.total ?? 0
  const category = roomCategoryLabels[room.specification.category] ?? room.specification.category

  return (
    <article className='rounded-2xl border border-line bg-card p-3 transition-shadow duration-200 hover:shadow-[0_14px_35px_rgb(25_21_36_/_0.06)] sm:p-4'>
      <div className='relative'>
        <RoomVisuals room={room} images={roomImages} />
        <button
          type='button'
          aria-pressed={favorite}
          onClick={onToggleFavorite}
          className={cn(
            'absolute right-2 top-2 z-10 inline-flex h-9 items-center gap-1.5 rounded-full border px-2.5 text-[10px] font-medium shadow-[0_8px_24px_rgb(25_21_36_/_0.16)] transition-all duration-200 active:scale-95',
            favorite
              ? 'border-rose-300 bg-rose-500 text-white hover:bg-rose-600'
              : 'border-white/60 bg-white/95 text-ink hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600'
          )}
        >
          <Heart aria-hidden='true' className={cn('size-3.5', favorite && 'fill-current')} />
          {favorite ? 'В избранном' : 'В избранное'}
        </button>
      </div>
      <div className='mt-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between'>
        <div className='min-w-0'>
          <p className='text-[10px] font-semibold uppercase tracking-[0.14em] text-accent-deep'>
            {category} · {hotel.address.city}
          </p>
          <h3 className='mt-1.5 text-xl font-medium tracking-[-0.04em] text-ink'>{room.details.name}</h3>
          <p className='mt-1.5 line-clamp-2 max-w-[55ch] text-sm leading-6 text-muted'>{room.details.description}</p>
          <div className='mt-3 flex flex-wrap gap-2'>
            <span className='inline-flex items-center gap-1.5 rounded-lg bg-paper/75 px-2.5 py-1.5 text-[11px] font-medium text-muted'>
              <Users aria-hidden='true' className='size-3.5 text-accent' />
              {room.specification.capacity} гостя
            </span>
            <span className='inline-flex items-center gap-1.5 rounded-lg bg-paper/75 px-2.5 py-1.5 text-[11px] font-medium text-muted'>
              <Maximize2 aria-hidden='true' className='size-3.5 text-accent' />
              {room.specification.area} м²
            </span>
          </div>
        </div>
        <div className='flex shrink-0 items-end justify-between gap-5 border-t border-line pt-3 sm:block sm:border-t-0 sm:pt-0 sm:text-right'>
          <div>
            <p className='text-[10px] font-semibold uppercase tracking-[0.12em] text-muted'>За ночь</p>
            <p className='mt-1 text-xl font-medium tracking-[-0.045em] text-ink'>{priceLabel(room.price.amount)}</p>
          </div>
          <div className='sm:mt-4'>
            <div className='flex items-center justify-end gap-1.5'>
              <span
                className={cn('text-2xl font-semibold leading-none tracking-[-0.06em]', ratingTextTone(Number(rating)))}
              >
                {rating}
              </span>
              <span className='pb-0.5 text-[10px] font-medium text-muted'>/ 10</span>
            </div>
            <p className='mt-1 flex items-center justify-end gap-1 text-[10px] text-muted'>
              <MessageSquare aria-hidden='true' className='size-3' />
              {reviewsLabel(reviews)}
            </p>
          </div>
        </div>
      </div>

      <div className='mt-4 flex flex-col gap-2 border-t border-line pt-3 sm:flex-row sm:items-center sm:justify-between'>
        <p className='text-[10px] leading-4 text-muted'>Доступность и цену проверим при бронировании</p>
        <Button asChild variant='primary' size='sm' className='group h-10 w-full rounded-xl px-4 text-[11px] sm:w-auto'>
          <Link to={`${routes.room.root}/${room.id}`} viewTransition>
            Смотреть номер
            <ArrowRight
              aria-hidden='true'
              className='size-3.5 transition-transform duration-200 group-hover:translate-x-0.5'
            />
          </Link>
        </Button>
      </div>
    </article>
  )
}

export function HotelMap({ hotel, priceFrom }: { hotel: CatalogHotel; priceFrom: number | null }) {
  const routeUrl = `https://yandex.ru/maps/?rtext=~${hotel.address.latitude},${hotel.address.longitude}&rtt=auto`
  const staticMapUrl = `https://static-maps.yandex.ru/1.x/?ll=${hotel.address.longitude},${hotel.address.latitude}&z=15&l=map&size=650,450&pt=${hotel.address.longitude},${hotel.address.latitude},pm2rdm`
  const mapLines = [
    'linear-gradient(28deg, transparent 46.8%, rgba(255,255,255,0.8) 47%, rgba(255,255,255,0.8) 49%, transparent 49.2%)',
    'linear-gradient(102deg, transparent 45%, rgba(255,255,255,0.72) 45.2%, rgba(255,255,255,0.72) 46%, transparent 46.2%)',
    'linear-gradient(148deg, transparent 60%, rgba(255,255,255,0.56) 60.2%, rgba(255,255,255,0.56) 61%, transparent 61.2%)',
    'linear-gradient(76deg, transparent 27%, rgba(224,234,220,0.9) 27.2%, rgba(224,234,220,0.9) 29%, transparent 29.2%)'
  ].join(',')

  return (
    <section className='overflow-hidden rounded-card border border-line bg-card'>
      <div className='relative h-64 overflow-hidden sm:h-72'>
        <div className='absolute inset-0 bg-[#e9eee4]' style={{ backgroundImage: mapLines }} />
        <span className='absolute -left-20 top-16 h-44 w-[145%] -rotate-[8deg] rounded-[50%] border-[12px] border-[#c8dce1]/70' />
        <span className='absolute left-[18%] top-[24%] h-16 w-24 rounded-sm bg-[#d7dfcf]' />
        <span className='absolute right-[8%] top-[12%] h-20 w-28 rotate-6 rounded-sm bg-[#d6dec8]' />
        <span className='absolute bottom-[10%] left-[38%] h-28 w-24 -rotate-6 rounded-sm bg-[#d9e1d2]' />
        <span className='absolute left-[52%] top-[46%] size-3 rounded-full bg-accent shadow-[0_0_0_8px_rgb(91_66_189_/_0.14)]' />
        <span className='absolute left-[48%] top-[58%] size-1.5 rounded-full bg-ink/25' />
        <span className='absolute right-[22%] top-[27%] size-1.5 rounded-full bg-ink/20' />
        <span className='absolute left-[24%] top-[55%] rotate-[-8deg] text-[8px] font-medium uppercase tracking-[0.08em] text-ink/35'>
          {hotel.address.street}
        </span>

        <img
          src={staticMapUrl}
          alt='Карта расположения отеля'
          className='absolute inset-0 h-full w-full object-cover opacity-90'
          onError={(event) => {
            event.currentTarget.style.display = 'none'
          }}
        />
        <span className='pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/15 via-transparent to-white/10' />

        <div className='absolute left-3 top-3 rounded-xl border border-white/70 bg-white/90 px-3 py-2 shadow-[0_8px_20px_rgb(25_21_36_/_0.12)] backdrop-blur'>
          <p className='text-[9px] font-semibold uppercase tracking-[0.12em] text-muted'>Номер от</p>
          <p className='mt-0.5 text-sm font-medium text-ink'>{priceFrom ? priceLabel(priceFrom) : '—'}</p>
        </div>

        <a
          href={routeUrl}
          target='_blank'
          rel='noreferrer'
          className='absolute right-3 top-3 inline-flex h-10 items-center gap-2 rounded-xl border border-white/70 bg-ink px-3 text-[11px] font-medium text-white shadow-[0_8px_20px_rgb(25_21_36_/_0.16)] transition-colors hover:bg-ink-soft'
        >
          <Navigation aria-hidden='true' className='size-3.5' />
          Маршрут
        </a>

        <div className='absolute bottom-3 left-3 flex items-center gap-2 rounded-lg bg-white/90 px-2.5 py-1.5 text-[9px] font-medium text-ink shadow-sm backdrop-blur'>
          <span className='size-1.5 rounded-full bg-accent' />
          {hotel.address.city}
        </div>
        <span className='absolute bottom-3 right-3 text-[9px] font-medium tracking-[0.02em] text-ink/40'>
          Яндекс Карты
        </span>
      </div>

      <div className='border-t border-line bg-card p-4'>
        <p className='flex items-start gap-2 text-xs leading-5 text-muted'>
          <MapPin aria-hidden='true' className='mt-0.5 size-4 shrink-0 text-accent' />
          <span>
            {hotel.address.city}, {hotel.address.street}, {hotel.address.building}
          </span>
        </p>
      </div>
    </section>
  )
}

function FilterBlock({
  filter,
  loading,
  onChange,
  onApply
}: {
  filter: HotelFilter
  loading: boolean
  onChange: (filter: HotelFilter) => void
  onApply: () => void
}) {
  return (
    <div className='rounded-card border border-line bg-card p-4'>
      <div className='flex items-start justify-between gap-3'>
        <div>
          <h3 className='text-sm font-medium text-ink'>Подобрать номер</h3>
          <p className='mt-1 text-[10px] leading-4 text-muted'>Свободные варианты на ваши даты</p>
        </div>
        <CalendarDays aria-hidden='true' className='mt-0.5 size-4 text-accent' />
      </div>

      <div className='mt-4'>
        <DateRangePicker
          onChange={(checkIn, checkOut) =>
            onChange({
              ...filter,
              checkIn: toDateParam(checkIn) ?? '',
              checkOut: toDateParam(checkOut) ?? ''
            })
          }
        />
      </div>

      <div className='mt-3'>
        <DropdownPicker
          key='guests'
          label='Гости'
          icon={Users}
          options={roomGuestLabels}
          initialValue={`${filter.guests} ${filter.guests === 1 ? 'гость' : filter.guests < 5 ? 'гостя' : 'гостей'}`}
          onChange={(value) => onChange({ ...filter, guests: Number.parseInt(value, 10) })}
        />
      </div>

      <Button type='button' onClick={onApply} disabled={loading} className='mt-4 h-11 w-full text-xs'>
        {loading ? (
          <>
            <Loader2 aria-hidden='true' className='size-4 animate-spin' />
            Проверяем
          </>
        ) : (
          'Показать номера'
        )}
      </Button>
    </div>
  )
}

function HotelPageSkeleton() {
  return (
    <div className='animate-pulse overflow-hidden rounded-[2rem] border border-line bg-card'>
      <div className='h-40 border-b border-line bg-paper-deep/40' />
      <div className='grid gap-6 p-6 lg:grid-cols-[2fr_1fr]'>
        <div className='space-y-4'>
          <div className='h-72 rounded-2xl bg-paper-deep/45' />
          <div className='h-5 w-1/3 rounded-md bg-paper-deep/45' />
          <div className='h-3 w-full rounded-md bg-paper-deep/35' />
          <div className='h-3 w-4/5 rounded-md bg-paper-deep/35' />
        </div>
        <div className='h-80 rounded-2xl bg-paper-deep/40' />
      </div>
    </div>
  )
}

export function HotelScreen() {
  const { hotelId } = useParams()
  const { favoriteIds, toggleFavorite } = useFavorites()
  const [hotel, setHotel] = useState<CatalogHotel | null>(null)
  const [rooms, setRooms] = useState<CatalogRoom[]>([])
  const [hotelLoading, setHotelLoading] = useState(true)
  const [roomsLoading, setRoomsLoading] = useState(true)
  const [roomsLoadingMore, setRoomsLoadingMore] = useState(false)
  const [roomsTotal, setRoomsTotal] = useState(0)
  const [loadError, setLoadError] = useState('')
  const [roomsError, setRoomsError] = useState('')
  const [reviewSummary, setReviewSummary] = useState<ReviewRatingSummary>({ average: 0, total: 0 })
  const [filter, setFilter] = useState<HotelFilter>({ checkIn: '', checkOut: '', guests: 2 })
  const [roomBudget, setRoomBudget] = useState(300000)
  const roomRequestId = useRef(0)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [hotelId])

  useEffect(() => {
    if (!hotelId) {
      setLoadError('Отель не найден.')
      setHotelLoading(false)
      setRoomsLoading(false)
      return
    }

    let active = true
    setHotelLoading(true)
    setRoomsLoading(true)
    setLoadError('')
    setRoomsError('')
    setRooms([])
    setHotel(null)

    void getHotelById(hotelId)
      .then((item) => {
        if (active) {
          setHotel(item)
        }
      })
      .catch((error) => {
        if (active) {
          setLoadError(error instanceof Error ? error.message : 'Не удалось загрузить отель.')
        }
      })
      .finally(() => {
        if (active) {
          setHotelLoading(false)
        }
      })

    const currentRequest = ++roomRequestId.current
    void searchRooms({ hotelId, guests: 2, maxPrice: 300000 }, { limit: 5, offset: 0, sort: 'asc' })
      .then((page) => {
        if (active && currentRequest === roomRequestId.current) {
          setRooms(page.items)
          setRoomsTotal(page.total)
        }
      })
      .catch((error) => {
        if (active && currentRequest === roomRequestId.current) {
          setRoomsError(error instanceof Error ? error.message : 'Не удалось загрузить номера.')
        }
      })
      .finally(() => {
        if (active && currentRequest === roomRequestId.current) {
          setRoomsLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [hotelId])

  async function applyFilters() {
    if (!hotelId || !hotel) {
      return
    }

    if (filter.checkIn && filter.checkOut && filter.checkIn >= filter.checkOut) {
      setRoomsError('Дата выезда должна быть позже даты заезда.')
      return
    }

    const currentRequest = ++roomRequestId.current
    setRoomsLoading(true)
    setRoomsError('')

    try {
      const excludedRoomIds =
        filter.checkIn && filter.checkOut ? await loadOccupiedRoomIds(filter.checkIn, filter.checkOut) : []
      const page = await searchRooms(
        {
          hotelId,
          guests: filter.guests,
          maxPrice: roomBudget,
          excludedRoomIds
        },
        { limit: 5, offset: 0, sort: 'asc' }
      )

      if (currentRequest === roomRequestId.current) {
        setRooms(page.items)
        setRoomsTotal(page.total)
      }
    } catch (error) {
      if (currentRequest === roomRequestId.current) {
        setRoomsError(error instanceof Error ? error.message : 'Не удалось загрузить номера.')
      }
    } finally {
      if (currentRequest === roomRequestId.current) {
        setRoomsLoading(false)
      }
    }
  }

  async function showMoreRooms() {
    if (!hotelId || roomsLoadingMore || rooms.length >= roomsTotal) {
      return
    }

    setRoomsLoadingMore(true)
    try {
      const excludedRoomIds =
        filter.checkIn && filter.checkOut ? await loadOccupiedRoomIds(filter.checkIn, filter.checkOut) : []
      const page = await searchRooms(
        {
          hotelId,
          guests: filter.guests,
          maxPrice: roomBudget,
          excludedRoomIds
        },
        { limit: Math.max(1, Math.min(100, roomsTotal - rooms.length)), offset: rooms.length, sort: 'asc' }
      )
      setRooms((current) => [...current, ...page.items])
      setRoomsTotal(page.total)
    } catch (error) {
      setRoomsError(error instanceof Error ? error.message : 'Не удалось загрузить номера.')
    } finally {
      setRoomsLoadingMore(false)
    }
  }

  if (hotelLoading) {
    return (
      <AppLayout>
        <HotelPageSkeleton />
      </AppLayout>
    )
  }

  if (!hotel || loadError) {
    return (
      <AppLayout>
        <StatePanel
          variant='error'
          title='Не удалось открыть отель'
          description={loadError || 'Отель не найден.'}
          action={
            <Button asChild>
              <Link to={routes.rooms.root}>Вернуться к номерам</Link>
            </Button>
          }
        />
      </AppLayout>
    )
  }

  const rating = reviewSummary.average
  const reviews = reviewSummary.total
  const propertyType = propertyTypeLabels[hotel.classification.propertyType] ?? hotel.classification.propertyType
  const priceFrom = rooms.length > 0 ? Math.min(...rooms.map((room) => room.price.amount)) : null
  const visibleRooms = rooms.filter((room) => room.price.amount <= roomBudget)

  return (
    <AppLayout>
      <div className='space-y-4'>
        <div className='flex items-center justify-between gap-3'>
          <Link
            to={routes.rooms.root}
            className='group inline-flex h-10 w-fit items-center gap-2 rounded-full border border-line bg-card py-1 pl-1 pr-4 text-[11px] font-medium text-ink shadow-[0_8px_20px_rgb(25_21_36_/_0.045)] transition-all duration-200 hover:border-accent/30 hover:text-accent-deep'
          >
            <span className='flex size-7 items-center justify-center rounded-full bg-ink text-white transition-transform duration-200 group-hover:-translate-x-0.5'>
              <ArrowLeft aria-hidden='true' className='size-3.5' />
            </span>
            К номерам
          </Link>
        </div>

        <section className='border-b border-line px-1 pb-6 pt-1'>
          <div>
            <div className='min-w-0'>
              <Stars count={hotel.classification.stars} />
              <p className='mt-2 text-[9px] font-semibold uppercase tracking-[0.16em] text-accent-deep'>
                {hotel.address.city} · {propertyType}
              </p>
              <h1 className='mt-1 max-w-[22ch] text-[clamp(1.9rem,4vw,3.6rem)] font-medium leading-[0.96] tracking-[-0.07em] text-ink'>
                {hotel.details.name}
              </h1>
              <div className='mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5'>
                <span className={cn('text-xl font-semibold leading-none tracking-[-0.055em]', ratingTextTone(rating))}>
                  {reviews ? rating.toFixed(1) : '—'}
                </span>
                <span className='text-[10px] text-muted'>/ 10</span>
                <span className='h-3.5 w-px bg-line' />
                <span className='inline-flex items-center gap-1.5 text-[11px] text-muted'>
                  <MessageSquare aria-hidden='true' className='size-3.5 text-accent' />
                  {reviewsLabel(reviews)}
                </span>
              </div>
            </div>
          </div>
        </section>

        <div className='flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(20rem,1fr)] lg:items-start'>
          <section className='min-w-0 rounded-card border border-line bg-card p-3 shadow-[0_12px_35px_rgb(25_21_36_/_0.04)] sm:p-4 lg:col-start-1 lg:row-start-1'>
            <HotelGallery hotel={hotel} />
          </section>

          <section className='min-w-0 rounded-card border border-line bg-paper-deep/60 p-5 shadow-[0_12px_35px_rgb(25_21_36_/_0.04)] sm:p-7 lg:col-start-1 lg:row-start-2'>
            <DescriptionBlock hotel={hotel} />
          </section>

          <aside className='space-y-4 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-4 lg:row-start-1 lg:self-start'>
            <HotelMap hotel={hotel} priceFrom={priceFrom} />
            <FilterBlock
              filter={filter}
              loading={roomsLoading}
              onChange={setFilter}
              onApply={() => void applyFilters()}
            />

            <section className='rounded-card border border-line bg-card p-5'>
              <p className='text-[10px] font-semibold uppercase tracking-[0.14em] text-muted'>Оценка проживания</p>
              <div className='mt-2 flex items-end gap-2'>
                <span className={cn('text-4xl font-semibold leading-none tracking-[-0.07em]', ratingTextTone(rating))}>
                  {reviews ? rating.toFixed(1) : '—'}
                </span>
                <span className='pb-1 text-xs text-muted'>/ 10</span>
              </div>
              <p className='mt-1 text-xs text-muted'>{reviewsLabel(reviews)}</p>
              <div className='mt-4 h-1.5 overflow-hidden rounded-full bg-line'>
                <span
                  className={cn('block h-full rounded-full', ratingBarTone(rating))}
                  style={{ width: `${rating * 10}%` }}
                />
              </div>
            </section>
          </aside>

          <div className='min-w-0 space-y-4 lg:col-start-1 lg:row-start-3'>
            <section className='px-1'>
              <div className='flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line pb-3'>
                <div className='flex flex-wrap items-baseline gap-x-3 gap-y-1'>
                  <p className='text-[10px] font-semibold uppercase tracking-[0.14em] text-accent-deep'>
                    Варианты размещения
                  </p>
                  <span className='size-1 rounded-full bg-muted/35' />
                  <h2 className='text-lg font-medium tracking-[-0.04em] text-ink sm:text-xl'>Номера в отеле</h2>
                </div>
                <p className='text-[11px] text-muted'>
                  {roomsLoading ? 'Обновляем варианты…' : `${rooms.length} вариантов`}
                </p>
              </div>

              <div className='mt-4'>
                <PriceRange value={roomBudget} onChange={setRoomBudget} />
              </div>
            </section>

            {roomsError ? (
              <StatePanel
                variant='error'
                compact
                title='Не удалось загрузить номера'
                description={roomsError}
                action={
                  <Button type='button' variant='secondary' onClick={() => window.location.reload()}>
                    Повторить
                  </Button>
                }
              />
            ) : (
              <div className='space-y-4'>
                {roomsLoading ? (
                  Array.from({ length: 2 }).map((_, index) => (
                    <div key={index} className='h-56 animate-pulse rounded-card bg-paper-deep/35' />
                  ))
                ) : visibleRooms.length > 0 ? (
                  visibleRooms.map((room) => (
                    <HotelRoomCard
                      key={room.id}
                      room={room}
                      hotel={hotel}
                      favorite={favoriteIds.has(room.id)}
                      onToggleFavorite={() => toggleFavorite(room.id)}
                    />
                  ))
                ) : (
                  <StatePanel
                    compact
                    title='Под этот бюджет номеров нет'
                    description='Попробуйте увеличить бюджет или изменить даты.'
                  />
                )}
              </div>
            )}

            {visibleRooms.length > 0 && rooms.length < roomsTotal && (
              <div className='flex flex-col items-center justify-between gap-3 rounded-2xl border border-dashed border-line bg-paper/45 px-4 py-3 sm:flex-row'>
                <p className='text-[11px] text-muted'>
                  Показано {rooms.length} из {roomsTotal}
                </p>
                <button
                  type='button'
                  onClick={() => void showMoreRooms()}
                  disabled={roomsLoadingMore}
                  className='group inline-flex items-center gap-1.5 text-xs font-semibold text-accent-deep transition-colors hover:text-ink disabled:cursor-wait disabled:opacity-60'
                >
                  {roomsLoadingMore ? (
                    <>
                      <Loader2 aria-hidden='true' className='size-3.5 animate-spin' />
                      Загружаем…
                    </>
                  ) : (
                    <>
                      Показать все {roomsTotal} номеров
                      <ChevronDown
                        aria-hidden='true'
                        className='size-3.5 transition-transform group-hover:translate-y-0.5'
                      />
                    </>
                  )}
                </button>
              </div>
            )}

            {visibleRooms.length > 0 && rooms.length >= roomsTotal && roomsTotal > 5 && (
              <p className='text-center text-[11px] text-muted'>Показаны все {roomsTotal} номеров</p>
            )}
          </div>

          <section className='min-w-0 lg:col-start-1 lg:row-start-4'>
            <ReviewsSection
              targetType='hotel'
              targetId={hotel.id}
              title='Отзывы об отеле'
              subtitle='Как гости оценивают проживание, номера и сервис.'
              onSummaryChange={setReviewSummary}
            />
          </section>
        </div>
      </div>
    </AppLayout>
  )
}
