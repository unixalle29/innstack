import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, Check, MoreHorizontal, RefreshCw, X } from 'lucide-react'

import {
  cancelAdminBooking,
  completeAdminBooking,
  loadAdminBookings,
  loadAdminHotels,
  loadAdminRooms,
  loadAnalyticsMonthlyBookings,
  loadAnalyticsStatuses,
  analyticsPeriod,
  type AdminBooking,
  type AdminHotel,
  type AdminRoom,
  type AnalyticsMonthlyBookings,
  type AnalyticsStatus
} from '@/application/modules/admin/api/admin.api'
import { monthlyPoints, statusSlices } from '@/application/modules/admin/data/analytics-data'
import { BarsChart, ChartCard, StatusBreakdown } from '@/application/modules/admin/ui/analytics-charts'
import { AdminDateRangePicker } from '@/application/modules/admin/ui/admin-date-range-picker'
import { AdminPagination } from '@/application/modules/admin/ui/admin-pagination'
import { BookingStatusPill } from '@/application/modules/admin/ui/booking-status-pill'
import { ConfirmDialog, EmptyState, InlineNotice, SkeletonRows } from '@/application/modules/admin/ui/admin-ui'
import type { BookingStatus } from '@/application/modules/bookings/api'
import { cn } from '@/library/utils'

type StatusFilter = 'all' | BookingStatus

const PAGE_SIZE = 20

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

function nightsLabel(value: number) {
  return `${value} ${plural(value, 'ночь', 'ночи', 'ночей')}`
}

function money(value: number) {
  return `${value.toLocaleString('ru-RU')} ₽`
}

function dateLabel(value: string) {
  return new Date(`${value}T00:00:00Z`).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })
}

function formatFullDate(value: string) {
  return new Date(`${value}T00:00:00Z`).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' })
}

function nights(checkIn: string, checkOut: string) {
  return Math.max(1, Math.round((new Date(`${checkOut}T00:00:00Z`).getTime() - new Date(`${checkIn}T00:00:00Z`).getTime()) / 86_400_000))
}

function guestName(booking: AdminBooking) {
  const guest = booking.guests[0]
  if (!guest) return 'Без гостя'
  return [guest.lastName, guest.firstName].filter(Boolean).join(' ') || 'Гость'
}

function initials(value: string) {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'Г'
}

export function AdminBookings() {
  const [bookings, setBookings] = useState<AdminBooking[]>([])
  const [hotels, setHotels] = useState<AdminHotel[]>([])
  const [rooms, setRooms] = useState<AdminRoom[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(1)
  const [actionTarget, setActionTarget] = useState<{ booking: AdminBooking; action: 'cancel' | 'complete' } | null>(null)
  const [actionSaving, setActionSaving] = useState(false)
  const analyticsRange = useMemo(() => analyticsPeriod(6), [])
  const [analyticsBookings, setAnalyticsBookings] = useState<AnalyticsMonthlyBookings[]>([])
  const [analyticsStatuses, setAnalyticsStatuses] = useState<AnalyticsStatus[]>([])
  const [analyticsLoading, setAnalyticsLoading] = useState(true)

  async function load() {
    setLoading(true)
    setError('')
    try {
      const [bookingPage, hotelPage, roomPage] = await Promise.all([
        loadAdminBookings(),
        loadAdminHotels(),
        loadAdminRooms()
      ])
      setBookings(bookingPage.items)
      setHotels(hotelPage.items)
      setRooms(roomPage.items)
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Не удалось загрузить бронирования.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([loadAnalyticsMonthlyBookings(analyticsRange), loadAnalyticsStatuses(analyticsRange)])
      .then(([monthly, statuses]) => {
        if (!active) return
        setAnalyticsBookings(monthly)
        setAnalyticsStatuses(statuses)
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setAnalyticsLoading(false)
      })
    return () => {
      active = false
    }
  }, [analyticsRange])

  const analyticsPoints = useMemo(
    () => monthlyPoints(analyticsBookings, analyticsRange.dateFrom, analyticsRange.dateTo, (row) => row.bookings),
    [analyticsBookings, analyticsRange]
  )
  const analyticsStatusItems = useMemo(() => statusSlices(analyticsStatuses), [analyticsStatuses])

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
    const confirmed = bookings.filter((booking) => booking.status === 'confirmed').length
    const pending = bookings.filter((booking) => booking.status === 'pending').length
    const completed = bookings.filter((booking) => booking.status === 'completed').length
    const revenue = bookings
      .filter((booking) => booking.status === 'completed')
      .reduce((sum, booking) => sum + booking.total.amount, 0)
    return { confirmed, pending, completed, revenue, active: confirmed + pending }
  }, [bookings])

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const pageStart = (currentPage - 1) * PAGE_SIZE
  const pageEnd = Math.min(pageStart + PAGE_SIZE, filtered.length)
  const pageItems = filtered.slice(pageStart, pageStart + PAGE_SIZE)

  useEffect(() => {
    if (page > pageCount) setPage(pageCount)
  }, [page, pageCount])

  function resetFilters() {
    setStatus('all')
    setDateFrom('')
    setDateTo('')
    setPage(1)
  }

  async function handleAction() {
    if (!actionTarget) return
    const { booking, action } = actionTarget
    setActionSaving(true)
    setError('')
    setNotice('')
    try {
      const updated = action === 'cancel' ? await cancelAdminBooking(booking.id) : await completeAdminBooking(booking.id)
      setBookings((current) => current.map((item) => (item.id === updated.id ? updated : item)))
      setNotice(action === 'cancel' ? 'Бронь отменена.' : 'Бронь завершена.')
      setActionTarget(null)
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Не удалось изменить статус брони.')
    } finally {
      setActionSaving(false)
    }
  }

  return (
    <div className='space-y-5'>
      <header className='flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between'>
        <div>
          <p className='text-[10px] font-semibold uppercase tracking-[0.18em] text-accent-deep'>Операции</p>
          <h1 className='mt-2 text-[clamp(2rem,3.4vw,3rem)] font-medium leading-[0.98] tracking-[-0.06em] text-ink'>Бронирования</h1>
          <p className='mt-2 text-xs text-muted'>
            {bookings.length} {plural(bookings.length, 'бронь', 'брони', 'броней')} <span className='mx-1 text-line'>/</span>
            {counts.active} в работе <span className='mx-1 text-line'>/</span>
            {counts.completed} завершено <span className='mx-1 text-line'>/</span>
            {money(counts.revenue)} оплачено
          </p>
        </div>
        <button
          type='button'
          onClick={() => void load()}
          disabled={loading}
          className='flex h-10 items-center justify-center gap-1.5 rounded-xl border border-line bg-card px-3 text-xs font-medium text-ink transition-colors hover:border-ink/25 disabled:opacity-50'
        >
          <RefreshCw aria-hidden='true' className={cn('size-4 text-muted', loading && 'animate-spin')} />
          Обновить
        </button>
      </header>

      {error && <InlineNotice tone='error' onClose={() => setError('')}>{error}</InlineNotice>}
      {notice && <InlineNotice tone='success' onClose={() => setNotice('')}>{notice}</InlineNotice>}

      <div className='grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(300px,0.75fr)]'>
        <ChartCard title='Динамика бронирований' hint='За последние 6 месяцев'>
          {analyticsLoading ? (
            <SkeletonRows rows={4} />
          ) : (
            <BarsChart
              data={analyticsPoints}
              formatValue={(value) => `${value} ${plural(value, 'бронь', 'брони', 'броней')}`}
              axisLabel='Бронирования по месяцам'
            />
          )}
        </ChartCard>
        <ChartCard title='Статусы' hint='Текущее распределение'>
          {analyticsLoading ? (
            <SkeletonRows rows={4} />
          ) : (
            <StatusBreakdown slices={analyticsStatusItems} centerLabel='броней' formatValue={(value) => String(value)} />
          )}
        </ChartCard>
      </div>

      <section className='overflow-hidden rounded-xl border border-line bg-card'>
        <div className='flex flex-col gap-2 border-b border-line px-4 py-2.5 lg:flex-row lg:items-center lg:justify-between'>
          <div className='flex gap-6 overflow-x-auto' role='group' aria-label='Фильтр по статусу'>
            {statusTabs.map((tab) => (
              <button
                key={tab.value}
                type='button'
                onClick={() => {
                  setStatus(tab.value)
                  setPage(1)
                }}
                aria-pressed={status === tab.value}
                className={cn(
                  'relative h-9 shrink-0 text-xs font-medium transition-colors',
                  status === tab.value ? 'text-ink' : 'text-muted hover:text-ink'
                )}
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
              onChange={(from, to) => {
                setDateFrom(from)
                setDateTo(to)
                setPage(1)
              }}
            />
          </div>
        </div>

        {loading ? (
          <div className='p-4'><SkeletonRows rows={7} /></div>
        ) : filtered.length === 0 ? (
          <div className='p-4'>
            <EmptyState
              icon={<CalendarDays aria-hidden='true' className='size-5' />}
              title='Бронирований нет'
              description='По выбранным фильтрам ничего не нашлось.'
              action={status !== 'all' || dateFrom || dateTo ? (
                <button type='button' onClick={resetFilters} className='inline-flex h-9 items-center rounded-lg border border-line bg-card px-3 text-xs font-medium text-ink transition-colors hover:border-ink/30 hover:bg-paper'>
                  Сбросить фильтры
                </button>
              ) : undefined}
            />
          </div>
        ) : (
          <>
            <div className='hidden grid-cols-[minmax(0,1.15fr)_minmax(0,1.4fr)_160px_130px_110px_40px] gap-4 border-b border-line bg-paper/45 px-4 py-2.5 text-[9px] uppercase tracking-[0.12em] text-muted lg:grid'>
              <span>Гость</span>
              <span>Отель и номер</span>
              <span>Проживание</span>
              <span>Сумма</span>
              <span>Статус</span>
              <span />
            </div>

            <div className='hidden divide-y divide-line/70 lg:block'>
              {pageItems.map((booking) => {
                const name = guestName(booking)
                const hotel = hotelById.get(booking.reservation.hotelId)
                const room = roomById.get(booking.reservation.roomId)
                const stayNights = nights(booking.reservation.checkIn, booking.reservation.checkOut)
                return (
                  <div key={booking.id} className='grid grid-cols-[minmax(0,1.15fr)_minmax(0,1.4fr)_160px_130px_110px_40px] items-center gap-4 px-4 py-3 transition-colors hover:bg-paper/40'>
                    <Link to={`/admin/users/${booking.accountId}`} className='group flex min-w-0 items-center gap-3'>
                      <span className='flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-[10px] font-semibold text-accent-deep'>{initials(name)}</span>
                      <div className='min-w-0'>
                        <p className='truncate text-[13px] font-medium text-ink transition-colors group-hover:text-accent-deep'>{name}</p>
                        <p className='truncate text-[10px] text-muted'>{booking.guests[0]?.phone ?? '—'}</p>
                      </div>
                    </Link>
                    <div className='min-w-0'>
                      <Link to={`/admin/hotels/${booking.reservation.hotelId}`} className='block truncate text-xs font-medium text-ink transition-colors hover:text-accent-deep'>{hotel?.details.name ?? 'Отель недоступен'}</Link>
                      <Link to={`/admin/hotels/${booking.reservation.hotelId}/rooms/${booking.reservation.roomId}/edit`} className='block truncate text-[10px] text-muted transition-colors hover:text-accent-deep'>{room?.details.name ?? 'Номер недоступен'}</Link>
                    </div>
                    <div>
                      <p className='text-xs text-ink'>{dateLabel(booking.reservation.checkIn)} → {dateLabel(booking.reservation.checkOut)}</p>
                      <p className='mt-0.5 text-[10px] text-muted'>{nightsLabel(stayNights)} · до {formatFullDate(booking.reservation.checkOut)}</p>
                    </div>
                    <p className='whitespace-nowrap text-xs font-semibold tabular-nums text-ink'>{money(booking.total.amount)}</p>
                    <div className='justify-self-end'><BookingStatusPill status={booking.status} /></div>
                    <div className='justify-self-end'>
                      <BookingActions booking={booking} onAction={(action) => setActionTarget({ booking, action })} />
                    </div>
                  </div>
                )
              })}
            </div>

            <div className='divide-y divide-line/70 lg:hidden'>
              {pageItems.map((booking) => {
                const name = guestName(booking)
                const hotel = hotelById.get(booking.reservation.hotelId)
                const room = roomById.get(booking.reservation.roomId)
                const stayNights = nights(booking.reservation.checkIn, booking.reservation.checkOut)
                return (
                  <div key={booking.id} className='px-4 py-3.5'>
                    <div className='flex items-start justify-between gap-3'>
                      <Link to={`/admin/users/${booking.accountId}`} className='group flex min-w-0 items-center gap-3'>
                        <span className='flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-[10px] font-semibold text-accent-deep'>{initials(name)}</span>
                        <div className='min-w-0'>
                          <p className='truncate text-[13px] font-medium text-ink transition-colors group-hover:text-accent-deep'>{name}</p>
                          <p className='truncate text-[10px] text-muted'>{booking.guests[0]?.phone ?? '—'}</p>
                        </div>
                      </Link>
                      <div className='flex shrink-0 items-center gap-1.5'>
                        <BookingStatusPill status={booking.status} />
                        <BookingActions booking={booking} onAction={(action) => setActionTarget({ booking, action })} />
                      </div>
                    </div>
                    <div className='mt-3 pl-[48px]'>
                      <Link to={`/admin/hotels/${booking.reservation.hotelId}`} className='block truncate text-[11px] font-medium text-ink transition-colors hover:text-accent-deep'>{hotel?.details.name ?? 'Отель недоступен'}</Link>
                      <Link to={`/admin/hotels/${booking.reservation.hotelId}/rooms/${booking.reservation.roomId}/edit`} className='block truncate text-[10px] text-muted transition-colors hover:text-accent-deep'>{room?.details.name ?? 'Номер недоступен'}</Link>
                      <div className='mt-2 flex items-center justify-between gap-3'>
                        <p className='text-[10px] text-muted'>{dateLabel(booking.reservation.checkIn)} → {dateLabel(booking.reservation.checkOut)} · {nightsLabel(stayNights)}</p>
                        <p className='whitespace-nowrap text-xs font-semibold tabular-nums text-ink'>{money(booking.total.amount)}</p>
                      </div>
                    </div>
                  </div>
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
              ariaLabel='Пагинация бронирований'
              className='border-t border-line'
            />
          </>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(actionTarget)}
        title={actionTarget?.action === 'cancel' ? 'Отменить бронь?' : 'Завершить бронь?'}
        description={actionTarget ? `${guestName(actionTarget.booking)} · ${hotelById.get(actionTarget.booking.reservation.hotelId)?.details.name ?? 'Отель'}. ${actionTarget.action === 'cancel' ? 'Бронь будет отменена.' : 'Бронь будет отмечена как завершённая.'}` : ''}
        confirmLabel={actionTarget?.action === 'cancel' ? 'Отменить' : 'Завершить'}
        tone={actionTarget?.action === 'cancel' ? 'danger' : 'default'}
        loading={actionSaving}
        onConfirm={() => void handleAction()}
        onClose={() => setActionTarget(null)}
      />
    </div>
  )
}

function BookingActions({ booking, onAction }: { booking: AdminBooking; onAction: (action: 'cancel' | 'complete') => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const canCancel = booking.status === 'pending' || booking.status === 'confirmed'
  const canComplete = booking.status === 'confirmed' && booking.reservation.checkOut <= new Date().toISOString().slice(0, 10)

  useEffect(() => {
    if (!open) return
    const handleClick = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [open])

  if (!canCancel && !canComplete) return null

  return (
    <div className='relative' ref={ref}>
      <button
        type='button'
        onClick={() => setOpen((value) => !value)}
        className='flex size-8 items-center justify-center rounded-lg border border-line bg-card text-muted transition-colors hover:border-ink/25 hover:text-ink'
        aria-label='Действия с бронью'
        aria-expanded={open}
        aria-haspopup='menu'
      >
        <MoreHorizontal aria-hidden='true' className='size-4' />
      </button>
      {open && (
        <div role='menu' className='admin-rise-in absolute right-0 top-full z-30 mt-1 w-44 rounded-xl border border-line bg-card p-1 shadow-[0_16px_40px_rgb(25_21_36_/_0.14)]'>
          {canComplete && (
            <button
              type='button'
              role='menuitem'
              onClick={() => { setOpen(false); onAction('complete') }}
              className='flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-muted transition-colors hover:bg-paper hover:text-ink'
            >
              <Check aria-hidden='true' className='size-3.5' /> Завершить
            </button>
          )}
          {canCancel && (
            <button
              type='button'
              role='menuitem'
              onClick={() => { setOpen(false); onAction('cancel') }}
              className='flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-muted transition-colors hover:bg-paper hover:text-ink'
            >
              <X aria-hidden='true' className='size-3.5' /> Отменить
            </button>
          )}
        </div>
      )}
    </div>
  )
}
