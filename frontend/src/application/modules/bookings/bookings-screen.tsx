import { useEffect, useState } from 'react'
import { CalendarCheck, CalendarDays, Check, MapPin, Users, X } from 'lucide-react'
import { Link } from 'react-router-dom'

import { routes } from '@/application/core/config'
import { AppLayout, StatePanel } from '@/application/core/root'
import { getHotelById, getRoomById, type CatalogHotel, type CatalogRoom } from '@/application/modules/hotels/api'
import { HotelMap } from '@/application/modules/hotels/screens/hotel-screen'
import { AssetImage, useCatalogImages } from '@/application/modules/hotels/ui/catalog-images'
import { ReviewComposerDialog } from '@/application/modules/reviews'
import { Button } from '@/library/ui'
import { cn } from '@/library/utils'

import { cancelBooking, completeBooking, loadBookings, type Booking as ApiBooking, type BookingStatus } from './api'

type Tab = 'upcoming' | 'past'

const covers = [
  'linear-gradient(145deg, #1e2f3a, #58858f 58%, #c7dcd0)',
  'linear-gradient(145deg, #2c1c2d, #70415f 55%, #e5ad88)',
  'linear-gradient(145deg, #202235, #526a9f 55%, #bfd3f2)',
  'linear-gradient(145deg, #202b24, #4e705a 55%, #c7d6b2)'
]

type BookingView = {
  id: string
  city: string
  initials: string
  cover: string
  kicker: string
  hotel: string
  room: string
  checkIn: string
  checkOut: string
  nights: string
  guests: string
  address: string
  total: string
  number: string
  source: ApiBooking
  hotelData: CatalogHotel | null
  roomData: CatalogRoom | null
}

function initials(value: string) {
  return (
    value
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0]?.toUpperCase())
      .join('') || 'IS'
  )
}

function formatDate(value: string) {
  const date = new Date(`${value}T00:00:00Z`)
  if (!Number.isFinite(date.getTime())) return value
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' }).format(date)
}

function nightsBetween(checkIn: string, checkOut: string) {
  const start = Date.parse(`${checkIn}T00:00:00Z`)
  const end = Date.parse(`${checkOut}T00:00:00Z`)
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return 1
  return Math.round((end - start) / 86_400_000)
}

function plural(count: number, one: string, few: string, many: string) {
  const lastTwo = count % 100
  const last = count % 10
  if (lastTwo >= 11 && lastTwo <= 14) return `${count} ${many}`
  if (last === 1) return `${count} ${one}`
  if (last >= 2 && last <= 4) return `${count} ${few}`
  return `${count} ${many}`
}

function priceLabel(amount: number) {
  return `${amount.toLocaleString('ru-RU')} ₽`
}

function coverFor(id: string) {
  return covers[Array.from(id).reduce((sum, char) => sum + char.charCodeAt(0), 0) % covers.length]
}

function statusLabel(status: BookingStatus) {
  if (status === 'confirmed') return 'Подтверждено'
  if (status === 'completed') return 'Завершено'
  if (status === 'cancelled') return 'Отменено'
  return 'Ожидает оплаты'
}

function StatusBadge({ finished }: { finished: boolean }) {
  return (
    <span
      className={cn(
        'relative z-10 inline-flex w-fit items-center gap-1.5 rounded-full border border-white/20 px-2.5 py-1.5 text-[9px] font-semibold',
        finished ? 'bg-black/10 opacity-75' : 'bg-black/15'
      )}
    >
      <Check aria-hidden='true' className='size-3.5' strokeWidth={2.3} />
      {finished ? 'Завершено' : 'Подтверждено'}
    </span>
  )
}

function BookingActions({
  isPast,
  onDetails,
  onCancel,
  onReview
}: {
  isPast: boolean
  onDetails: () => void
  onCancel: () => Promise<void>
  onReview: () => void
}) {
  const [confirming, setConfirming] = useState(false)
  const [canceling, setCanceling] = useState(false)

  async function handleCancel() {
    setCanceling(true)
    try {
      await onCancel()
    } finally {
      setCanceling(false)
    }
  }

  if (isPast) {
    return (
      <>
        <Button variant='primary' size='sm' className='w-full rounded-lg text-[11px]' onClick={onDetails}>
          Детали брони
        </Button>
        <Button variant='secondary' size='sm' className='w-full rounded-lg text-[11px]' onClick={onReview}>
          Оставить отзыв
        </Button>
      </>
    )
  }

  if (confirming) {
    return (
      <>
        <Button
          variant='dark'
          size='sm'
          className='w-full rounded-lg text-[11px]'
          disabled={canceling}
          onClick={() => void handleCancel()}
        >
          {canceling ? 'Отменяем…' : 'Подтвердить отмену'}
        </Button>
        <Button
          variant='secondary'
          size='sm'
          className='w-full rounded-lg text-[11px]'
          disabled={canceling}
          onClick={() => setConfirming(false)}
        >
          Оставить
        </Button>
      </>
    )
  }

  return (
    <>
      <Button variant='primary' size='sm' className='w-full rounded-lg text-[11px]' onClick={onDetails}>
        Детали брони
      </Button>
      <Button
        variant='secondary'
        size='sm'
        className='w-full rounded-lg text-[11px]'
        onClick={() => setConfirming(true)}
      >
        Отменить
      </Button>
    </>
  )
}

function BookingCard({
  booking,
  isPast,
  onDetails,
  onCancel,
  onReview
}: {
  booking: BookingView
  isPast: boolean
  onDetails: () => void
  onCancel: () => Promise<void>
  onReview: () => void
}) {
  const { images } = useCatalogImages('room', booking.roomData?.id ?? '', 1)

  return (
    <article className='overflow-hidden rounded-[1.5rem] border border-line bg-card'>
      <div className='flex flex-col sm:flex-row'>
        <div
          className='relative flex h-36 w-full shrink-0 flex-col justify-between overflow-hidden p-4 text-white sm:h-auto sm:w-40 sm:min-h-[13rem] lg:w-48'
          style={{ backgroundImage: booking.cover }}
        >
          <AssetImage src={images[0]} alt={booking.room} className='absolute inset-0 h-full w-full' />
          <span className='pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/15 to-ink/25' />
          {!images[0] && (
            <span
              aria-hidden='true'
              className='pointer-events-none absolute -bottom-20 -right-12 size-48 rounded-full border border-white/15'
            />
          )}
          <StatusBadge finished={isPast} />
          <div className='relative z-10'>
            <p className='text-[9px] font-semibold uppercase tracking-[0.16em] text-white/60'>{booking.city}</p>
            <p className='mt-1 text-3xl font-medium leading-none tracking-[-0.07em]'>{booking.initials}</p>
          </div>
        </div>

        <div className='flex min-w-0 flex-1 flex-col p-4 sm:p-5 lg:p-6'>
          <div className='flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between'>
            <div className='min-w-0'>
              <p className='text-[10px] font-semibold uppercase tracking-[0.08em] text-accent-deep'>{booking.kicker}</p>
              <h2 className='mt-1.5 min-w-0 break-words text-xl font-medium tracking-[-0.04em] text-ink'>
                {booking.hotel}
              </h2>
              <p className='mt-1 text-xs text-muted'>{booking.room}</p>
            </div>
            <div className='grid w-full shrink-0 grid-cols-2 gap-2 sm:hidden'>
              <BookingActions isPast={isPast} onDetails={onDetails} onCancel={onCancel} onReview={onReview} />
            </div>
          </div>

          <p className='mt-3 flex items-start gap-1.5 text-[11px] leading-5 text-muted'>
            <MapPin aria-hidden='true' className='mt-0.5 size-3.5 shrink-0 text-accent' />
            <span>{booking.address}</span>
          </p>

          <div className='mt-4 grid gap-2 sm:grid-cols-3'>
            <div className='rounded-xl border border-line bg-paper/50 p-3'>
              <p className='flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-muted'>
                <CalendarDays aria-hidden='true' className='size-3.5 text-accent' />
                Заезд
              </p>
              <p className='mt-1.5 text-xs font-medium text-ink'>{booking.checkIn}</p>
              <p className='mt-0.5 text-[10px] text-muted'>после 14:00</p>
            </div>
            <div className='rounded-xl border border-line bg-paper/50 p-3'>
              <p className='flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-muted'>
                <CalendarDays aria-hidden='true' className='size-3.5 text-accent' />
                Выезд
              </p>
              <p className='mt-1.5 text-xs font-medium text-ink'>{booking.checkOut}</p>
              <p className='mt-0.5 text-[10px] text-muted'>до 12:00</p>
            </div>
            <div className='rounded-xl border border-line bg-paper/50 p-3'>
              <p className='flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-muted'>
                <Users aria-hidden='true' className='size-3.5 text-accent' />
                Проживание
              </p>
              <p className='mt-1.5 text-xs font-medium text-ink'>
                {booking.nights} · {booking.guests}
              </p>
              <p className='mt-0.5 text-[10px] text-muted'>бронь {booking.number}</p>
            </div>
          </div>
        </div>

        <aside className='flex w-full shrink-0 flex-col gap-3 border-t border-line bg-paper/40 p-4 sm:w-48 sm:justify-center sm:border-l sm:border-t-0 sm:p-5'>
          <div>
            <p className='text-[9px] font-semibold uppercase tracking-[0.12em] text-muted'>Итого</p>
            <p className='mt-1.5 text-xl font-medium tracking-[-0.04em] text-ink'>{booking.total}</p>
            <p className='mt-0.5 text-[10px] text-muted'>
              {booking.nights} · {booking.guests}
            </p>
          </div>
          <div className='flex w-full items-center gap-1.5 border-t border-line pt-3 text-[10px] font-medium text-muted'>
            <span className='flex size-4 items-center justify-center rounded-full bg-emerald-50 text-emerald-600'>
              <Check aria-hidden='true' className='size-3' strokeWidth={2.5} />
            </span>
            {isPast ? 'Поездка завершена' : 'Оплачено'}
          </div>
          <div className='hidden w-full flex-col gap-2 border-t border-line pt-3 sm:flex'>
            <BookingActions isPast={isPast} onDetails={onDetails} onCancel={onCancel} onReview={onReview} />
          </div>
        </aside>
      </div>
    </article>
  )
}

function BookingDetailsDialog({
  booking,
  onClose,
  onComplete,
  onReview
}: {
  booking: BookingView
  onClose: () => void
  onComplete: () => Promise<void>
  onReview: () => void
}) {
  const [completing, setCompleting] = useState(false)
  const [completionError, setCompletionError] = useState('')

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [onClose])

  const source = booking.source
  const hotel = booking.hotelData
  const room = booking.roomData
  const nights = nightsBetween(source.reservation.checkIn, source.reservation.checkOut)
  const today = new Date().toISOString().slice(0, 10)
  const canComplete = source.status === 'confirmed' && source.reservation.checkOut <= today

  async function handleComplete() {
    setCompleting(true)
    setCompletionError('')
    try {
      await onComplete()
    } catch (completeError) {
      setCompletionError(completeError instanceof Error ? completeError.message : 'Не удалось завершить бронь.')
    } finally {
      setCompleting(false)
    }
  }

  return (
    <div
      className='fixed inset-0 z-50 flex items-end justify-center bg-ink/55 p-3 backdrop-blur-sm sm:items-center sm:p-6'
      role='dialog'
      aria-modal='true'
      aria-label='Детали брони'
      onClick={onClose}
    >
      <div
        className='max-h-[92svh] w-full max-w-4xl overflow-y-auto rounded-[1.5rem] border border-line bg-card shadow-[0_30px_100px_rgb(0_0_0_/_0.25)]'
        onClick={(event) => event.stopPropagation()}
      >
        <div className='flex items-start justify-between gap-4 border-b border-line p-5 sm:p-6'>
          <div className='min-w-0'>
            <p className='text-[9px] font-semibold uppercase tracking-[0.14em] text-muted'>
              Бронь {booking.number} · {statusLabel(source.status)}
            </p>
            <h2 className='mt-1.5 text-2xl font-medium tracking-[-0.05em] text-ink'>
              {hotel?.details.name ?? booking.hotel}
            </h2>
            <p className='mt-1 text-xs text-muted'>{room?.details.name ?? booking.room}</p>
          </div>
          <button
            type='button'
            onClick={onClose}
            aria-label='Закрыть детали брони'
            className='flex size-9 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-paper hover:text-ink'
          >
            <X aria-hidden='true' className='size-4' />
          </button>
        </div>

        <div className='grid gap-4 p-5 sm:p-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-start'>
          <div className='space-y-3'>
            <div className='grid grid-cols-2 gap-2 sm:grid-cols-3'>
              <div className='rounded-xl border border-line bg-paper/45 p-3'>
                <p className='text-[9px] font-semibold uppercase tracking-[0.1em] text-muted'>Заезд</p>
                <p className='mt-1.5 text-sm font-medium text-ink'>{formatDate(source.reservation.checkIn)}</p>
              </div>
              <div className='rounded-xl border border-line bg-paper/45 p-3'>
                <p className='text-[9px] font-semibold uppercase tracking-[0.1em] text-muted'>Выезд</p>
                <p className='mt-1.5 text-sm font-medium text-ink'>{formatDate(source.reservation.checkOut)}</p>
              </div>
              <div className='col-span-2 rounded-xl border border-line bg-paper/45 p-3 sm:col-span-1'>
                <p className='text-[9px] font-semibold uppercase tracking-[0.1em] text-muted'>Гостей</p>
                <p className='mt-1.5 text-sm font-medium text-ink'>
                  {plural(source.guests.length, 'гость', 'гостя', 'гостей')}
                </p>
              </div>
            </div>

            <div className='rounded-xl border border-line bg-card p-4'>
              <div className='flex items-center justify-between gap-3'>
                <p className='text-sm font-medium text-ink'>Гости</p>
                <span className='text-[10px] text-muted'>
                  {plural(source.guests.length, 'гость', 'гостя', 'гостей')}
                </span>
              </div>
              <div className='mt-3 divide-y divide-line'>
                {source.guests.map((guest, index) => (
                  <div
                    key={`${guest.lastName}-${index}`}
                    className='flex items-center gap-3 py-2.5 first:pt-0 last:pb-0'
                  >
                    <span className='flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[10px] font-semibold text-accent-deep'>
                      {initials(`${guest.firstName} ${guest.lastName}`)}
                    </span>
                    <div className='min-w-0 flex-1'>
                      <p className='truncate text-xs font-medium text-ink'>
                        {guest.lastName} {guest.firstName} {guest.middleName}
                      </p>
                      <p className='mt-0.5 text-[10px] text-muted'>
                        {guest.phone} · {guest.age} лет
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className='rounded-xl border border-line bg-card p-4'>
              <p className='text-sm font-medium text-ink'>О номере</p>
              <p className='mt-2 text-xs leading-6 text-muted'>
                {room?.details.description ?? 'Описание номера недоступно.'}
              </p>
              <div className='mt-3 flex flex-wrap gap-2'>
                <span className='rounded-lg bg-paper/70 px-2.5 py-1.5 text-[10px] text-muted'>
                  до {room?.specification.capacity ?? '—'} гостей
                </span>
                <span className='rounded-lg bg-paper/70 px-2.5 py-1.5 text-[10px] text-muted'>
                  {room?.specification.area ?? '—'} м²
                </span>
                <span className='rounded-lg bg-paper/70 px-2.5 py-1.5 text-[10px] text-muted'>
                  {nights} {nights === 1 ? 'ночь' : nights < 5 ? 'ночи' : 'ночей'}
                </span>
              </div>
            </div>

            <div className='rounded-xl border border-line bg-card p-4'>
              <p className='text-sm font-medium text-ink'>Отель</p>
              <p className='mt-2 text-xs leading-6 text-muted'>
                {hotel?.details.description ?? 'Описание отеля недоступно.'}
              </p>
              <p className='mt-3 flex items-start gap-2 text-xs leading-5 text-muted'>
                <MapPin aria-hidden='true' className='mt-0.5 size-3.5 shrink-0 text-accent' />
                {booking.address}
              </p>
            </div>

            <div className='flex items-center justify-between gap-3 rounded-xl bg-ink px-4 py-3 text-white'>
              <span className='text-xs text-white/55'>Итого</span>
              <span className='text-xl font-semibold tracking-[-0.04em]'>{booking.total}</span>
            </div>
          </div>

          {hotel && room ? (
            <HotelMap hotel={hotel} priceFrom={room.price.amount} />
          ) : (
            <div className='flex min-h-48 items-center justify-center rounded-card border border-line bg-paper/40 text-xs text-muted'>
              Карта недоступна
            </div>
          )}
        </div>

        <div className='flex flex-col gap-2 border-t border-line p-5 sm:flex-row sm:items-center sm:justify-end sm:p-6'>
          {completionError && (
            <p className='mr-auto rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs leading-5 text-rose-700'>
              {completionError}
            </p>
          )}
          <Button variant='secondary' onClick={onClose} className='h-10 text-xs'>
            Закрыть
          </Button>
          {source.status === 'completed' && (
            <Button variant='secondary' onClick={onReview} className='h-10 text-xs'>
              Оставить отзыв
            </Button>
          )}
          {source.status === 'confirmed' && (
            <Button
              onClick={() => void handleComplete()}
              disabled={!canComplete || completing}
              className='h-10 text-xs'
              title={canComplete ? undefined : 'Завершить можно после даты выезда'}
            >
              {completing ? 'Завершаем…' : canComplete ? 'Завершить проживание' : 'Завершение после выезда'}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

function toView(booking: ApiBooking, hotel: CatalogHotel | null, room: CatalogRoom | null): BookingView {
  const checkIn = formatDate(booking.reservation.checkIn)
  const checkOut = formatDate(booking.reservation.checkOut)
  const nights = nightsBetween(booking.reservation.checkIn, booking.reservation.checkOut)
  const guests = plural(booking.guests.length, 'гость', 'гостя', 'гостей')

  return {
    id: booking.id,
    city: hotel?.address.city ?? '—',
    initials: initials(hotel?.details.name ?? ''),
    cover: coverFor(booking.id),
    kicker: `${checkIn} — ${checkOut}`,
    hotel: hotel?.details.name ?? 'Отель',
    room: room?.details.name ?? 'Номер',
    checkIn,
    checkOut,
    nights: plural(nights, 'ночь', 'ночи', 'ночей'),
    guests,
    address: hotel
      ? `${hotel.address.city}, ${hotel.address.street}, ${hotel.address.building}`
      : 'Адрес в деталях отеля',
    total: priceLabel(booking.total.amount),
    number: `INS-${booking.id.slice(0, 6).toUpperCase()}`,
    source: booking,
    hotelData: hotel,
    roomData: room
  }
}

export function BookingsScreen() {
  const [tab, setTab] = useState<Tab>('upcoming')
  const [bookings, setBookings] = useState<BookingView[]>([])
  const [counts, setCounts] = useState({ confirmed: 0, completed: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedBooking, setSelectedBooking] = useState<BookingView | null>(null)
  const [reviewBooking, setReviewBooking] = useState<BookingView | null>(null)

  useEffect(() => {
    let active = true
    void Promise.all([loadBookings('confirmed', 1), loadBookings('completed', 1)])
      .then(([confirmed, completed]) => {
        if (active) setCounts({ confirmed: confirmed.total, completed: completed.total })
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true
    const status: BookingStatus = tab === 'upcoming' ? 'confirmed' : 'completed'
    setLoading(true)
    setError('')
    setSelectedBooking(null)

    void loadBookings(status, 50)
      .then(async (page) => {
        const items = await Promise.all(
          page.items.map(async (booking) => {
            const [hotel, room] = await Promise.all([
              getHotelById(booking.reservation.hotelId).catch(() => null),
              getRoomById(booking.reservation.roomId).catch(() => null)
            ])
            return toView(booking, hotel, room)
          })
        )
        if (active) {
          setBookings(items)
          setCounts((current) => ({
            ...current,
            [tab === 'upcoming' ? 'confirmed' : 'completed']: page.total
          }))
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : 'Не удалось загрузить бронирования.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [tab])

  function openReview(booking: BookingView) {
    setSelectedBooking(null)
    setReviewBooking(booking)
  }

  async function handleComplete(booking: BookingView) {
    await completeBooking(booking.id)
    setBookings((current) => current.filter((item) => item.id !== booking.id))
    setCounts((current) => ({
      confirmed: Math.max(0, current.confirmed - 1),
      completed: current.completed + 1
    }))
    setSelectedBooking(null)
    setTab('past')
  }

  async function handleCancel(booking: BookingView) {
    try {
      await cancelBooking(booking.id)
      setBookings((current) => current.filter((item) => item.id !== booking.id))
      setCounts((current) => ({ ...current, confirmed: Math.max(0, current.confirmed - 1) }))
      setSelectedBooking(null)
    } catch (cancelError) {
      setError(cancelError instanceof Error ? cancelError.message : 'Не удалось отменить бронь.')
      throw cancelError
    }
  }

  const isPast = tab === 'past'

  return (
    <AppLayout>
      <section className='relative overflow-hidden rounded-[2rem] bg-ink px-5 py-8 text-white sm:px-8 sm:py-10 lg:px-12'>
        <div
          className='pointer-events-none absolute -right-16 -top-24 size-80 rounded-full border border-white/10'
          aria-hidden='true'
        />
        <div
          className='pointer-events-none absolute -bottom-40 right-1/4 size-96 rounded-full border border-white/[0.06]'
          aria-hidden='true'
        />

        <div className='relative z-10 flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between'>
          <div>
            <h1 className='text-[clamp(2.4rem,5vw,4.2rem)] font-medium leading-[0.92] tracking-[-0.07em]'>
              Бронирования
            </h1>
            <p className='mt-4 max-w-[30rem] text-sm leading-6 text-white/55'>
              Все поездки, даты и детали проживания — в одном месте.
            </p>
          </div>

          <div
            className='grid w-full grid-cols-2 gap-1 self-start rounded-2xl border border-white/10 bg-white/[0.06] p-1 lg:inline-grid lg:w-auto lg:self-auto'
            role='tablist'
            aria-label='Тип бронирований'
          >
            <button
              type='button'
              role='tab'
              aria-selected={!isPast}
              onClick={() => setTab('upcoming')}
              className={cn(
                'flex h-10 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-medium transition-colors',
                !isPast ? 'bg-white text-ink' : 'text-white/60 hover:text-white'
              )}
            >
              Предстоящие <span className={!isPast ? 'text-accent-deep' : 'text-white/35'}>{counts.confirmed}</span>
            </button>
            <button
              type='button'
              role='tab'
              aria-selected={isPast}
              onClick={() => setTab('past')}
              className={cn(
                'flex h-10 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-medium transition-colors',
                isPast ? 'bg-white text-ink' : 'text-white/60 hover:text-white'
              )}
            >
              Завершённые <span className={isPast ? 'text-accent-deep' : 'text-white/35'}>{counts.completed}</span>
            </button>
          </div>
        </div>
      </section>

      <div className='mt-4 flex flex-col gap-3'>
        {error && !loading && bookings.length === 0 ? (
          <StatePanel
            variant='error'
            title='Не удалось загрузить бронирования'
            description={error}
            action={
              <Button type='button' variant='secondary' onClick={() => window.location.reload()}>
                Повторить
              </Button>
            }
          />
        ) : (
          <>
            {error && (
              <div className='rounded-card border border-rose-200 bg-rose-50 px-4 py-3 text-xs leading-5 text-rose-700'>
                {error}
              </div>
            )}

            {loading ? (
              Array.from({ length: 2 }).map((_, index) => (
                <div key={index} className='flex min-h-52 overflow-hidden rounded-[1.5rem] border border-line bg-card'>
                  <div className='w-36 shrink-0 animate-pulse bg-paper-deep/50 sm:w-48' />
                  <div className='flex-1 space-y-3 p-5'>
                    <div className='h-4 w-1/4 animate-pulse rounded bg-paper-deep/45' />
                    <div className='h-5 w-1/2 animate-pulse rounded bg-paper-deep/45' />
                    <div className='h-3 w-1/3 animate-pulse rounded bg-paper-deep/35' />
                    <div className='grid grid-cols-3 gap-2 pt-4'>
                      <div className='h-16 animate-pulse rounded-xl bg-paper-deep/35' />
                      <div className='h-16 animate-pulse rounded-xl bg-paper-deep/35' />
                      <div className='h-16 animate-pulse rounded-xl bg-paper-deep/35' />
                    </div>
                  </div>
                </div>
              ))
            ) : bookings.length > 0 ? (
              bookings.map((booking) => (
                <BookingCard
                  key={booking.id}
                  booking={booking}
                  isPast={isPast}
                  onDetails={() => setSelectedBooking(booking)}
                  onCancel={() => handleCancel(booking)}
                  onReview={() => openReview(booking)}
                />
              ))
            ) : (
              <StatePanel
                icon={CalendarCheck}
                title={isPast ? 'Пока нет завершённых поездок' : 'Пока нет предстоящих броней'}
                description={
                  isPast
                    ? 'Завершённые проживания появятся здесь после поездок.'
                    : 'Выберите номер и оформите первую поездку — все детали появятся здесь.'
                }
                action={
                  isPast ? (
                    <Button type='button' variant='secondary' onClick={() => setTab('upcoming')}>
                      Предстоящие поездки
                    </Button>
                  ) : (
                    <Button asChild>
                      <Link to={routes.rooms.root}>Найти номер</Link>
                    </Button>
                  )
                }
              />
            )}
          </>
        )}
      </div>

      {selectedBooking && (
        <BookingDetailsDialog
          booking={selectedBooking}
          onClose={() => setSelectedBooking(null)}
          onComplete={() => handleComplete(selectedBooking)}
          onReview={() => openReview(selectedBooking)}
        />
      )}

      {reviewBooking && (
        <ReviewComposerDialog
          hotelId={reviewBooking.hotelData?.id ?? reviewBooking.source.reservation.hotelId}
          hotelName={reviewBooking.hotelData?.details.name ?? reviewBooking.hotel}
          roomId={reviewBooking.roomData?.id ?? reviewBooking.source.reservation.roomId}
          roomName={reviewBooking.roomData?.details.name ?? reviewBooking.room}
          dateRange={reviewBooking.kicker}
          onClose={() => setReviewBooking(null)}
        />
      )}
    </AppLayout>
  )
}
