import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { ArrowLeft, BedDouble, CalendarDays } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { routes } from '@/application/core/config'
import {
  analyticsPeriod,
  createAdminRoom,
  loadAdminBookings,
  loadAdminHotels,
  loadAdminRooms,
  loadAnalyticsMonthlyAdr,
  loadAnalyticsMonthlyNights,
  loadAnalyticsMonthlyRevenue,
  loadAnalyticsStatuses,
  updateAdminRoom,
  type AdminBooking,
  type AdminHotel,
  type AdminRoom,
  type AdminRoomInput,
  type AnalyticsMonthlyAdr,
  type AnalyticsMonthlyNights,
  type AnalyticsMonthlyRevenue,
  type AnalyticsStatus,
  type RoomCategory
} from '@/application/modules/admin/api/admin.api'
import { monthlyPoints, percentagePoints, statusSlices } from '@/application/modules/admin/data/analytics-data'
import { AreaTrendChart, BarsChart, ChartCard, StatusBreakdown } from '@/application/modules/admin/ui/analytics-charts'
import { AdminDateRangePicker } from '@/application/modules/admin/ui/admin-date-range-picker'
import { AdminPagination } from '@/application/modules/admin/ui/admin-pagination'
import { BookingStatusPill } from '@/application/modules/admin/ui/booking-status-pill'
import { EmptyState, Field, InlineNotice, SkeletonRows, SubmitButton, TextArea } from '@/application/modules/admin/ui/admin-ui'
import { roomCategoryLabels } from '@/application/modules/admin/ui/hotel-constants'
import type { BookingStatus } from '@/application/modules/bookings/api'
import { MediaManager } from '@/application/modules/admin/ui/media-manager'
import { Button } from '@/library/ui'
import { cn } from '@/library/utils'

type BookingStatusFilter = 'all' | BookingStatus

const bookingStatusTabs: Array<{ value: BookingStatusFilter; label: string }> = [
  { value: 'all', label: 'Все' },
  { value: 'confirmed', label: 'Подтверждены' },
  { value: 'completed', label: 'Завершены' },
  { value: 'cancelled', label: 'Отменены' },
  { value: 'pending', label: 'Ожидают' }
]

type RoomForm = {
  name: string
  description: string
  category: RoomCategory
  capacity: string
  area: string
  price: string
}

const emptyRoomForm: RoomForm = {
  name: '',
  description: '',
  category: 'standard',
  capacity: '2',
  area: '24',
  price: '5000'
}

function toForm(room: AdminRoom): RoomForm {
  return {
    name: room.details.name,
    description: room.details.description,
    category: room.specification.category as RoomCategory,
    capacity: String(room.specification.capacity),
    area: String(room.specification.area),
    price: String(room.price.amount)
  }
}

function toInput(hotelId: string, form: RoomForm): AdminRoomInput {
  return {
    hotel_id: hotelId,
    details: { name: form.name.trim(), description: form.description.trim() },
    specification: {
      category: form.category,
      capacity: Number(form.capacity),
      area: Number(form.area)
    },
    price: { amount: Number(form.price) }
  }
}

export function AdminRoomEditorScreen() {
  const { hotelId, roomId } = useParams()
  const navigate = useNavigate()
  const editing = Boolean(roomId)
  const [hotel, setHotel] = useState<AdminHotel | null>(null)
  const [room, setRoom] = useState<AdminRoom | null>(null)
  const [form, setForm] = useState<RoomForm>(emptyRoomForm)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [activeTab, setActiveTab] = useState<'details' | 'bookings' | 'analytics'>('details')
  const [bookings, setBookings] = useState<AdminBooking[]>([])
  const [bookingStatus, setBookingStatus] = useState<BookingStatusFilter>('all')
  const [bookingDateFrom, setBookingDateFrom] = useState('')
  const [bookingDateTo, setBookingDateTo] = useState('')
  const [bookingPage, setBookingPage] = useState(1)
  const analyticsRange = useMemo(() => analyticsPeriod(12), [])
  const [analyticsRevenue, setAnalyticsRevenue] = useState<AnalyticsMonthlyRevenue[]>([])
  const [analyticsAdr, setAnalyticsAdr] = useState<AnalyticsMonthlyAdr[]>([])
  const [analyticsNights, setAnalyticsNights] = useState<AnalyticsMonthlyNights[]>([])
  const [analyticsStatuses, setAnalyticsStatuses] = useState<AnalyticsStatus[]>([])
  const [analyticsLoading, setAnalyticsLoading] = useState(false)

  useEffect(() => {
    if (!hotelId) return
    setLoading(true)
    void Promise.all([
      loadAdminHotels(),
      loadAdminRooms(hotelId),
      roomId ? loadAdminBookings({ hotelId, roomId }) : Promise.resolve(null)
    ])
      .then(([hotelPage, roomPage, bookingPage]) => {
        const foundHotel = hotelPage.items.find((item) => item.id === hotelId) ?? null
        const foundRoom = roomId ? roomPage.items.find((item) => item.id === roomId) ?? null : null
        setHotel(foundHotel)
        setRoom(foundRoom)
        setBookings(bookingPage?.items ?? [])
        setForm(foundRoom ? toForm(foundRoom) : emptyRoomForm)
        setActiveTab('details')
        setBookingStatus('all')
        setBookingDateFrom('')
        setBookingDateTo('')
        setBookingPage(1)
        if (!foundHotel) setError('Отель не найден.')
        else if (editing && !foundRoom) setError('Номер не найден.')
      })
      .catch((requestError) => setError(requestError instanceof Error ? requestError.message : 'Не удалось загрузить номер.'))
      .finally(() => setLoading(false))
  }, [editing, hotelId, roomId])

  useEffect(() => {
    document.title = editing ? 'Редактирование номера — InnStack' : 'Новый номер — InnStack'
  }, [editing])

  useEffect(() => {
    if (activeTab !== 'analytics' || !hotelId || !roomId) return
    let active = true
    setAnalyticsLoading(true)
    const filters = { ...analyticsRange, hotelId, roomId }
    Promise.all([
      loadAnalyticsMonthlyRevenue(filters),
      loadAnalyticsMonthlyAdr(filters),
      loadAnalyticsMonthlyNights(filters),
      loadAnalyticsStatuses(filters)
    ])
      .then(([revenue, adr, nights, statuses]) => {
        if (!active) return
        setAnalyticsRevenue(revenue)
        setAnalyticsAdr(adr)
        setAnalyticsNights(nights)
        setAnalyticsStatuses(statuses)
      })
      .catch((requestError) => {
        if (active) setError(requestError instanceof Error ? requestError.message : 'Не удалось загрузить аналитику номера.')
      })
      .finally(() => {
        if (active) setAnalyticsLoading(false)
      })
    return () => {
      active = false
    }
  }, [activeTab, hotelId, roomId, analyticsRange])

  const analyticsRevenuePoints = useMemo(
    () => monthlyPoints(analyticsRevenue, analyticsRange.dateFrom, analyticsRange.dateTo, (row) => row.revenue.amount),
    [analyticsRevenue, analyticsRange]
  )
  const analyticsAdrPoints = useMemo(
    () => monthlyPoints(analyticsAdr, analyticsRange.dateFrom, analyticsRange.dateTo, (row) => row.adr.amount),
    [analyticsAdr, analyticsRange]
  )
  const analyticsOccupancyPoints = useMemo(
    () => percentagePoints(analyticsNights, analyticsRange.dateFrom, analyticsRange.dateTo),
    [analyticsNights, analyticsRange]
  )
  const analyticsStatusItems = useMemo(() => statusSlices(analyticsStatuses), [analyticsStatuses])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!hotelId) return
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const input = toInput(hotelId, form)
      const saved = editing && room ? await updateAdminRoom(room.id, input) : await createAdminRoom(input)
      if (editing) {
        setRoom(saved)
        setForm(toForm(saved))
        setNotice('Изменения сохранены.')
      } else {
        navigate(`/admin/hotels/${hotelId}/rooms/${saved.id}/edit`, { replace: true })
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Не удалось сохранить номер.')
    } finally {
      setSaving(false)
    }
  }

  const cancelTo = hotelId ? `/admin/hotels/${hotelId}` : routes.admin_hotels.root
  const bookingPageSize = 20
  const filteredBookings = bookings.filter((booking) => {
    if (bookingStatus !== 'all' && booking.status !== bookingStatus) return false
    if (bookingDateFrom && booking.reservation.checkIn < bookingDateFrom) return false
    if (bookingDateTo && booking.reservation.checkIn > bookingDateTo) return false
    return true
  })
  const bookingPageCount = Math.max(1, Math.ceil(filteredBookings.length / bookingPageSize))
  const currentBookingPage = Math.min(bookingPage, bookingPageCount)
  const bookingPageStart = (currentBookingPage - 1) * bookingPageSize
  const bookingPageEnd = Math.min(bookingPageStart + bookingPageSize, filteredBookings.length)
  const bookingPageItems = filteredBookings.slice(bookingPageStart, bookingPageStart + bookingPageSize)

  useEffect(() => {
    if (bookingPage > bookingPageCount) setBookingPage(bookingPageCount)
  }, [bookingPage, bookingPageCount])


  if (loading) return <div className='mx-auto w-full max-w-[1040px]'><SkeletonRows rows={4} /></div>

  if (!hotel || (editing && !room)) {
    return (
      <div className='mx-auto w-full max-w-[1040px] space-y-4'>
        <Link to={cancelTo} className='inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink'><ArrowLeft className='size-3.5' /> К отелю</Link>
        {error && <InlineNotice tone='error'>{error}</InlineNotice>}
        <EmptyState icon={<BedDouble className='size-5' />} title='Номер не найден' description='Вернитесь к отелю и выберите другой номер.' action={<Button asChild size='sm'><Link to={cancelTo}>К отелю</Link></Button>} />
      </div>
    )
  }

  return (
    <div className='mx-auto w-full max-w-[1040px] space-y-5 pb-28 sm:pb-4'>
      <Link to={cancelTo} className='inline-flex items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-ink'>
        <ArrowLeft aria-hidden='true' className='size-3.5' /> К отелю
      </Link>

      <header className='flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between'>
        <div className='min-w-0'>
          <p className='truncate text-[10px] font-semibold uppercase tracking-[0.16em] text-accent-deep'>{hotel.details.name}</p>
          <h1 className='mt-2 text-[clamp(2rem,3.4vw,3rem)] font-medium leading-[0.98] tracking-[-0.06em] text-ink'>{editing && room ? room.details.name : 'Новый номер'}</h1>
          <p className='mt-2 text-xs leading-5 text-muted'>{activeTab === 'details' ? 'Параметры, цена и фотографии номера.' : activeTab === 'bookings' ? 'История бронирований этого номера.' : 'Аналитика по номеру.'}</p>
        </div>
        {activeTab === 'details' && (
          <div className='hidden shrink-0 items-center gap-2 sm:flex'>
            <Button asChild variant='secondary' size='sm' className='rounded-lg'><Link to={cancelTo}>Отмена</Link></Button>
            <SubmitButton form='room-page-form' size='sm' className='rounded-lg' loading={saving}>Сохранить</SubmitButton>
          </div>
        )}
      </header>

      {error && <InlineNotice tone='error' onClose={() => setError('')}>{error}</InlineNotice>}
      {notice && <InlineNotice tone='success' onClose={() => setNotice('')}>{notice}</InlineNotice>}

      {editing && room && (
        <div className='grid w-full grid-cols-3 gap-1 rounded-lg border border-line bg-paper p-1 sm:flex sm:w-fit'>
          <button type='button' onClick={() => setActiveTab('details')} className={cn('h-9 rounded-lg px-3 text-xs font-medium transition-colors', activeTab === 'details' ? 'bg-ink text-white shadow-sm' : 'text-muted hover:text-ink')}>Параметры</button>
          <button type='button' onClick={() => setActiveTab('bookings')} className={cn('h-9 rounded-lg px-3 text-xs font-medium transition-colors', activeTab === 'bookings' ? 'bg-ink text-white shadow-sm' : 'text-muted hover:text-ink')}>Бронирования</button>
          <button type='button' onClick={() => setActiveTab('analytics')} className={cn('h-9 rounded-lg px-3 text-xs font-medium transition-colors', activeTab === 'analytics' ? 'bg-ink text-white shadow-sm' : 'text-muted hover:text-ink')}>Аналитика</button>
        </div>
      )}

      {activeTab === 'details' ? (
        <>
      <form id='room-page-form' className='space-y-4' onSubmit={handleSubmit}>
        <div className='grid gap-4 lg:grid-cols-2'>
          <section className='rounded-xl border border-line bg-card p-4 sm:p-5'>
            <div className='mb-4'>
              <h2 className='text-base font-medium tracking-[-0.03em] text-ink'>Номер</h2>
              <p className='mt-1 text-[11px] text-muted'>Название и описание для гостей</p>
            </div>
            <div className='space-y-4'>
              <Field label='Название' value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder='Например, Делюкс с видом на город' required />
              <TextArea label='Описание' value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder='Что важно знать о номере: вид, мебель, особенности.' required />
            </div>
          </section>

          <section className='rounded-xl border border-line bg-card p-4 sm:p-5'>
            <div className='mb-4'>
              <h2 className='text-base font-medium tracking-[-0.03em] text-ink'>Параметры</h2>
              <p className='mt-1 text-[11px] text-muted'>Вместимость, площадь и стоимость</p>
            </div>
            <div className='space-y-4'>
              <div>
                <span className='field-label'>Категория</span>
                <div className='grid grid-cols-4 rounded-lg border border-line bg-paper p-1'>
                  {(Object.entries(roomCategoryLabels) as Array<[RoomCategory, string]>).map(([value, label]) => (
                    <button
                      key={value}
                      type='button'
                      onClick={() => setForm({ ...form, category: value })}
                      className={cn('h-9 rounded-lg px-1 text-[11px] font-medium transition-colors', form.category === value ? 'bg-ink text-white shadow-sm' : 'text-muted hover:text-ink')}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div className='grid gap-3 sm:grid-cols-3'>
                <Field label='Гостей' type='number' min='1' max='12' value={form.capacity} onChange={(event) => setForm({ ...form, capacity: event.target.value })} required />
                <Field label='Площадь, м²' type='number' min='1' value={form.area} onChange={(event) => setForm({ ...form, area: event.target.value })} required />
                <Field label='Цена, ₽' type='number' min='0' step='100' value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} required />
              </div>
            </div>
          </section>
        </div>

        {editing && room && (
          <section className='rounded-xl border border-line bg-card p-4 sm:p-5'>
            <div className='mb-4'>
              <h2 className='text-base font-medium tracking-[-0.03em] text-ink'>Фотографии номера</h2>
              <p className='mt-1 text-[11px] text-muted'>Добавьте 2–5 кадров для карточки номера</p>
            </div>
            <MediaManager targetType='room' targetId={room.id} />
          </section>
        )}
      </form>

      <div className='sticky bottom-2 z-20 flex gap-2 rounded-xl border border-line bg-card/95 p-2.5 shadow-[0_12px_32px_rgb(25_21_36_/_0.08)] backdrop-blur sm:hidden'>
        <Button asChild variant='secondary' size='sm' className='h-11 flex-1 rounded-lg'><Link to={cancelTo}>Отмена</Link></Button>
        <SubmitButton form='room-page-form' size='sm' className='h-11 flex-1 rounded-lg' loading={saving}>Сохранить</SubmitButton>
      </div>
        </>
      ) : activeTab === 'bookings' ? (
        <section className='overflow-hidden rounded-xl border border-line bg-card'>
          <div className='border-b border-line px-4 py-3'>
            <h2 className='text-base font-medium tracking-[-0.03em] text-ink'>Бронирования</h2>
            <p className='mt-0.5 text-[11px] text-muted'>{bookings.length} {pluralLabel(bookings.length, 'бронь', 'брони', 'броней')} этого номера</p>
          </div>

          <div className='flex flex-col gap-2 border-b border-line px-4 py-2.5 lg:flex-row lg:items-center lg:justify-between'>
            <div className='flex gap-6 overflow-x-auto' role='group' aria-label='Фильтр по статусу'>
              {bookingStatusTabs.map((tab) => (
                <button key={tab.value} type='button' onClick={() => { setBookingStatus(tab.value); setBookingPage(1) }} aria-pressed={bookingStatus === tab.value} className={cn('relative h-9 shrink-0 text-xs font-medium transition-colors', bookingStatus === tab.value ? 'text-ink' : 'text-muted hover:text-ink')}>
                  {tab.label}
                  {bookingStatus === tab.value && <span className='absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-ink' />}
                </button>
              ))}
            </div>
            <div className='shrink-0 lg:pl-3'>
              <AdminDateRangePicker from={bookingDateFrom} to={bookingDateTo} onChange={(from, to) => { setBookingDateFrom(from); setBookingDateTo(to); setBookingPage(1) }} />
            </div>
          </div>

          {filteredBookings.length === 0 ? (
            <div className='p-4'>
              <EmptyState
                icon={<CalendarDays className='size-5' />}
                title='Бронирований нет'
                description='По выбранным фильтрам ничего не нашлось.'
                action={bookingStatus !== 'all' || bookingDateFrom || bookingDateTo ? (
                  <button type='button' onClick={() => { setBookingStatus('all'); setBookingDateFrom(''); setBookingDateTo(''); setBookingPage(1) }} className='inline-flex h-9 items-center rounded-lg border border-line bg-card px-3 text-xs font-medium text-ink transition-colors hover:border-ink/30 hover:bg-paper'>Сбросить фильтры</button>
                ) : undefined}
              />
            </div>
          ) : (
            <>
              <div className='divide-y divide-line/70'>
                {bookingPageItems.map((booking) => {
                  const guest = bookingGuestName(booking)
                  const stayNights = bookingNights(booking.reservation.checkIn, booking.reservation.checkOut)
                  return (
                    <article key={booking.id} className='flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center'>
                      <div className='flex min-w-0 flex-1 items-start gap-3'>
                        <div className='flex w-12 shrink-0 flex-col items-center rounded-lg bg-paper py-2'>
                          <span className='text-[9px] uppercase tracking-[0.1em] text-muted'>{bookingDateMonth(booking.reservation.checkIn)}</span>
                          <span className='mt-0.5 text-lg font-semibold leading-none text-ink'>{bookingDateDay(booking.reservation.checkIn)}</span>
                        </div>
                        <div className='min-w-0'>
                          <Link to={`/admin/users/${booking.accountId}`} className='block truncate text-sm font-medium text-ink transition-colors hover:text-accent-deep'>{guest}</Link>
                          <p className='truncate text-[10px] text-muted'>{booking.guests[0]?.phone ?? '—'}</p>
                          <p className='mt-1 text-[10px] text-muted'>{bookingDateShort(booking.reservation.checkIn)} → {bookingDateShort(booking.reservation.checkOut)} · {bookingNightsLabel(stayNights)}</p>
                        </div>
                      </div>
                      <div className='flex items-center justify-between gap-3 pl-[60px] sm:flex-col sm:items-end sm:pl-0'>
                        <p className='text-sm font-semibold tabular-nums text-ink'>{moneyLabel(booking.total.amount)}</p>
                        <BookingStatusPill status={booking.status} />
                      </div>
                    </article>
                  )
                })}
              </div>
              <AdminPagination page={currentBookingPage} pageCount={bookingPageCount} pageStart={bookingPageStart} pageEnd={bookingPageEnd} total={filteredBookings.length} pageSize={bookingPageSize} onPageChange={setBookingPage} ariaLabel='Пагинация бронирований номера' className='border-t border-line' />
            </>
          )}
        </section>
      ) : (
        <div className='space-y-4'>
          <div className='grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(260px,0.75fr)]'>
            <ChartCard title='Выручка номера' hint='За последние 12 месяцев'>
              {analyticsLoading ? (
                <SkeletonRows rows={4} />
              ) : (
                <AreaTrendChart data={analyticsRevenuePoints} formatValue={moneyLabel} primaryLabel='Выручка' />
              )}
            </ChartCard>
            <ChartCard title='Статусы броней' hint='Распределение по номеру'>
              {analyticsLoading ? (
                <SkeletonRows rows={4} />
              ) : (
                <StatusBreakdown slices={analyticsStatusItems} centerLabel='броней номера' formatValue={(value) => String(value)} />
              )}
            </ChartCard>
          </div>
          <div className='grid gap-4 xl:grid-cols-2'>
            <ChartCard title='Загрузка номера' hint='Процент занятых ночей'>
              {analyticsLoading ? (
                <SkeletonRows rows={4} />
              ) : (
                <BarsChart data={analyticsOccupancyPoints} formatValue={(value) => `${value}%`} axisLabel='Загрузка номера по месяцам' />
              )}
            </ChartCard>
            <ChartCard title='ADR номера' hint='Средняя стоимость ночи'>
              {analyticsLoading ? (
                <SkeletonRows rows={4} />
              ) : (
                <BarsChart data={analyticsAdrPoints} formatValue={moneyLabel} axisLabel='ADR номера по месяцам' />
              )}
            </ChartCard>
          </div>
        </div>
      )}
    </div>
  )
}

function pluralLabel(value: number, one: string, few: string, many: string) {
  const mod10 = value % 10
  const mod100 = value % 100
  if (mod10 === 1 && mod100 !== 11) return one
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few
  return many
}

function bookingGuestName(booking: AdminBooking) {
  const guest = booking.guests[0]
  if (!guest) return 'Без гостя'
  return [guest.lastName, guest.firstName].filter(Boolean).join(' ') || 'Гость'
}

function bookingDate(value: string) {
  return new Date(`${value}T00:00:00Z`)
}

function bookingDateShort(value: string) {
  return bookingDate(value).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })
}

function bookingDateDay(value: string) {
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric' }).format(bookingDate(value))
}

function bookingDateMonth(value: string) {
  return new Intl.DateTimeFormat('ru-RU', { month: 'short' }).format(bookingDate(value))
}

function bookingNights(checkIn: string, checkOut: string) {
  return Math.max(1, Math.round((bookingDate(checkOut).getTime() - bookingDate(checkIn).getTime()) / 86_400_000))
}

function bookingNightsLabel(value: number) {
  return `${value} ${pluralLabel(value, 'ночь', 'ночи', 'ночей')}`
}

function moneyLabel(value: number) {
  return `${value.toLocaleString('ru-RU')} ₽`
}
