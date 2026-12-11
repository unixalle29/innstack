import { useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft, Loader2, MapPin, Plus, Star, X } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'

import { routes } from '@/application/core/config'
import { AppLayout, StatePanel } from '@/application/core/root'
import { getAuthSession } from '@/application/modules/auth/api'
import { createBooking, loadOccupiedRoomIds } from '@/application/modules/bookings/api'
import { getHotelById, getRoomById, type CatalogHotel, type CatalogRoom } from '@/application/modules/hotels/api'
import { HotelMap } from '@/application/modules/hotels/screens/hotel-screen'
import { AssetImage, useCatalogImages } from '@/application/modules/hotels/ui/catalog-images'
import { Button } from '@/library/ui'
import { cn } from '@/library/utils'

type GuestForm = {
  id: string
  last_name: string
  first_name: string
  middle_name: string
  phone: string
  age: string
}

function plural(count: number, one: string, few: string, many: string) {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) return `${count} ${one}`
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return `${count} ${few}`
  return `${count} ${many}`
}

function nightsBetween(checkIn: string, checkOut: string) {
  const start = Date.parse(`${checkIn}T00:00:00Z`)
  const end = Date.parse(`${checkOut}T00:00:00Z`)
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return 0
  return Math.round((end - start) / 86_400_000)
}

function formatDate(value: string) {
  const date = new Date(`${value}T00:00:00Z`)
  if (!Number.isFinite(date.getTime())) return value
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' }).format(date)
}

function priceLabel(amount: number) {
  return `${amount.toLocaleString('ru-RU')} ₽`
}

function makeGuest(guestId: string, session: ReturnType<typeof getAuthSession>): GuestForm {
  const profile = session?.account.profile
  return {
    id: guestId,
    last_name: profile?.lastName ?? profile?.last_name ?? '',
    first_name: profile?.firstName ?? profile?.first_name ?? '',
    middle_name: profile?.middleName ?? profile?.middle_name ?? '',
    phone: profile?.phone ?? '',
    age: String(profile?.age ?? '')
  }
}

function emptyGuest(index: number): GuestForm {
  return {
    id: `guest-${Date.now()}-${index}`,
    last_name: '',
    first_name: '',
    middle_name: '',
    phone: '',
    age: ''
  }
}

function phoneDigits(value: string) {
  let digits = value.replace(/\D/g, '')

  if (digits.startsWith('8')) {
    digits = `7${digits.slice(1)}`
  }

  if (digits.startsWith('7')) {
    digits = digits.slice(1)
  }

  return digits.slice(0, 10)
}

function formatPhoneDigits(digits: string) {
  let result = digits.slice(0, 3)

  if (digits.length > 3) {
    result += ` ${digits.slice(3, 6)}`
  }

  if (digits.length > 6) {
    result += `-${digits.slice(6, 8)}`
  }

  if (digits.length > 8) {
    result += `-${digits.slice(8, 10)}`
  }

  return result
}

function GuestPhoneField({ id, value, onChange }: { id: string; value: string; onChange: (value: string) => void }) {
  const digits = phoneDigits(value)

  return (
    <div className='min-w-0'>
      <label className='field-label' htmlFor={id}>
        Телефон
      </label>
      <div className='field flex h-11 items-center gap-2.5 px-3 py-0 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/10'>
        <span
          className='relative block h-5 w-7 shrink-0 overflow-hidden rounded-[3px] ring-1 ring-line'
          role='img'
          aria-label='Флаг России'
          title='Россия'
        >
          <span className='absolute inset-x-0 top-0 h-1/3 bg-white' />
          <span className='absolute inset-x-0 top-1/3 h-1/3 bg-[#0039a6]' />
          <span className='absolute inset-x-0 bottom-0 h-1/3 bg-[#d52b1e]' />
        </span>
        <span className='shrink-0 text-sm font-semibold text-ink'>+7</span>
        <span className='h-5 w-px shrink-0 bg-line' />
        <input
          id={id}
          value={formatPhoneDigits(digits)}
          onChange={(event) => onChange(`+7 ${formatPhoneDigits(phoneDigits(event.target.value))}`.trim())}
          placeholder='900 000-00-00'
          type='tel'
          inputMode='tel'
          autoComplete='tel-national'
          required
          className='h-full min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted/60'
        />
      </div>
    </div>
  )
}

function ConfirmationTicket({
  bookingId,
  hotelName,
  roomName,
  checkIn,
  checkOut,
  guestsCount,
  total
}: {
  bookingId: string
  hotelName: string
  roomName: string
  checkIn: string
  checkOut: string
  guestsCount: number
  total: number
}) {
  const code = bookingId
    .slice(0, 8)
    .toUpperCase()
    .replace(/(.{4})/, '$1 ')

  return (
    <section
      role='status'
      aria-live='polite'
      className='overflow-hidden rounded-card border border-line bg-card shadow-[0_12px_35px_rgb(25_21_36_/_0.04)]'
    >
      <div className='h-1 bg-accent' />
      <div className='p-5'>
        <p className='text-[10px] font-semibold uppercase tracking-[0.16em] text-muted'>Бронирование</p>
        <h2 className='mt-2 text-2xl font-medium tracking-[-0.05em] text-ink'>Бронь подтверждена</h2>
        <p className='mt-1 text-xs leading-5 text-muted'>Номер закреплён за вами.</p>

        <div className='mt-5 border-y border-line py-4'>
          <p className='text-[9px] font-semibold uppercase tracking-[0.14em] text-muted'>Номер брони</p>
          <p className='mt-1.5 font-mono text-xl tracking-[0.12em] text-ink'>{code}</p>
        </div>

        <dl className='mt-4 space-y-2.5 text-xs'>
          <div className='flex items-start justify-between gap-4'>
            <dt className='shrink-0 text-muted'>Отель</dt>
            <dd className='text-right font-medium text-ink'>{hotelName}</dd>
          </div>
          <div className='flex items-start justify-between gap-4'>
            <dt className='shrink-0 text-muted'>Номер</dt>
            <dd className='text-right font-medium text-ink'>{roomName}</dd>
          </div>
          <div className='flex items-start justify-between gap-4'>
            <dt className='shrink-0 text-muted'>Даты</dt>
            <dd className='text-right font-medium text-ink'>
              {formatDate(checkIn)} — {formatDate(checkOut)}
            </dd>
          </div>
          <div className='flex items-start justify-between gap-4'>
            <dt className='shrink-0 text-muted'>Гости</dt>
            <dd className='text-right font-medium text-ink'>{guestsCount}</dd>
          </div>
        </dl>

        <div className='mt-5 flex items-end justify-between gap-4 border-t border-line pt-4'>
          <span className='text-xs text-muted'>Итого</span>
          <span className='text-lg font-semibold tracking-[-0.04em] text-ink'>{priceLabel(total)}</span>
        </div>

        <p className='mt-4 text-[10px] leading-4 text-muted'>Детали брони сохранены в аккаунте.</p>

        <Button asChild className='mt-5 h-11 w-full text-xs'>
          <Link to={routes.bookings.root}>Перейти к моим броням</Link>
        </Button>
      </div>
    </section>
  )
}

export function BookingCreateScreen() {
  const [searchParams] = useSearchParams()
  const roomId = searchParams.get('roomId') ?? ''
  const checkIn = searchParams.get('checkIn') ?? ''
  const checkOut = searchParams.get('checkOut') ?? ''
  const requestedGuests = Math.max(1, Number.parseInt(searchParams.get('guests') ?? '1', 10) || 1)
  const [room, setRoom] = useState<CatalogRoom | null>(null)
  const [hotel, setHotel] = useState<CatalogHotel | null>(null)
  const [guests, setGuests] = useState<GuestForm[]>(() => {
    const session = getAuthSession()
    return Array.from({ length: requestedGuests }, (_, index) =>
      index === 0 ? makeGuest('guest-account', session) : emptyGuest(index)
    )
  })
  const [loading, setLoading] = useState(true)
  const { images: roomImages } = useCatalogImages('room', room?.id ?? '', 1)
  const [error, setError] = useState('')
  const [availabilityError, setAvailabilityError] = useState('')
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [createdBookingId, setCreatedBookingId] = useState('')

  useEffect(() => {
    if (!roomId) {
      setError('Не выбран номер для бронирования.')
      setLoading(false)
      return
    }

    let active = true
    setLoading(true)

    async function load() {
      try {
        const loadedRoom = await getRoomById(roomId)
        if (!active) return
        const loadedHotel = await getHotelById(loadedRoom.hotelId)
        if (!active) return
        setRoom(loadedRoom)
        setHotel(loadedHotel)

        if (checkIn && checkOut && checkIn < checkOut) {
          const occupiedRoomIds = await loadOccupiedRoomIds(checkIn, checkOut).catch(() => null)
          if (!active) return
          if (occupiedRoomIds?.includes(loadedRoom.id)) {
            setAvailabilityError('Этот номер уже занят на выбранные даты.')
          }
        }
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : 'Не удалось загрузить данные брони.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void load()
    return () => {
      active = false
    }
  }, [checkIn, checkOut, roomId])

  function updateGuest(id: string, field: keyof Omit<GuestForm, 'id'>, value: string) {
    setGuests((current) => current.map((guest) => (guest.id === id ? { ...guest, [field]: value } : guest)))
  }

  function addGuest() {
    if (!room || guests.length >= room.specification.capacity) return
    setGuests((current) => [...current, emptyGuest(current.length)])
  }

  function removeGuest(id: string) {
    setGuests((current) => current.filter((guest) => guest.id !== id))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!room || !hotel) return

    if (!checkIn || !checkOut || checkIn >= checkOut) {
      setFormError('Выберите корректные даты проживания на странице номера.')
      return
    }

    const invalidGuest = guests.find(
      (guest) =>
        !guest.last_name.trim() ||
        !guest.first_name.trim() ||
        !guest.middle_name.trim() ||
        !guest.phone.trim() ||
        !guest.age ||
        Number(guest.age) < 18 ||
        Number(guest.age) > 100
    )

    if (invalidGuest) {
      setFormError('Заполните данные всех гостей. Возраст должен быть от 18 до 100 лет.')
      return
    }

    setFormError('')
    setSubmitting(true)

    try {
      const booking = await createBooking({
        hotelId: hotel.id,
        roomId: room.id,
        checkIn,
        checkOut,
        guests: guests.map((guest) => ({
          last_name: guest.last_name.trim(),
          first_name: guest.first_name.trim(),
          middle_name: guest.middle_name.trim(),
          phone: guest.phone.trim(),
          age: Number(guest.age)
        }))
      })
      setCreatedBookingId(booking.id)
    } catch (bookingError) {
      setFormError(bookingError instanceof Error ? bookingError.message : 'Не удалось создать бронь.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <AppLayout>
        <StatePanel
          variant='loading'
          title='Загружаем бронирование'
          description='Проверяем доступность номера и стоимость.'
        />
      </AppLayout>
    )
  }

  if (availabilityError) {
    return (
      <AppLayout>
        <StatePanel
          variant='error'
          title='Номер уже занят'
          description={`${availabilityError} Выберите другие даты или другой номер.`}
          action={
            <Button asChild>
              <Link to={`${routes.room.root}/${roomId}`}>Выбрать другие даты</Link>
            </Button>
          }
        />
      </AppLayout>
    )
  }

  if (!room || !hotel || error) {
    return (
      <AppLayout>
        <StatePanel
          variant='error'
          title='Не удалось оформить бронь'
          description={error || 'Не хватает данных для оформления.'}
          action={
            <Button asChild>
              <Link to={routes.rooms.root}>Вернуться к номерам</Link>
            </Button>
          }
        />
      </AppLayout>
    )
  }

  const nights = nightsBetween(checkIn, checkOut)
  const total = nights * room.price.amount
  const stars = hotel.classification.stars
  const propertyType =
    hotel.classification.propertyType === 'hotel'
      ? 'Отель'
      : hotel.classification.propertyType === 'apartment'
        ? 'Апартаменты'
        : 'Гостевой дом'

  return (
    <AppLayout>
      <div className='space-y-4'>
        <div className='flex items-center justify-between gap-3'>
          <Link
            to={`${routes.room.root}/${room.id}`}
            className='group inline-flex h-10 w-fit items-center gap-2 rounded-full border border-line bg-card py-1 pl-1 pr-4 text-[11px] font-medium text-ink shadow-[0_8px_20px_rgb(25_21_36_/_0.045)] transition-all duration-200 hover:border-accent/30 hover:text-accent-deep'
          >
            <span className='flex size-7 items-center justify-center rounded-full bg-ink text-white transition-transform duration-200 group-hover:-translate-x-0.5'>
              <ArrowLeft aria-hidden='true' className='size-3.5' />
            </span>
            К номеру
          </Link>
          <p className='text-[10px] font-semibold uppercase tracking-[0.14em] text-muted'>Безопасное оформление</p>
        </div>

        <div className='border-b border-line px-1 pb-5'>
          <h1 className='text-[clamp(1.9rem,4vw,3.6rem)] font-medium tracking-[-0.07em] text-ink'>Заполните данные</h1>
          <p className='mt-2 text-sm leading-6 text-muted'>
            Проверьте номер, заполните гостей и выберите способ оплаты.
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className='grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(20rem,1fr)] lg:items-start'>
            <div className='min-w-0 space-y-4'>
              <section className='rounded-card border border-line bg-card p-5 shadow-[0_12px_35px_rgb(25_21_36_/_0.04)] sm:p-7'>
                <div className='flex items-start justify-between gap-3'>
                  <div className='flex items-center gap-3'>
                    <span className='flex size-11 items-center justify-center rounded-xl bg-accent-soft text-accent-deep'>
                      <Star aria-hidden='true' className='size-5 fill-current' />
                    </span>
                    <div>
                      <p className='text-sm font-medium text-ink'>{hotel.address.city}</p>
                      <p className='mt-0.5 text-xs text-muted'>
                        {formatDate(checkIn)} — {formatDate(checkOut)} ·{' '}
                        {plural(guests.length, 'гость', 'гостя', 'гостей')}
                      </p>
                    </div>
                  </div>
                  <span className='text-[10px] text-muted'>{plural(nights, 'ночь', 'ночи', 'ночей')}</span>
                </div>

                <div className='mt-5 flex flex-col gap-5 border-t border-line pt-5 sm:flex-row sm:items-start sm:justify-between'>
                  <div className='min-w-0'>
                    <div className='flex items-center gap-2 text-amber-500'>
                      {Array.from({ length: 5 }).map((_, index) => (
                        <Star
                          key={index}
                          aria-hidden='true'
                          className={cn('size-4', index < stars ? 'fill-current' : 'fill-transparent text-line')}
                        />
                      ))}
                      <span className='text-[10px] font-medium text-muted'>{propertyType}</span>
                    </div>
                    <h2 className='mt-2 text-2xl font-medium tracking-[-0.05em] text-ink'>{hotel.details.name}</h2>
                    <p className='mt-1.5 max-w-[38rem] text-sm leading-6 text-muted'>{hotel.details.description}</p>
                    <p className='mt-3 flex items-start gap-2 text-xs leading-5 text-muted'>
                      <MapPin aria-hidden='true' className='mt-0.5 size-4 shrink-0 text-accent' />
                      {hotel.address.city}, {hotel.address.street}, {hotel.address.building}
                    </p>
                  </div>
                  <div className='relative h-32 w-full shrink-0 overflow-hidden rounded-xl bg-paper-deep sm:w-44'>
                    <AssetImage
                      src={roomImages[0]}
                      alt={room.details.name}
                      className='absolute inset-0 h-full w-full'
                    />
                    <span className='pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/55 via-transparent to-transparent' />
                    <span className='absolute bottom-3 left-4 text-[9px] font-semibold uppercase tracking-[0.12em] text-white/85'>
                      Номер
                    </span>
                  </div>
                </div>

                <div className='mt-5 grid grid-cols-2 gap-2 border-t border-line pt-4'>
                  <div>
                    <p className='text-[9px] font-semibold uppercase tracking-[0.12em] text-muted'>Заезд</p>
                    <p className='mt-1 text-sm font-medium text-ink'>{formatDate(checkIn)}</p>
                    <p className='text-[10px] text-muted'>после 15:00</p>
                  </div>
                  <div>
                    <p className='text-[9px] font-semibold uppercase tracking-[0.12em] text-muted'>Выезд</p>
                    <p className='mt-1 text-sm font-medium text-ink'>{formatDate(checkOut)}</p>
                    <p className='text-[10px] text-muted'>до 12:00</p>
                  </div>
                </div>

                <div className='mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4'>
                  <p className='text-xs text-muted'>
                    {plural(nights, 'ночь', 'ночи', 'ночей')} · {plural(guests.length, 'гость', 'гостя', 'гостей')} ·{' '}
                    {room.details.name}
                  </p>
                  <Link
                    to={`${routes.room.root}/${room.id}`}
                    className='text-xs font-medium text-accent-deep hover:text-accent'
                  >
                    Подробнее о номере
                  </Link>
                </div>
              </section>

              <section className='rounded-card border border-line bg-card p-5 shadow-[0_12px_35px_rgb(25_21_36_/_0.04)] sm:p-7'>
                <div className='flex items-end justify-between gap-3'>
                  <div>
                    <h2 className='text-xl font-medium tracking-[-0.04em] text-ink'>Гости</h2>
                    <p className='mt-1 text-xs text-muted'>Заполните данные для каждого гостя</p>
                  </div>
                  <span className='rounded-full border border-line bg-paper/60 px-2.5 py-1 text-[10px] font-medium text-muted'>
                    {guests.length} из {room.specification.capacity}
                  </span>
                </div>

                <div className='mt-4 space-y-3'>
                  {guests.map((guest, index) => (
                    <div key={guest.id} className='overflow-hidden rounded-2xl border border-line bg-card'>
                      <div className='flex items-center justify-between gap-3 bg-paper/45 px-4 py-3'>
                        <div className='flex min-w-0 items-center gap-3'>
                          <span className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-[10px] font-semibold text-accent-deep'>
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <div className='min-w-0'>
                            <p className='text-xs font-medium text-ink'>Гость {index + 1}</p>
                          </div>
                        </div>
                        <div className='flex shrink-0 items-center gap-2'>
                          {guests.length > 1 && (
                            <button
                              type='button'
                              onClick={() => removeGuest(guest.id)}
                              aria-label={`Удалить гостя ${index + 1}`}
                              className='flex size-7 items-center justify-center rounded-full text-muted transition-colors hover:bg-rose-50 hover:text-rose-600'
                            >
                              <X aria-hidden='true' className='size-3.5' />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className='grid gap-3 p-4 sm:grid-cols-2'>
                        <label className='block'>
                          <span className='field-label'>Фамилия</span>
                          <input
                            value={guest.last_name}
                            onChange={(event) => updateGuest(guest.id, 'last_name', event.target.value)}
                            className='field h-11'
                            autoComplete='family-name'
                            required
                          />
                        </label>
                        <label className='block'>
                          <span className='field-label'>Имя</span>
                          <input
                            value={guest.first_name}
                            onChange={(event) => updateGuest(guest.id, 'first_name', event.target.value)}
                            className='field h-11'
                            autoComplete='given-name'
                            required
                          />
                        </label>
                        <label className='block'>
                          <span className='field-label'>Отчество</span>
                          <input
                            value={guest.middle_name}
                            onChange={(event) => updateGuest(guest.id, 'middle_name', event.target.value)}
                            className='field h-11'
                            autoComplete='additional-name'
                            required
                          />
                        </label>
                        <label className='block'>
                          <span className='field-label'>Возраст</span>
                          <input
                            type='number'
                            min={18}
                            max={100}
                            value={guest.age}
                            onChange={(event) => updateGuest(guest.id, 'age', event.target.value)}
                            className='field h-11'
                            required
                          />
                        </label>
                        <div className='sm:col-span-2'>
                          <GuestPhoneField
                            id={`guest-phone-${guest.id}`}
                            value={guest.phone}
                            onChange={(value) => updateGuest(guest.id, 'phone', value)}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {guests.length < room.specification.capacity && (
                  <button
                    type='button'
                    onClick={addGuest}
                    className='mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-accent/30 bg-accent-soft/25 px-4 py-4 text-xs font-medium text-accent-deep transition-colors hover:bg-accent-soft/55'
                  >
                    <Plus aria-hidden='true' className='size-4' />
                    Добавить ещё гостя
                    <span className='text-[10px] font-normal text-muted'>до {room.specification.capacity}</span>
                  </button>
                )}
              </section>
            </div>

            <aside className='space-y-4 lg:sticky lg:top-24 lg:self-start'>
              <HotelMap hotel={hotel} priceFrom={room.price.amount} />

              <section className='rounded-card border border-line bg-card p-5 shadow-[0_12px_35px_rgb(25_21_36_/_0.04)]'>
                {createdBookingId ? (
                  <ConfirmationTicket
                    bookingId={createdBookingId}
                    hotelName={hotel.details.name}
                    roomName={room.details.name}
                    checkIn={checkIn}
                    checkOut={checkOut}
                    guestsCount={guests.length}
                    total={total}
                  />
                ) : (
                  <>
                    <h2 className='text-xl font-medium tracking-[-0.04em] text-ink'>Проверьте бронирование</h2>
                    <p className='mt-1 text-xs leading-5 text-muted'>Стоимость и условия проживания</p>

                    <div className='mt-4 rounded-xl border border-line bg-paper/45 px-4 py-3 text-xs leading-5 text-muted'>
                      Онлайн-оплата пока недоступна. Бронь подтвердится сразу, оплата — по согласованию при заселении.
                    </div>

                    <div className='mt-5 space-y-2 border-t border-line pt-4 text-xs text-muted'>
                      <div className='flex items-center justify-between gap-3'>
                        <span>
                          {priceLabel(room.price.amount)} × {plural(nights, 'ночь', 'ночи', 'ночей')}
                        </span>
                        <span className='font-medium text-ink'>{priceLabel(room.price.amount * nights)}</span>
                      </div>
                      <div className='flex items-center justify-between gap-3 text-sm'>
                        <span className='font-medium text-ink'>Итого</span>
                        <span className='text-xl font-semibold tracking-[-0.04em] text-ink'>{priceLabel(total)}</span>
                      </div>
                    </div>

                    {formError && (
                      <p className='mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs leading-5 text-rose-700'>
                        {formError}
                      </p>
                    )}

                    <Button type='submit' disabled={submitting} className='mt-4 h-12 w-full text-sm'>
                      {submitting ? (
                        <>
                          <Loader2 aria-hidden='true' className='size-4 animate-spin' />
                          Оформляем…
                        </>
                      ) : (
                        'Подтвердить бронирование'
                      )}
                    </Button>
                  </>
                )}
              </section>
            </aside>
          </div>
        </form>
      </div>
    </AppLayout>
  )
}
