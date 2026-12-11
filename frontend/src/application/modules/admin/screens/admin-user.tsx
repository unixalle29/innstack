import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, CalendarDays, Phone, UserRound } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'

import { routes } from '@/application/core/config'
import {
  analyticsPeriod,
  loadAdminAccount,
  loadAdminBookings,
  loadAdminHotels,
  loadAdminRooms,
  loadAnalyticsMonthlyNights,
  loadAnalyticsMonthlyRevenue,
  loadAnalyticsStatuses,
  loadAnalyticsTopHotelsBookings,
  loadAnalyticsTopHotelsRevenue,
  type AccountRole,
  type AdminAccount,
  type AdminBooking,
  type AdminHotel,
  type AdminRoom,
  type AnalyticsHotelBookings,
  type AnalyticsHotelRevenue,
  type AnalyticsMonthlyNights,
  type AnalyticsMonthlyRevenue,
  type AnalyticsStatus
} from '@/application/modules/admin/api/admin.api'
import { hotelRanks, monthlyPoints, statusSlices } from '@/application/modules/admin/data/analytics-data'
import { AreaTrendChart, BarsChart, ChartCard, StatusBreakdown, RankBars } from '@/application/modules/admin/ui/analytics-charts'
import { AdminDateRangePicker } from '@/application/modules/admin/ui/admin-date-range-picker'
import { AdminPagination } from '@/application/modules/admin/ui/admin-pagination'
import { BookingStatusPill } from '@/application/modules/admin/ui/booking-status-pill'
import { EmptyState, InlineNotice, SkeletonRows } from '@/application/modules/admin/ui/admin-ui'
import type { BookingStatus } from '@/application/modules/bookings/api'
import { cn } from '@/library/utils'

type StatusFilter = 'all' | BookingStatus

const PAGE_SIZE = 20
const roleLabels: Record<AccountRole, string> = { admin: 'Администратор', guest: 'Гость' }
const statusTabs: Array<{ value: StatusFilter; label: string }> = [
  { value: 'all', label: 'Все' },
  { value: 'confirmed', label: 'Подтверждены' },
  { value: 'completed', label: 'Завершены' },
  { value: 'cancelled', label: 'Отменены' },
  { value: 'pending', label: 'Ожидают' }
]

function plural(value: number, one: string, few: string, many: string) {
  const mod10 = value % 10
  const mod100 = value % 100
  if (mod10 === 1 && mod100 !== 11) return one
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few
  return many
}

function money(value: number) {
  return `${value.toLocaleString('ru-RU')} ₽`
}

function fullName(account: AdminAccount) {
  return [account.profile.lastName, account.profile.firstName, account.profile.middleName].filter(Boolean).join(' ') || account.username
}

function initials(value: string) {
  return value.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || 'U'
}

function formatProfileDate(value?: string) {
  if (!value) return 'Не указано'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Не указано' : date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' })
}

function ageLabel(value?: number) {
  if (!value) return 'Не указан'
  return `${value} ${plural(value, 'год', 'года', 'лет')}`
}

function shortDate(value: string) {
  return new Date(`${value}T00:00:00Z`).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })
}

function nights(checkIn: string, checkOut: string) {
  return Math.max(1, Math.round((new Date(`${checkOut}T00:00:00Z`).getTime() - new Date(`${checkIn}T00:00:00Z`).getTime()) / 86_400_000))
}

function nightsLabel(value: number) {
  return `${value} ${plural(value, 'ночь', 'ночи', 'ночей')}`
}

export function AdminUserScreen() {
  const { accountId } = useParams()
  const [account, setAccount] = useState<AdminAccount | null>(null)
  const [bookings, setBookings] = useState<AdminBooking[]>([])
  const [hotels, setHotels] = useState<AdminHotel[]>([])
  const [rooms, setRooms] = useState<AdminRoom[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(1)
  const analyticsRange = useMemo(() => analyticsPeriod(12), [])
  const [analyticsRevenue, setAnalyticsRevenue] = useState<AnalyticsMonthlyRevenue[]>([])
  const [analyticsNights, setAnalyticsNights] = useState<AnalyticsMonthlyNights[]>([])
  const [analyticsStatuses, setAnalyticsStatuses] = useState<AnalyticsStatus[]>([])
  const [analyticsHotelRevenue, setAnalyticsHotelRevenue] = useState<AnalyticsHotelRevenue[]>([])
  const [analyticsHotelBookings, setAnalyticsHotelBookings] = useState<AnalyticsHotelBookings[]>([])
  const [analyticsLoading, setAnalyticsLoading] = useState(true)

  useEffect(() => {
    if (!accountId) return
    setLoading(true)
    setError('')
    void Promise.all([
      loadAdminAccount(accountId),
      loadAdminBookings({ accountId }),
      loadAdminHotels(),
      loadAdminRooms()
    ])
      .then(([accountData, bookingPage, hotelPage, roomPage]) => {
        setAccount(accountData)
        setBookings(bookingPage.items)
        setHotels(hotelPage.items)
        setRooms(roomPage.items)
      })
      .catch((requestError) => setError(requestError instanceof Error ? requestError.message : 'Не удалось загрузить профиль.'))
      .finally(() => setLoading(false))
  }, [accountId])

  useEffect(() => {
    if (account) document.title = `${fullName(account)} — InnStack`
  }, [account])

  useEffect(() => {
    if (!accountId) return
    let active = true
    setAnalyticsLoading(true)
    const filters = { ...analyticsRange, accountId }
    Promise.all([
      loadAnalyticsMonthlyRevenue(filters),
      loadAnalyticsMonthlyNights(filters),
      loadAnalyticsStatuses(filters),
      loadAnalyticsTopHotelsRevenue(filters),
      loadAnalyticsTopHotelsBookings(filters)
    ])
      .then(([revenue, nights, statuses, hotelRevenue, hotelBookings]) => {
        if (!active) return
        setAnalyticsRevenue(revenue)
        setAnalyticsNights(nights)
        setAnalyticsStatuses(statuses)
        setAnalyticsHotelRevenue(hotelRevenue)
        setAnalyticsHotelBookings(hotelBookings)
      })
      .catch((requestError) => {
        if (active) setError(requestError instanceof Error ? requestError.message : 'Не удалось загрузить аналитику пользователя.')
      })
      .finally(() => {
        if (active) setAnalyticsLoading(false)
      })
    return () => {
      active = false
    }
  }, [accountId, analyticsRange])

  const analyticsRevenuePoints = useMemo(
    () => monthlyPoints(analyticsRevenue, analyticsRange.dateFrom, analyticsRange.dateTo, (row) => row.revenue.amount),
    [analyticsRevenue, analyticsRange]
  )
  const analyticsNightPoints = useMemo(
    () => monthlyPoints(analyticsNights, analyticsRange.dateFrom, analyticsRange.dateTo, (row) => row.nights),
    [analyticsNights, analyticsRange]
  )
  const analyticsStatusItems = useMemo(() => statusSlices(analyticsStatuses), [analyticsStatuses])
  const analyticsHotelItems = useMemo(
    () => hotelRanks(analyticsHotelRevenue, analyticsHotelBookings),
    [analyticsHotelRevenue, analyticsHotelBookings]
  )

  const hotelById = useMemo(() => new Map(hotels.map((hotel) => [hotel.id, hotel])), [hotels])
  const roomById = useMemo(() => new Map(rooms.map((room) => [room.id, room])), [rooms])

  const filtered = useMemo(() => {
    return bookings.filter((booking) => {
      if (status !== 'all' && booking.status !== status) return false
      if (dateFrom && booking.reservation.checkIn < dateFrom) return false
      if (dateTo && booking.reservation.checkIn > dateTo) return false
      return true
    })
  }, [bookings, dateFrom, dateTo, status])

  const counts = useMemo(() => {
    const active = bookings.filter((booking) => booking.status === 'confirmed' || booking.status === 'pending').length
    const completed = bookings.filter((booking) => booking.status === 'completed').length
    const revenue = bookings.filter((booking) => booking.status === 'completed').reduce((sum, booking) => sum + booking.total.amount, 0)
    return { active, completed, revenue }
  }, [bookings])

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const pageStart = (currentPage - 1) * PAGE_SIZE
  const pageEnd = Math.min(pageStart + PAGE_SIZE, filtered.length)
  const pageItems = filtered.slice(pageStart, pageStart + PAGE_SIZE)

  useEffect(() => {
    if (page > pageCount) setPage(pageCount)
  }, [page, pageCount])

  if (loading) return <div className='space-y-4'><SkeletonRows rows={5} /></div>

  if (!account) {
    return (
      <div className='space-y-4'>
        <Link to={routes.admin_users.root} className='inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink'><ArrowLeft className='size-3.5' /> Все пользователи</Link>
        {error && <InlineNotice tone='error'>{error}</InlineNotice>}
        <EmptyState icon={<UserRound className='size-5' />} title='Пользователь не найден' description='Вернитесь к списку и выберите другой аккаунт.' />
      </div>
    )
  }

  const name = fullName(account)
  const activeCount = counts.active

  return (
    <div className='space-y-5'>
      <Link to={routes.admin_users.root} className='inline-flex items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-ink'>
        <ArrowLeft aria-hidden='true' className='size-3.5' /> Все пользователи
      </Link>

      <header className='flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between'>
        <div className='flex min-w-0 items-center gap-4'>
          <span className='flex size-14 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-base font-semibold text-accent-deep'>{initials(name)}</span>
          <div className='min-w-0'>
            <p className='text-[10px] font-semibold uppercase tracking-[0.16em] text-accent-deep'>Профиль пользователя</p>
            <h1 className='mt-1 break-words text-[clamp(1.65rem,3vw,2.8rem)] font-medium leading-[1.05] tracking-[-0.055em] text-ink'>{name}</h1>
            <p className='mt-1 text-xs text-muted'>@{account.username} · {roleLabels[account.role]}</p>
            <div className='mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted'>
              <span><b className='font-semibold text-ink'>{bookings.length}</b> {plural(bookings.length, 'бронь', 'брони', 'броней')}</span>
              <span className='size-1 rounded-full bg-line' />
              <span><b className='font-semibold text-ink'>{activeCount}</b> в работе</span>
              <span className='size-1 rounded-full bg-line' />
              <span><b className='font-semibold text-ink'>{counts.completed}</b> завершено</span>
              <span className='size-1 rounded-full bg-line' />
              <span><b className='font-semibold text-ink'>{money(counts.revenue)}</b> оплачено</span>
            </div>
          </div>
        </div>
        <span className='hidden sm:block'><RoleBadge role={account.role} /></span>
      </header>

      {error && <InlineNotice tone='error' onClose={() => setError('')}>{error}</InlineNotice>}

      <section className='grid grid-cols-1 gap-4 rounded-xl border border-line bg-card px-4 py-3 sm:grid-cols-3 sm:divide-x sm:divide-line'>
        <div className='flex items-start gap-2.5 sm:pl-0'>
          <Phone aria-hidden='true' className='mt-0.5 size-3.5 shrink-0 text-accent' />
          <div>
            <p className='text-[9px] uppercase tracking-[0.1em] text-muted'>Телефон</p>
            <p className='mt-0.5 text-[11px] leading-5 text-ink'>{account.profile.phone || 'Не указан'}</p>
          </div>
        </div>
        <div className='flex items-start gap-2.5 sm:pl-5'>
          <UserRound aria-hidden='true' className='mt-0.5 size-3.5 shrink-0 text-accent' />
          <div>
            <p className='text-[9px] uppercase tracking-[0.1em] text-muted'>Возраст</p>
            <p className='mt-0.5 text-[11px] leading-5 text-ink'>{ageLabel(account.profile.age)}</p>
          </div>
        </div>
        <div className='flex items-start gap-2.5 sm:pl-5'>
          <CalendarDays aria-hidden='true' className='mt-0.5 size-3.5 shrink-0 text-accent' />
          <div>
            <p className='text-[9px] uppercase tracking-[0.1em] text-muted'>В системе</p>
            <p className='mt-0.5 text-[11px] leading-5 text-ink'>{formatProfileDate(account.createdAt)}</p>
          </div>
        </div>
      </section>

      <div className='grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(300px,0.75fr)]'>
        <ChartCard title='Расходы по месяцам' hint='За последние 12 месяцев'>
          {analyticsLoading ? (
            <SkeletonRows rows={4} />
          ) : (
            <AreaTrendChart data={analyticsRevenuePoints} formatValue={money} primaryLabel='Расходы' />
          )}
        </ChartCard>
        <ChartCard title='Статусы броней' hint='Распределение по профилю'>
          {analyticsLoading ? (
            <SkeletonRows rows={4} />
          ) : (
            <StatusBreakdown slices={analyticsStatusItems} centerLabel='броней пользователя' formatValue={(value) => String(value)} />
          )}
        </ChartCard>
      </div>

      <div className='grid gap-4 xl:grid-cols-2'>
        <ChartCard title='Любимые отели' hint='По сумме завершённых проживаний'>
          {analyticsLoading ? (
            <SkeletonRows rows={4} />
          ) : (
            <RankBars items={analyticsHotelItems} formatValue={money} />
          )}
        </ChartCard>
        <ChartCard title='Ночей по месяцам' hint='Количество ночей в бронированиях'>
          {analyticsLoading ? (
            <SkeletonRows rows={4} />
          ) : (
            <BarsChart data={analyticsNightPoints} formatValue={nightsLabel} axisLabel='Ночи по месяцам' />
          )}
        </ChartCard>
      </div>

        <section className='min-w-0 overflow-hidden rounded-xl border border-line bg-card'>
          <div className='border-b border-line px-4 py-3'>
            <h2 className='text-base font-medium tracking-[-0.03em] text-ink'>Бронирования</h2>
            <p className='mt-0.5 text-[11px] text-muted'>{bookings.length} {plural(bookings.length, 'бронь', 'брони', 'броней')} у пользователя</p>
          </div>

          <div className='flex flex-col gap-2 border-b border-line px-4 py-2.5 lg:flex-row lg:items-center lg:justify-between'>
            <div className='flex gap-6 overflow-x-auto' role='group' aria-label='Фильтр по статусу'>
              {statusTabs.map((tab) => (
                <button
                  key={tab.value}
                  type='button'
                  onClick={() => { setStatus(tab.value); setPage(1) }}
                  aria-pressed={status === tab.value}
                  className={cn('relative h-9 shrink-0 text-xs font-medium transition-colors', status === tab.value ? 'text-ink' : 'text-muted hover:text-ink')}
                >
                  {tab.label}
                  {status === tab.value && <span className='absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-ink' />}
                </button>
              ))}
            </div>
            <div className='shrink-0 lg:pl-3'>
              <AdminDateRangePicker
                from={dateFrom}
                to={dateTo}
                onChange={(nextFrom, nextTo) => {
                  setDateFrom(nextFrom)
                  setDateTo(nextTo)
                  setPage(1)
                }}
              />
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className='p-4'>
              <EmptyState
                icon={<CalendarDays className='size-5' />}
                title='Бронирований нет'
                description='У пользователя пока нет броней по выбранным фильтрам.'
                action={status !== 'all' || dateFrom || dateTo ? (
                  <button type='button' onClick={() => { setStatus('all'); setDateFrom(''); setDateTo(''); setPage(1) }} className='inline-flex h-9 items-center rounded-lg border border-line bg-card px-3 text-xs font-medium text-ink transition-colors hover:border-ink/30 hover:bg-paper'>
                    Сбросить фильтры
                  </button>
                ) : undefined}
              />
            </div>
          ) : (
            <>
              <div className='divide-y divide-line/70'>
                {pageItems.map((booking) => {
                  const hotel = hotelById.get(booking.reservation.hotelId)
                  const room = roomById.get(booking.reservation.roomId)
                  return (
                    <article key={booking.id} className='flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center'>
                      <div className='flex min-w-0 flex-1 items-start gap-3'>
                        <div className='flex w-12 shrink-0 flex-col items-center rounded-lg bg-paper py-2'>
                          <span className='text-[9px] uppercase tracking-[0.1em] text-muted'>{shortDate(booking.reservation.checkIn).split(' ')[1]}</span>
                          <span className='mt-0.5 text-lg font-semibold leading-none text-ink'>{shortDate(booking.reservation.checkIn).split(' ')[0]}</span>
                        </div>
                        <div className='min-w-0'>
                          <Link to={`/admin/hotels/${booking.reservation.hotelId}`} className='block truncate text-sm font-medium text-ink transition-colors hover:text-accent-deep'>{hotel?.details.name ?? 'Отель недоступен'}</Link>
                          <Link to={`/admin/hotels/${booking.reservation.hotelId}/rooms/${booking.reservation.roomId}/edit`} className='block truncate text-[10px] text-muted transition-colors hover:text-accent-deep'>{room?.details.name ?? 'Номер недоступен'}</Link>
                          <p className='mt-1 text-[10px] text-muted'>
                            {shortDate(booking.reservation.checkIn)} → {shortDate(booking.reservation.checkOut)} · {nightsLabel(nights(booking.reservation.checkIn, booking.reservation.checkOut))}
                          </p>
                        </div>
                      </div>
                      <div className='flex items-center justify-between gap-3 pl-[60px] sm:flex-col sm:items-end sm:pl-0'>
                        <p className='text-sm font-semibold tabular-nums text-ink'>{money(booking.total.amount)}</p>
                        <BookingStatusPill status={booking.status} />
                      </div>
                    </article>
                  )
                })}
              </div>
              <AdminPagination
                page={currentPage}
                pageCount={pageCount}
                pageStart={pageStart}
                pageEnd={pageEnd}
                total={filtered.length}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
                ariaLabel='Пагинация бронирований пользователя'
                className='border-t border-line'
              />
            </>
          )}
      </section>
    </div>
  )
}

function RoleBadge({ role }: { role: AccountRole }) {
  return (
    <span className={cn('inline-flex h-8 shrink-0 items-center rounded-lg border px-2.5 text-[10px] font-semibold', role === 'admin' ? 'border-ink bg-ink text-white' : 'border-line bg-paper text-muted')}>
      {roleLabels[role]}
    </span>
  )
}
