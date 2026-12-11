import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  ArrowUpRight,
  BedDouble,
  Building2,
  CalendarDays,
  MapPin,
  Pencil,
  Plus,
  Star
} from 'lucide-react'
import { Link, useParams } from 'react-router-dom'

import { routes } from '@/application/core/config'
import {
  analyticsPeriod,
  loadAdminBookings,
  loadAdminHotels,
  loadAdminRooms,
  loadAnalyticsMonthlyAdr,
  loadAnalyticsMonthlyRevenue,
  loadAnalyticsStatuses,
  loadAnalyticsTopRoomsBookings,
  loadAnalyticsTopRoomsRevenue,
  type AdminBooking,
  type AdminHotel,
  type AdminRoom,
  type AnalyticsMonthlyAdr,
  type AnalyticsMonthlyRevenue,
  type AnalyticsRoomBookings,
  type AnalyticsRoomRevenue,
  type AnalyticsStatus
} from '@/application/modules/admin/api/admin.api'
import { monthlyPoints, roomRanks, statusSlices } from '@/application/modules/admin/data/analytics-data'
import { AreaTrendChart, BarsChart, ChartCard, StatusBreakdown, RankBars } from '@/application/modules/admin/ui/analytics-charts'
import { AdminHotelMap } from '@/application/modules/admin/ui/admin-hotel-map'
import { AdminDateRangePicker } from '@/application/modules/admin/ui/admin-date-range-picker'
import { AdminPhoto } from '@/application/modules/admin/ui/admin-photo'
import { AdminPagination } from '@/application/modules/admin/ui/admin-pagination'
import { BookingStatusPill } from '@/application/modules/admin/ui/booking-status-pill'
import { EmptyState, InlineNotice, SkeletonRows } from '@/application/modules/admin/ui/admin-ui'
import { propertyTypeLabels, roomCategoryLabels } from '@/application/modules/admin/ui/hotel-constants'
import { loadReviews } from '@/application/modules/reviews'
import type { BookingStatus } from '@/application/modules/bookings/api'
import { useCatalogImages } from '@/application/modules/hotels/ui/catalog-images'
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

type Rating = {
  average: number
  total: number
}

export function AdminHotelScreen() {
  const { hotelId } = useParams()
  const [hotel, setHotel] = useState<AdminHotel | null>(null)
  const [rooms, setRooms] = useState<AdminRoom[]>([])
  const [hotelRating, setHotelRating] = useState<Rating | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [descriptionOpen, setDescriptionOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<'rooms' | 'bookings' | 'analytics' | 'about' | 'map'>('rooms')
  const [roomPage, setRoomPage] = useState(1)
  const [bookings, setBookings] = useState<AdminBooking[]>([])
  const [bookingStatus, setBookingStatus] = useState<BookingStatusFilter>('all')
  const [bookingDateFrom, setBookingDateFrom] = useState('')
  const [bookingDateTo, setBookingDateTo] = useState('')
  const [bookingPage, setBookingPage] = useState(1)
  const analyticsRange = useMemo(() => analyticsPeriod(12), [])
  const [analyticsRevenue, setAnalyticsRevenue] = useState<AnalyticsMonthlyRevenue[]>([])
  const [analyticsAdr, setAnalyticsAdr] = useState<AnalyticsMonthlyAdr[]>([])
  const [analyticsStatuses, setAnalyticsStatuses] = useState<AnalyticsStatus[]>([])
  const [analyticsRoomRevenue, setAnalyticsRoomRevenue] = useState<AnalyticsRoomRevenue[]>([])
  const [analyticsRoomBookings, setAnalyticsRoomBookings] = useState<AnalyticsRoomBookings[]>([])
  const [analyticsLoading, setAnalyticsLoading] = useState(false)

  async function load() {
    if (!hotelId) return
    setLoading(true)
    setError('')
    try {
      const [hotelPage, roomPage, reviewPage, bookingPageData] = await Promise.all([
        loadAdminHotels(),
        loadAdminRooms(hotelId),
        loadReviews('hotel', hotelId, 1).catch(() => null),
        loadAdminBookings({ hotelId })
      ])
      const found = hotelPage.items.find((item) => item.id === hotelId) ?? null
      setHotel(found)
      setRooms(roomPage.items)
      setHotelRating(reviewPage ? { average: reviewPage.averageRating, total: reviewPage.total } : null)
      setBookings(bookingPageData.items)
      setDescriptionOpen(false)
      setActiveTab('rooms')
      setRoomPage(1)
      setBookingStatus('all')
      setBookingDateFrom('')
      setBookingDateTo('')
      setBookingPage(1)
      if (!found) setError('Отель не найден.')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Не удалось загрузить отель.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [hotelId])

  useEffect(() => {
    if (hotel) document.title = `${hotel.details.name} — InnStack`
  }, [hotel])

  useEffect(() => {
    if (activeTab !== 'analytics' || !hotelId) return
    let active = true
    setAnalyticsLoading(true)
    const filters = { ...analyticsRange, hotelId }
    Promise.all([
      loadAnalyticsMonthlyRevenue(filters),
      loadAnalyticsMonthlyAdr(filters),
      loadAnalyticsStatuses(filters),
      loadAnalyticsTopRoomsRevenue(filters),
      loadAnalyticsTopRoomsBookings(filters)
    ])
      .then(([revenue, adr, statuses, roomRevenue, roomBookings]) => {
        if (!active) return
        setAnalyticsRevenue(revenue)
        setAnalyticsAdr(adr)
        setAnalyticsStatuses(statuses)
        setAnalyticsRoomRevenue(roomRevenue)
        setAnalyticsRoomBookings(roomBookings)
      })
      .catch((requestError) => {
        if (active) setError(requestError instanceof Error ? requestError.message : 'Не удалось загрузить аналитику отеля.')
      })
      .finally(() => {
        if (active) setAnalyticsLoading(false)
      })
    return () => {
      active = false
    }
  }, [activeTab, hotelId, analyticsRange])

  const analyticsRevenuePoints = useMemo(
    () => monthlyPoints(analyticsRevenue, analyticsRange.dateFrom, analyticsRange.dateTo, (row) => row.revenue.amount),
    [analyticsRevenue, analyticsRange]
  )
  const analyticsAdrPoints = useMemo(
    () => monthlyPoints(analyticsAdr, analyticsRange.dateFrom, analyticsRange.dateTo, (row) => row.adr.amount),
    [analyticsAdr, analyticsRange]
  )
  const analyticsStatusItems = useMemo(() => statusSlices(analyticsStatuses), [analyticsStatuses])
  const analyticsRoomItems = useMemo(
    () => roomRanks(analyticsRoomRevenue, analyticsRoomBookings),
    [analyticsRoomRevenue, analyticsRoomBookings]
  )

  const priceBounds = useMemo(() => {
    if (rooms.length === 0) return { min: 0, max: 0 }
    const prices = rooms.map((room) => room.price.amount)
    return { min: Math.min(...prices), max: Math.max(...prices) }
  }, [rooms])

  const mapMarkers = useMemo(
    () =>
      hotel
        ? [{
            hotelId: hotel.id,
            name: hotel.details.name,
            stars: hotel.classification.stars,
            latitude: hotel.address.latitude,
            longitude: hotel.address.longitude
          }]
        : [],
    [hotel]
  )

  const roomPageSize = 20
  const roomPageCount = Math.max(1, Math.ceil(rooms.length / roomPageSize))
  const currentRoomPage = Math.min(roomPage, roomPageCount)
  const roomPageStart = (currentRoomPage - 1) * roomPageSize
  const roomPageEnd = Math.min(roomPageStart + roomPageSize, rooms.length)
  const roomPageItems = rooms.slice(roomPageStart, roomPageStart + roomPageSize)
  const roomById = useMemo(() => new Map(rooms.map((room) => [room.id, room])), [rooms])
  const bookingPageSize = 20
  const filteredHotelBookings = useMemo(() => {
    return bookings.filter((booking) => {
      if (bookingStatus !== 'all' && booking.status !== bookingStatus) return false
      if (bookingDateFrom && booking.reservation.checkIn < bookingDateFrom) return false
      if (bookingDateTo && booking.reservation.checkIn > bookingDateTo) return false
      return true
    })
  }, [bookingDateFrom, bookingDateTo, bookingStatus, bookings])
  const bookingPageCount = Math.max(1, Math.ceil(filteredHotelBookings.length / bookingPageSize))
  const currentBookingPage = Math.min(bookingPage, bookingPageCount)
  const bookingPageStart = (currentBookingPage - 1) * bookingPageSize
  const bookingPageEnd = Math.min(bookingPageStart + bookingPageSize, filteredHotelBookings.length)
  const bookingPageItems = filteredHotelBookings.slice(bookingPageStart, bookingPageStart + bookingPageSize)


  useEffect(() => {
    if (roomPage > roomPageCount) setRoomPage(roomPageCount)
  }, [roomPage, roomPageCount])

  useEffect(() => {
    if (bookingPage > bookingPageCount) setBookingPage(bookingPageCount)
  }, [bookingPage, bookingPageCount])

  if (loading) {
    return <div className='space-y-4'><SkeletonRows rows={5} /></div>
  }

  if (!hotel) {
    return (
      <div className='space-y-4'>
        <Link to={routes.admin_hotels.root} className='inline-flex items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-ink'>
          <ArrowLeft aria-hidden='true' className='size-3.5' /> Все отели
        </Link>
        {error && <InlineNotice tone='error'>{error}</InlineNotice>}
        <EmptyState
          icon={<Building2 aria-hidden='true' className='size-5' />}
          title='Отель не найден'
          description='Возможно, он был удалён или ссылка устарела.'
          action={<Button size='sm' className='rounded-lg' onClick={() => void load()}>Попробовать снова</Button>}
        />
      </div>
    )
  }

  const minRoomPrice = rooms.length > 0 ? priceBounds.min : null

  const mapsUrl = `https://yandex.ru/maps/?ll=${hotel.address.longitude},${hotel.address.latitude}&z=16&pt=${hotel.address.longitude},${hotel.address.latitude}`

  return (
    <div className='space-y-5'>
      <header className='flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between'>
        <div className='min-w-0'>
          <p className='flex flex-wrap items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-muted'>
            {propertyTypeLabels[hotel.classification.propertyType] ?? hotel.classification.propertyType}
            <span className='size-1 rounded-full bg-line' />
            {hotel.address.city}
            <span className='size-1 rounded-full bg-line' />
            <span className='flex items-center gap-1 text-ink'><Star aria-hidden='true' className='size-3 fill-accent text-accent' /> {hotel.classification.stars}</span>
          </p>
          <h1 className='mt-2 text-[clamp(2rem,4vw,3.2rem)] font-medium leading-[0.98] tracking-[-0.065em] text-ink'>{hotel.details.name}</h1>
          <p className='mt-2 flex items-center gap-1.5 text-xs text-muted'>
            <MapPin aria-hidden='true' className='size-3.5 shrink-0 text-accent' />
            {hotel.address.city}, {hotel.address.street}, {hotel.address.building}
          </p>
          <div className='mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted'>
            <span>{hotelRating && hotelRating.total > 0 ? <><b className='font-semibold text-ink'>{hotelRating.average.toFixed(1)}</b> / 10 · {reviewsLabel(hotelRating.total)}</> : 'Пока нет отзывов'}</span>
            <span className='hidden h-3 w-px bg-line sm:block' />
            <span>{rooms.length} номеров</span>
            <span className='hidden h-3 w-px bg-line sm:block' />
            <span>от <b className='font-semibold text-ink'>{minRoomPrice ? `${minRoomPrice.toLocaleString('ru-RU')} ₽` : '—'}</b> за ночь</span>
          </div>
        </div>
        <div className='grid w-full grid-cols-3 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center'>
          <Link to={routes.admin_hotels.root} className='inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-accent/20 bg-accent-soft px-2 text-[11px] font-medium text-accent-deep transition-colors hover:bg-accent hover:text-white sm:px-3'>
            <ArrowLeft aria-hidden='true' className='size-4' /> Все отели
          </Link>
          <Button asChild size='sm' className='h-10 w-full rounded-lg bg-accent px-2 text-[11px] hover:bg-accent-deep sm:w-auto sm:px-3'>
            <Link to={`/admin/hotels/${hotel.id}/edit`}><Pencil aria-hidden='true' className='size-4' /> Изменить</Link>
          </Button>
          <Link to={`${routes.hotel.root}/${hotel.id}`} target='_blank' rel='noreferrer' className='inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-accent/20 bg-accent-soft px-2 text-[11px] font-medium text-accent-deep transition-colors hover:bg-accent hover:text-white sm:px-3'>
            На сайте <ArrowUpRight aria-hidden='true' className='size-4' />
          </Link>
        </div>
      </header>

      {error && <InlineNotice tone='error' onClose={() => setError('')}>{error}</InlineNotice>}

      <HotelPhotos hotelId={hotel.id} name={hotel.details.name} />

      <div className='flex w-full gap-1 overflow-x-auto rounded-lg border border-line bg-paper p-1 sm:w-fit'>
        <TabButton active={activeTab === 'rooms'} onClick={() => setActiveTab('rooms')}>Номера</TabButton>
        <TabButton active={activeTab === 'bookings'} onClick={() => setActiveTab('bookings')}>Бронирования</TabButton>
        <TabButton active={activeTab === 'analytics'} onClick={() => setActiveTab('analytics')}>Аналитика</TabButton>
        <TabButton active={activeTab === 'about'} onClick={() => setActiveTab('about')}>О готеле</TabButton>
        <TabButton active={activeTab === 'map'} onClick={() => setActiveTab('map')}>На карте</TabButton>
      </div>

      {activeTab === 'rooms' && (
        <section className='min-w-0 rounded-xl border border-line bg-card'>
          <div className='flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3'>
            <div>
              <h2 className='text-base font-medium tracking-[-0.03em] text-ink'>Номера</h2>
              <p className='mt-0.5 text-[11px] text-muted'>{rooms.length} в этом отеле</p>
            </div>
            <Button asChild size='sm' className='rounded-lg'>
              <Link to={`/admin/hotels/${hotel.id}/rooms/new`}><Plus aria-hidden='true' className='size-4' /> Добавить номер</Link>
            </Button>
          </div>

          {rooms.length === 0 ? (
            <div className='flex flex-col items-center px-5 py-12 text-center'>
              <span className='flex size-11 items-center justify-center rounded-lg border border-line bg-paper text-muted'><BedDouble aria-hidden='true' className='size-5' /></span>
              <p className='mt-3 text-sm font-medium text-ink'>Номеров пока нет</p>
              <p className='mt-1 max-w-xs text-[11px] leading-5 text-muted'>Добавьте первый номер, чтобы отель появился в поиске.</p>
              <Button asChild size='sm' className='mt-4 rounded-lg'><Link to={`/admin/hotels/${hotel.id}/rooms/new`}><Plus aria-hidden='true' className='size-4' /> Добавить номер</Link></Button>
            </div>
          ) : (
            <div className='divide-y divide-line/70'>
              <div className='hidden grid-cols-[minmax(0,1fr)_80px_80px_80px_130px_40px] gap-3 bg-paper/45 px-4 py-2.5 text-[9px] uppercase tracking-[0.12em] text-muted lg:grid'>
                <span>Номер</span>
                <span>Гостей</span>
                <span>Площадь</span>
                <span>Рейтинг</span>
                <span className='text-right'>Цена</span>
                <span />
              </div>
              {roomPageItems.map((room) => (
                <RoomRow key={room.id} room={room} editHref={`/admin/hotels/${hotel.id}/rooms/${room.id}/edit`} />
              ))}
            </div>
          )}

          {rooms.length > 0 && (
            <AdminPagination
              page={currentRoomPage}
              pageCount={roomPageCount}
              pageStart={roomPageStart}
              pageEnd={roomPageEnd}
              total={rooms.length}
              pageSize={roomPageSize}
              onPageChange={setRoomPage}
              ariaLabel='Пагинация номеров'
              className='border-t border-line'
            />
          )}
        </section>
      )}

      {activeTab === 'bookings' && (
        <section className='overflow-hidden rounded-xl border border-line bg-card'>
          <div className='flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3'>
            <div>
              <h2 className='text-base font-medium tracking-[-0.03em] text-ink'>Бронирования</h2>
              <p className='mt-0.5 text-[11px] text-muted'>{bookings.length} {pluralLabel(bookings.length, 'бронь', 'брони', 'броней')} в этом отеле</p>
            </div>
          </div>

          <div className='flex flex-col gap-2 border-b border-line px-4 py-2.5 lg:flex-row lg:items-center lg:justify-between'>
            <div className='flex gap-6 overflow-x-auto' role='group' aria-label='Фильтр по статусу'>
              {bookingStatusTabs.map((tab) => (
                <button
                  key={tab.value}
                  type='button'
                  onClick={() => {
                    setBookingStatus(tab.value)
                    setBookingPage(1)
                  }}
                  aria-pressed={bookingStatus === tab.value}
                  className={cn('relative h-9 shrink-0 text-xs font-medium transition-colors', bookingStatus === tab.value ? 'text-ink' : 'text-muted hover:text-ink')}
                >
                  {tab.label}
                  {bookingStatus === tab.value && <span className='absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-ink' />}
                </button>
              ))}
            </div>
            <div className='shrink-0 lg:pl-3'>
              <AdminDateRangePicker
                from={bookingDateFrom}
                to={bookingDateTo}
                onChange={(from, to) => {
                  setBookingDateFrom(from)
                  setBookingDateTo(to)
                  setBookingPage(1)
                }}
              />
            </div>
          </div>

          {filteredHotelBookings.length === 0 ? (
            <div className='p-4'>
              <EmptyState
                icon={<CalendarDays aria-hidden='true' className='size-5' />}
                title='Бронирований нет'
                description='По выбранным фильтрам ничего не нашлось.'
                action={bookingStatus !== 'all' || bookingDateFrom || bookingDateTo ? (
                  <button
                    type='button'
                    onClick={() => {
                      setBookingStatus('all')
                      setBookingDateFrom('')
                      setBookingDateTo('')
                      setBookingPage(1)
                    }}
                    className='inline-flex h-9 items-center rounded-lg border border-line bg-card px-3 text-xs font-medium text-ink transition-colors hover:border-ink/30 hover:bg-paper'
                  >
                    Сбросить фильтры
                  </button>
                ) : undefined}
              />
            </div>
          ) : (
            <>
              <div className='divide-y divide-line/70'>
                {bookingPageItems.map((booking) => {
                  const guest = bookingGuestName(booking)
                  const room = roomById.get(booking.reservation.roomId)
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
                          <Link to={`/admin/hotels/${hotel.id}/rooms/${booking.reservation.roomId}/edit`} className='block truncate text-[10px] text-muted transition-colors hover:text-accent-deep'>{room?.details.name ?? 'Номер недоступен'}</Link>
                          <p className='mt-1 text-[10px] text-muted'>
                            {bookingDateShort(booking.reservation.checkIn)} → {bookingDateShort(booking.reservation.checkOut)} · {bookingNightsLabel(stayNights)}
                          </p>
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
              <AdminPagination
                page={currentBookingPage}
                pageCount={bookingPageCount}
                pageStart={bookingPageStart}
                pageEnd={bookingPageEnd}
                total={filteredHotelBookings.length}
                pageSize={bookingPageSize}
                onPageChange={setBookingPage}
                ariaLabel='Пагинация бронирований отеля'
                className='border-t border-line'
              />
            </>
          )}
        </section>
      )}

      {activeTab === 'analytics' && (
        <div className='space-y-4'>
          <div className='grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(300px,0.75fr)]'>
            <ChartCard title='Выручка отеля' hint='За последние 12 месяцев'>
              {analyticsLoading ? (
                <SkeletonRows rows={4} />
              ) : (
                <AreaTrendChart data={analyticsRevenuePoints} formatValue={moneyLabel} primaryLabel='Выручка' />
              )}
            </ChartCard>
            <ChartCard title='Статусы броней' hint='Распределение по отелю'>
              {analyticsLoading ? (
                <SkeletonRows rows={4} />
              ) : (
                <StatusBreakdown slices={analyticsStatusItems} centerLabel='броней отеля' formatValue={(value) => String(value)} />
              )}
            </ChartCard>
          </div>
          <div className='grid gap-4 xl:grid-cols-2'>
            <ChartCard title='ADR отеля' hint='Средняя стоимость ночи'>
              {analyticsLoading ? (
                <SkeletonRows rows={4} />
              ) : (
                <BarsChart data={analyticsAdrPoints} formatValue={moneyLabel} axisLabel='ADR отеля по месяцам' />
              )}
            </ChartCard>
            <ChartCard title='Топ номеров' hint='По выручке за период'>
              {analyticsLoading ? (
                <SkeletonRows rows={4} />
              ) : (
                <RankBars items={analyticsRoomItems} formatValue={moneyLabel} />
              )}
            </ChartCard>
          </div>
        </div>
      )}

      {activeTab === 'about' && (
        <section className='rounded-xl border border-line bg-card p-4 sm:p-6'>
          <div className='grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]'>
            <div>
              <h2 className='text-base font-medium tracking-[-0.03em] text-ink'>О готеле</h2>
              <p className={cn('mt-3 text-sm leading-6 text-muted', !descriptionOpen && 'line-clamp-6')}>{hotel.details.description}</p>
              {hotel.details.description.length > 360 && (
                <button type='button' onClick={() => setDescriptionOpen((value) => !value)} className='mt-2 text-[10px] font-medium text-accent-deep hover:text-ink'>
                  {descriptionOpen ? 'Свернуть' : 'Читать дальше'}
                </button>
              )}
            </div>
            <dl className='space-y-3 border-t border-line pt-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0'>
              <div>
                <dt className='text-[9px] uppercase tracking-[0.12em] text-muted'>Тип</dt>
                <dd className='mt-1 text-xs text-ink'>{propertyTypeLabels[hotel.classification.propertyType] ?? hotel.classification.propertyType}</dd>
              </div>
              <div>
                <dt className='text-[9px] uppercase tracking-[0.12em] text-muted'>Звёздность</dt>
                <dd className='mt-1 text-xs text-ink'>{hotel.classification.stars} из 5</dd>
              </div>
              <div>
                <dt className='text-[9px] uppercase tracking-[0.12em] text-muted'>Адрес</dt>
                <dd className='mt-1 text-xs leading-5 text-ink'>{hotel.address.city}, {hotel.address.street}, {hotel.address.building}</dd>
              </div>
              <div>
                <dt className='text-[9px] uppercase tracking-[0.12em] text-muted'>Координаты</dt>
                <dd className='mt-1 text-xs tabular-nums text-ink'>{hotel.address.latitude.toFixed(4)}, {hotel.address.longitude.toFixed(4)}</dd>
              </div>
            </dl>
          </div>
        </section>
      )}

      {activeTab === 'map' && (
        <section className='overflow-hidden rounded-xl border border-line bg-card'>
          <AdminHotelMap markers={mapMarkers} loading={false} className='h-[420px] min-h-[320px]' />
          <div className='flex flex-wrap items-center justify-between gap-3 border-t border-line p-4'>
            <div>
              <p className='text-[9px] uppercase tracking-[0.12em] text-muted'>Адрес</p>
              <p className='mt-1 text-xs text-ink'>{hotel.address.city}, {hotel.address.street}, {hotel.address.building}</p>
            </div>
            <a href={mapsUrl} target='_blank' rel='noreferrer' className='inline-flex h-9 items-center gap-1.5 rounded-lg border border-accent/20 bg-accent-soft px-3 text-[11px] font-medium text-accent-deep transition-colors hover:bg-accent hover:text-white'>
              Открыть в Яндекс Картах <ArrowUpRight aria-hidden='true' className='size-3.5' />
            </a>
          </div>
        </section>
      )}
    </div>
  )
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type='button'
      onClick={onClick}
      aria-pressed={active}
      className={cn('h-9 shrink-0 whitespace-nowrap rounded-lg px-1.5 text-[11px] font-medium transition-colors sm:px-3 sm:text-xs', active ? 'bg-ink text-white shadow-sm' : 'text-muted hover:bg-card hover:text-ink')}
    >
      {children}
    </button>
  )
}

function RoomRow({ room, editHref }: { room: AdminRoom; editHref: string }) {
  const { images } = useCatalogImages('room', room.id, 1)
  const rating = useRoomRating(room.id)

  return (
    <Link
      to={editHref}
      aria-label={`Открыть ${room.details.name}`}
      className='group grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 px-4 py-3 transition-colors hover:bg-paper/40 lg:grid-cols-[minmax(0,1fr)_80px_80px_80px_130px_40px]'
    >
      <div className='flex min-w-0 items-center gap-3'>
        <div className='relative h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-paper-deep lg:h-16 lg:w-24'>
          <AdminPhoto src={images[0]} alt={`Номер ${room.details.name}`} className='absolute inset-0' />
          <span className='absolute left-1.5 top-1.5 rounded bg-ink/72 px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-[0.1em] text-white backdrop-blur-sm'>
            {roomCategoryLabels[room.specification.category] ?? room.specification.category}
          </span>
        </div>
        <div className='min-w-0'>
          <h3 className='line-clamp-2 text-sm font-medium leading-5 tracking-[-0.02em] text-ink lg:line-clamp-1'>{room.details.name}</h3>
          <p className='mt-1 text-[10px] text-muted lg:hidden'>
            {room.specification.capacity} гостей · {room.specification.area} м²
            {rating && rating.total > 0 && <span className='ml-2 inline-flex items-center gap-1 text-accent-deep'><Star aria-hidden='true' className='size-3 fill-accent text-accent' /> {rating.average.toFixed(1)}</span>}
          </p>
        </div>
      </div>

      <div className='hidden text-xs tabular-nums text-ink lg:block'>{room.specification.capacity}</div>
      <div className='hidden text-xs tabular-nums text-ink lg:block'>{room.specification.area} м²</div>
      <div className='hidden items-center gap-1 text-xs font-medium text-ink lg:flex'>
        {rating && rating.total > 0 ? <><Star aria-hidden='true' className='size-3 fill-accent text-accent' /> {rating.average.toFixed(1)}</> : <span className='text-muted'>—</span>}
      </div>
      <div className='text-right'>
        <p className='whitespace-nowrap text-sm font-semibold tabular-nums text-ink'>{room.price.amount.toLocaleString('ru-RU')} ₽</p>
        <p className='mt-0.5 text-[9px] text-muted'>за ночь</p>
      </div>
      <span className='flex size-8 items-center justify-center rounded-lg border border-line text-muted transition-colors group-hover:border-ink/30 group-hover:text-ink'>
        <ArrowUpRight aria-hidden='true' className='size-4' />
      </span>
    </Link>
  )
}

function useRoomRating(roomId: string) {
  const [rating, setRating] = useState<Rating | null>(null)

  useEffect(() => {
    let active = true
    void loadReviews('room', roomId, 1)
      .then((page) => {
        if (active) setRating({ average: page.averageRating, total: page.total })
      })
      .catch(() => {
        if (active) setRating(null)
      })
    return () => {
      active = false
    }
  }, [roomId])

  return rating
}

function HotelPhotos({ hotelId, name }: { hotelId: string; name: string }) {
  const { images, loading } = useCatalogImages('hotel', hotelId, 3)

  if (loading) {
    return (
      <div className='grid gap-2 sm:h-[340px] sm:grid-cols-[1.6fr_1fr] sm:grid-rows-2'>
        <div className='h-64 animate-pulse rounded-xl bg-paper-deep/60 sm:h-full sm:row-span-2' />
        <div className='hidden animate-pulse rounded-xl bg-paper-deep/45 sm:block' />
        <div className='hidden animate-pulse rounded-xl bg-paper-deep/45 sm:block' />
      </div>
    )
  }

  if (images.length === 0) {
    return (
      <div className='flex min-h-[340px] flex-col items-center justify-center rounded-xl border border-line bg-paper/50 text-center'>
        <Building2 aria-hidden='true' className='size-8 text-muted/35' strokeWidth={1.4} />
        <p className='mt-3 text-sm font-medium text-ink'>Фотографий пока нет</p>
        <p className='mt-1 text-[11px] text-muted'>Добавьте их в редакторе отеля — обложка появится на сайте.</p>
      </div>
    )
  }

  return (
    <div className={cn('grid gap-2 sm:h-[340px]', images.length > 1 && 'sm:grid-cols-[1.6fr_1fr] sm:grid-rows-2')}>
      <AdminPhoto src={images[0]} alt={`Фото отеля ${name}`} className={cn('h-56 rounded-xl sm:h-full', images.length > 1 && 'sm:row-span-2')} />
      {images.slice(1, 3).map((image, index) => (
        <AdminPhoto key={`${image}-${index}`} src={image} alt={`Фото отеля ${index + 2}`} className='hidden h-full rounded-xl sm:block' />
      ))}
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

function reviewsLabel(value: number) {
  const mod10 = value % 10
  const mod100 = value % 100
  if (mod10 === 1 && mod100 !== 11) return `${value} отзыв`
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${value} отзыва`
  return `${value} отзывов`
}
