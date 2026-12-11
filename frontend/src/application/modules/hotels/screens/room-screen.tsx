import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Heart, MapPin, Maximize2, Users } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { routes } from '@/application/core/config'
import { AppLayout, StatePanel } from '@/application/core/root'
import { loadOccupiedRoomIds } from '@/application/modules/bookings/api'
import { useFavorites } from '@/application/modules/favorites'
import { ReviewsSection, useReviewSummary, type ReviewRatingSummary } from '@/application/modules/reviews'
import { Button } from '@/library/ui'
import { cn } from '@/library/utils'

import { getHotelById, getRoomById, searchRooms, type CatalogHotel, type CatalogRoom } from '../api'
import { HotelMap } from './hotel-screen'
import { DateRangePicker, DropdownPicker, toDateParam } from '../ui/hotel-search'
import { priceLabel, ratingBarTone, ratingTextTone, reviewsLabel, roomCategoryLabels } from '../ui/catalog-cards'
import { AssetImage, PhotoMosaic, useCatalogImages } from '../ui/catalog-images'

function FavoriteButton({ active, onToggle }: { active: boolean; onToggle: () => void }) {
  return (
    <button
      type='button'
      onClick={onToggle}
      aria-pressed={active}
      className={cn(
        'flex h-10 shrink-0 items-center gap-2 rounded-full border px-3.5 text-[11px] font-medium shadow-[0_8px_20px_rgb(25_21_36_/_0.045)] transition-all duration-200 active:scale-95',
        active
          ? 'border-rose-300 bg-rose-50 text-rose-600'
          : 'border-line bg-card text-ink hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600'
      )}
    >
      <Heart aria-hidden='true' className={cn('size-4', active && 'fill-current')} />
      {active ? 'В избранном' : 'В избранное'}
    </button>
  )
}

function nightsBetween(checkIn: string, checkOut: string) {
  const start = Date.parse(`${checkIn}T00:00:00Z`)
  const end = Date.parse(`${checkOut}T00:00:00Z`)

  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    return 0
  }

  return Math.round((end - start) / 86_400_000)
}

function SimilarRoomCard({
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
  const { images } = useCatalogImages('room', room.id, 1)
  const { summary } = useReviewSummary('room', room.id)
  const rating = summary?.average ?? 0
  const reviews = summary?.total ?? 0
  const category = roomCategoryLabels[room.specification.category] ?? room.specification.category
  const roomHref = `${routes.room.root}/${room.id}`

  return (
    <article className='group flex h-full flex-col overflow-hidden rounded-[1.25rem] border border-line bg-card p-2.5 shadow-[0_12px_35px_rgb(25_21_36_/_0.035)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_45px_rgb(25_21_36_/_0.07)]'>
      <div className='relative shrink-0'>
        <Link to={roomHref} aria-label={`Открыть номер ${room.details.name}`}>
          <AssetImage
            src={images[0]}
            alt={room.details.name}
            className='h-36 rounded-xl'
            imageClassName='transition-transform duration-700 ease-out group-hover:scale-[1.045]'
          />
        </Link>
        <button
          type='button'
          aria-pressed={favorite}
          aria-label={favorite ? 'Убрать номер из избранного' : 'Добавить номер в избранное'}
          onClick={onToggleFavorite}
          className={cn(
            'absolute right-2 top-2 z-10 flex size-8 items-center justify-center rounded-full border shadow-[0_8px_20px_rgb(25_21_36_/_0.16)] transition-all duration-200 active:scale-95',
            favorite
              ? 'border-rose-300 bg-rose-500 text-white hover:bg-rose-600'
              : 'border-white/60 bg-white/95 text-ink hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600'
          )}
        >
          <Heart aria-hidden='true' className={cn('size-3.5', favorite && 'fill-current')} />
        </button>
      </div>

      <div className='flex flex-1 flex-col p-2'>
        <Link to={roomHref} className='block'>
          <p className='text-[9px] font-semibold uppercase tracking-[0.12em] text-accent-deep'>
            {category} · {hotel.address.city}
          </p>
          <h3 className='mt-1 line-clamp-2 text-sm font-medium tracking-[-0.03em] text-ink'>{room.details.name}</h3>
          <div className='mt-2 flex items-center justify-between gap-2'>
            <span className='text-sm font-medium text-ink'>{priceLabel(room.price.amount)}</span>
            <span className={cn('text-sm font-semibold', reviews ? ratingTextTone(rating) : 'text-muted')}>
              {reviews ? rating.toFixed(1) : '—'}
            </span>
          </div>
          <p className='mt-1 text-[10px] text-muted'>{reviewsLabel(reviews)}</p>
        </Link>

        <div className='mt-auto pt-3'>
          <Button asChild variant='primary' size='sm' className='h-9 w-full rounded-lg text-[10px]'>
            <Link to={roomHref}>
              Перейти к номеру
              <ArrowRight aria-hidden='true' className='size-3' />
            </Link>
          </Button>
        </div>
      </div>
    </article>
  )
}

export function RoomScreen() {
  const { roomId } = useParams()
  const navigate = useNavigate()
  const { favoriteIds, toggleFavorite } = useFavorites()
  const [room, setRoom] = useState<CatalogRoom | null>(null)
  const [hotel, setHotel] = useState<CatalogHotel | null>(null)
  const [suggestions, setSuggestions] = useState<CatalogRoom[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [checkIn, setCheckIn] = useState('')
  const [checkOut, setCheckOut] = useState('')
  const [guestCount, setGuestCount] = useState(1)
  const [bookingError, setBookingError] = useState('')
  const [bookingChecking, setBookingChecking] = useState(false)
  const [reviewSummary, setReviewSummary] = useState<ReviewRatingSummary>({ average: 0, total: 0 })
  const { images: roomImages } = useCatalogImages('room', room?.id ?? '', 5)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [roomId])

  useEffect(() => {
    if (!roomId) {
      setError('Номер не найден.')
      setLoading(false)
      return
    }

    const currentRoomId = roomId
    let active = true
    setLoading(true)
    setError('')
    setRoom(null)
    setHotel(null)
    setSuggestions([])
    setGuestCount(1)

    async function load() {
      try {
        const loadedRoom = await getRoomById(currentRoomId)
        if (!active) return
        setRoom(loadedRoom)
        const [loadedHotel, page] = await Promise.all([
          getHotelById(loadedRoom.hotelId),
          searchRooms({ hotelId: loadedRoom.hotelId }, { limit: 7, offset: 0, sort: 'asc' }).catch(() => null)
        ])
        if (!active) return
        setHotel(loadedHotel)
        if (page) {
          setSuggestions(page.items.filter((item) => item.id !== loadedRoom.id).slice(0, 5))
        }
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : 'Не удалось загрузить номер.')
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    void load()
    return () => {
      active = false
    }
  }, [roomId])

  async function openBooking() {
    if (!room || !hotel || bookingChecking) return

    if (!checkIn || !checkOut) {
      setBookingError('Выберите даты заезда и выезда.')
      return
    }

    if (checkIn >= checkOut) {
      setBookingError('Дата выезда должна быть позже даты заезда.')
      return
    }

    setBookingError('')
    setBookingChecking(true)

    try {
      const occupiedRoomIds = await loadOccupiedRoomIds(checkIn, checkOut)

      if (occupiedRoomIds.includes(room.id)) {
        setBookingError('Этот номер уже занят на выбранные даты. Выберите другие даты.')
        setBookingChecking(false)
        return
      }

      setBookingChecking(false)
      const search = new URLSearchParams({
        roomId: room.id,
        checkIn,
        checkOut,
        guests: String(guestCount)
      })
      navigate(`${routes.booking_new.root}?${search.toString()}`)
    } catch (availabilityError) {
      setBookingChecking(false)
      setBookingError(
        availabilityError instanceof Error ? availabilityError.message : 'Не удалось проверить доступность номера.'
      )
    }
  }

  if (loading) {
    return (
      <AppLayout>
        <StatePanel variant='loading' title='Загружаем номер' description='Подбираем фотографии, цены и отзывы.' />
      </AppLayout>
    )
  }

  if (!room || !hotel || error) {
    return (
      <AppLayout>
        <StatePanel
          variant='error'
          title='Не удалось открыть номер'
          description={error || 'Номер не найден.'}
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
  const category = roomCategoryLabels[room.specification.category] ?? room.specification.category
  const favorite = favoriteIds.has(room.id)
  const nights = nightsBetween(checkIn, checkOut)
  const total = nights * room.price.amount

  return (
    <AppLayout>
      <div className='space-y-4'>
        <div className='flex items-center justify-between gap-3'>
          <Link
            to={routes.rooms.root}
            viewTransition
            className='group inline-flex h-10 w-fit items-center gap-2 rounded-full border border-line bg-card py-1 pl-1 pr-4 text-[11px] font-medium text-ink shadow-[0_8px_20px_rgb(25_21_36_/_0.045)] transition-all duration-200 hover:border-accent/30 hover:text-accent-deep'
          >
            <span className='flex size-7 items-center justify-center rounded-full bg-ink text-white transition-transform duration-200 group-hover:-translate-x-0.5'>
              <ArrowLeft aria-hidden='true' className='size-3.5' />
            </span>
            Все номера
          </Link>
          <FavoriteButton active={favorite} onToggle={() => toggleFavorite(room.id)} />
        </div>

        <section className='border-b border-line px-1 pb-5'>
          <p className='text-[9px] font-semibold uppercase tracking-[0.16em] text-accent-deep'>
            {hotel.details.name} · {hotel.address.city}
          </p>
          <h1 className='mt-1.5 max-w-[22ch] text-[clamp(2rem,4vw,3.6rem)] font-medium leading-[0.96] tracking-[-0.07em] text-ink'>
            {room.details.name}
          </h1>
          <div className='mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-muted'>
            <span className={cn('text-xl font-semibold leading-none tracking-[-0.055em]', ratingTextTone(rating))}>
              {reviews ? rating.toFixed(1) : '—'}
            </span>
            <span>/ 10</span>
            <span className='h-3.5 w-px bg-line' />
            <span>{reviewsLabel(reviews)}</span>
            <span className='h-3.5 w-px bg-line' />
            <span>{category}</span>
          </div>
        </section>

        <div className='grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(20rem,1fr)] lg:items-start'>
          <div className='min-w-0 space-y-4'>
            <section className='overflow-hidden rounded-card border border-line bg-card p-2 sm:p-3'>
              <PhotoMosaic images={roomImages} alt={room.details.name} priority className='sm:h-[30rem]' />
            </section>

            <section className='rounded-card border border-line bg-paper-deep/60 p-5 shadow-[0_12px_35px_rgb(25_21_36_/_0.04)] sm:p-7'>
              <div className='flex items-end justify-between gap-3'>
                <h2 className='text-lg font-medium tracking-[-0.035em] text-ink'>О номере</h2>
                <span className='text-[10px] font-semibold uppercase tracking-[0.14em] text-muted'>{category}</span>
              </div>
              <p className='mt-3 whitespace-pre-line text-sm leading-7 text-muted'>{room.details.description}</p>
              <div className='mt-5 grid grid-cols-2 gap-2 border-t border-line pt-4 sm:grid-cols-3'>
                <div className='rounded-xl bg-card/60 p-3'>
                  <p className='flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-muted'>
                    <Users aria-hidden='true' className='size-3.5 text-accent' />
                    Гостей
                  </p>
                  <p className='mt-1.5 text-sm font-medium text-ink'>до {room.specification.capacity}</p>
                </div>
                <div className='rounded-xl bg-card/60 p-3'>
                  <p className='flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-muted'>
                    <Maximize2 aria-hidden='true' className='size-3.5 text-accent' />
                    Площадь
                  </p>
                  <p className='mt-1.5 text-sm font-medium text-ink'>{room.specification.area} м²</p>
                </div>
                <div className='col-span-2 rounded-xl bg-card/60 p-3 sm:col-span-1'>
                  <p className='flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-muted'>
                    <MapPin aria-hidden='true' className='size-3.5 text-accent' />
                    Отель
                  </p>
                  <Link
                    to={`${routes.hotel.root}/${hotel.id}`}
                    className='group mt-1.5 flex items-center justify-between gap-2 text-sm font-medium text-ink transition-colors hover:text-accent-deep'
                  >
                    <span className='truncate'>{hotel.details.name}</span>
                    <ArrowUpRight
                      aria-hidden='true'
                      className='size-3.5 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5'
                    />
                  </Link>
                  <p className='mt-0.5 text-[10px] text-muted'>Об отеле</p>
                </div>
              </div>
            </section>

            <HotelMap hotel={hotel} priceFrom={room.price.amount} />
          </div>

          <aside className='lg:sticky lg:top-24 lg:self-start'>
            <section className='rounded-card border border-line bg-card p-5 shadow-[0_12px_35px_rgb(25_21_36_/_0.04)]'>
              <div className='flex items-end justify-between gap-3 border-b border-line pb-4'>
                <div>
                  <p className='text-[10px] font-semibold uppercase tracking-[0.14em] text-muted'>Бронирование</p>
                  <p className='mt-1 text-2xl font-medium tracking-[-0.05em] text-ink'>
                    {priceLabel(room.price.amount)}
                  </p>
                </div>
                <span className='text-[10px] text-muted'>за ночь</span>
              </div>

              <div className='mt-4'>
                <DateRangePicker
                  onChange={(nextCheckIn, nextCheckOut) => {
                    setCheckIn(toDateParam(nextCheckIn) ?? '')
                    setCheckOut(toDateParam(nextCheckOut) ?? '')
                    setBookingError('')
                  }}
                />
              </div>

              <div className='mt-3'>
                <DropdownPicker
                  key={`guests-${guestCount}`}
                  label='Гости'
                  icon={Users}
                  options={Array.from({ length: Math.max(1, room.specification.capacity) }, (_, index) => {
                    const count = index + 1
                    return `${count} ${count === 1 ? 'гость' : count < 5 ? 'гостя' : 'гостей'}`
                  })}
                  initialValue={`${guestCount} ${guestCount === 1 ? 'гость' : guestCount < 5 ? 'гостя' : 'гостей'}`}
                  onChange={(value) => {
                    setGuestCount(Number.parseInt(value, 10))
                    setBookingError('')
                  }}
                />
              </div>

              <div className='mt-4 space-y-2 border-b border-line pb-4 text-xs text-muted'>
                <div className='flex items-center justify-between gap-3'>
                  <span>Ночей</span>
                  <span className='font-medium text-ink'>{nights || '—'}</span>
                </div>
                <div className='flex items-center justify-between gap-3'>
                  <span>Итого</span>
                  <span className='font-medium text-ink'>{nights > 0 ? priceLabel(total) : '—'}</span>
                </div>
              </div>

              {bookingError && (
                <p className='mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs leading-5 text-rose-700'>
                  {bookingError}
                </p>
              )}

              <Button
                type='button'
                onClick={() => void openBooking()}
                disabled={bookingChecking}
                className='mt-4 h-12 w-full text-sm'
              >
                {bookingChecking ? 'Проверяем даты…' : 'Забронировать'}
              </Button>
            </section>

            <section className='mt-4 rounded-card border border-line bg-card p-5'>
              <p className='text-[10px] font-semibold uppercase tracking-[0.14em] text-muted'>Оценка проживания</p>
              <div className='mt-2 flex items-end gap-2'>
                <span
                  className={cn(
                    'text-4xl font-semibold leading-none tracking-[-0.07em]',
                    total ? ratingTextTone(rating) : 'text-muted'
                  )}
                >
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
        </div>

        <section className='min-w-0'>
          <ReviewsSection
            targetType='room'
            targetId={room.id}
            title='Отзывы о номере'
            subtitle='Что гости говорят об этом номере и отеле.'
            onSummaryChange={setReviewSummary}
          />
        </section>

        {suggestions.length > 0 && (
          <section className='space-y-4 border-t border-line pt-7'>
            <div className='flex items-end justify-between gap-4 px-1'>
              <div>
                <h2 className='text-[clamp(1.8rem,3vw,2.4rem)] font-medium tracking-[-0.055em] text-ink'>
                  Возможно, вам подойдут
                </h2>
              </div>
              <Link
                to={`${routes.hotel.root}/${hotel.id}`}
                className='hidden items-center gap-1.5 text-xs font-medium text-accent-deep hover:text-accent sm:flex'
              >
                Все номера отеля
                <ArrowRight aria-hidden='true' className='size-3.5' />
              </Link>
            </div>
            <div className='grid gap-3 sm:grid-cols-2 xl:grid-cols-5'>
              {suggestions.map((suggestion) => (
                <SimilarRoomCard
                  key={suggestion.id}
                  room={suggestion}
                  hotel={hotel}
                  favorite={favoriteIds.has(suggestion.id)}
                  onToggleFavorite={() => toggleFavorite(suggestion.id)}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </AppLayout>
  )
}
