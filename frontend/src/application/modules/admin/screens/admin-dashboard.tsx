import { useEffect, useMemo, useState } from 'react'
import {
  ArrowUpRight,
  BedDouble,
  Building2,
  CalendarClock,
  CalendarDays,
  ChartNoAxesCombined,
  CircleAlert,
  RefreshCw,
  UsersRound,
  Wallet
} from 'lucide-react'
import { Link } from 'react-router-dom'

import { routes } from '@/application/core/config'
import {
  loadAdminAccounts,
  loadAdminBookings,
  loadAdminHotels,
  loadAdminRooms,
  type AdminAccount,
  type AdminBooking,
  type AdminHotel,
  type AdminRoom
} from '@/application/modules/admin/api/admin.api'
import { Donut, HorizontalBars } from '@/application/modules/admin/ui/admin-charts'
import { InlineNotice, PageHeader, Panel, PanelHeading, SkeletonRows, StatusBadge } from '@/application/modules/admin/ui/admin-ui'
import { Button } from '@/library/ui'
import { cn } from '@/library/utils'

type Data = {
  hotels: AdminHotel[]
  rooms: AdminRoom[]
  accounts: AdminAccount[]
  bookings: AdminBooking[]
}

function money(amount: number) {
  return `${amount.toLocaleString('ru-RU')} ₽`
}

function dateLabel(value: string) {
  return new Date(`${value}T00:00:00Z`).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })
}


export function AdminDashboard() {
  const [data, setData] = useState<Data | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function load() {
    setLoading(true)
    setError('')
    try {
      const [hotels, rooms, accounts, bookings] = await Promise.all([
        loadAdminHotels(),
        loadAdminRooms(),
        loadAdminAccounts(),
        loadAdminBookings()
      ])
      setData({ hotels: hotels.items, rooms: rooms.items, accounts: accounts.items, bookings: bookings.items })
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Не удалось загрузить данные.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const view = useMemo(() => {
    if (!data) return null
    const now = new Date()
    const year = now.getUTCFullYear()
    const month = now.getUTCMonth()
    const completed = data.bookings.filter((booking) => booking.status === 'completed')
    const active = data.bookings.filter((booking) => booking.status === 'confirmed')
    const actualRevenue = completed.reduce((sum, booking) => sum + booking.total.amount, 0)
    const bookedRevenue = active.reduce((sum, booking) => sum + booking.total.amount, 0)
    const hotelRevenue = data.hotels
      .map((hotel) => {
        const hotelBookings = data.bookings.filter(
          (booking) => booking.reservation.hotelId === hotel.id && booking.status !== 'cancelled'
        )
        const booked = hotelBookings.reduce((sum, booking) => sum + booking.total.amount, 0)
        const actual = hotelBookings
          .filter((booking) => booking.status === 'completed')
          .reduce((sum, booking) => sum + booking.total.amount, 0)
        return {
          label: hotel.details.name,
          value: actual,
          meta: `${money(booked)} забронировано`,
          booked,
          actual
        }
      })
      .sort((a, b) => b.actual - a.actual)
    const monthStart = new Date(Date.UTC(year, month, 1))
    const monthEnd = new Date(Date.UTC(year, month + 1, 1))
    const coveredRooms = new Set(
      data.bookings
        .filter((booking) => {
          if (booking.status !== 'confirmed' && booking.status !== 'completed') return false
          const checkIn = new Date(`${booking.reservation.checkIn}T00:00:00Z`)
          const checkOut = new Date(`${booking.reservation.checkOut}T00:00:00Z`)
          return checkIn < monthEnd && checkOut > monthStart
        })
        .map((booking) => booking.reservation.roomId)
    ).size
    const availableNights = data.rooms.length * new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
    const occupancy = data.rooms.length ? Math.min(100, Math.round((coveredRooms / data.rooms.length) * 100)) : 0
    const statuses = {
      confirmed: data.bookings.filter((booking) => booking.status === 'confirmed').length,
      completed: data.bookings.filter((booking) => booking.status === 'completed').length,
      cancelled: data.bookings.filter((booking) => booking.status === 'cancelled').length,
      pending: data.bookings.filter((booking) => booking.status === 'pending').length
    }
    const recent = [...data.bookings].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 5)
    const cities = Array.from(
      data.hotels.reduce((map, hotel) => {
        map.set(hotel.address.city, (map.get(hotel.address.city) ?? 0) + 1)
        return map
      }, new Map<string, number>())
    ).sort((a, b) => b[1] - a[1])
    const upcoming = active
      .filter((booking) => {
        const diff = new Date(`${booking.reservation.checkIn}T00:00:00Z`).getTime() - Date.now()
        return diff >= 0 && diff <= 7 * 86_400_000
      })
      .sort((a, b) => a.reservation.checkIn.localeCompare(b.reservation.checkIn))

    const completionRate = completed.length + active.length ? Math.round((completed.length / (completed.length + active.length)) * 100) : 0
    return {
      completed,
      active,
      actualRevenue,
      bookedRevenue,
      avgCheck: completed.length ? Math.round(actualRevenue / completed.length) : 0,
      completionRate,
      hotelRevenue,
      occupancy,
      coveredRooms,
      availableNights,
      statuses,
      recent,
      cities,
      upcoming
    }
  }, [data])

  const hotelNames = useMemo(() => new Map(data?.hotels.map((hotel) => [hotel.id, hotel.details.name])), [data])
  const roomNames = useMemo(() => new Map(data?.rooms.map((room) => [room.id, room.details.name])), [data])

  return (
    <div className='space-y-4'>
      {error && <InlineNotice tone='error' onClose={() => setError('')}>{error}</InlineNotice>}
      <PageHeader
        eyebrow='Обзор'
        title='Сводка по сервису'
        description={`${data?.hotels.length ?? 0} отелей · ${data?.rooms.length ?? 0} номеров · ${data?.accounts.length ?? 0} пользователей · ${data?.bookings.length ?? 0} броней`}
        actions={
          <>
            <Button variant='secondary' size='sm' onClick={() => void load()} disabled={loading}>
              <RefreshCw aria-hidden='true' className='size-4' /> Обновить
            </Button>
            <Button asChild variant='secondary' size='sm'>
              <Link to={routes.admin_reports.root}><ChartNoAxesCombined aria-hidden='true' className='size-4' /> Отчёты</Link>
            </Button>
            <Button asChild variant='primary' size='sm'>
              <Link to={`${routes.admin_hotels.root}?create=1`}><Building2 aria-hidden='true' className='size-4' /> Добавить отель</Link>
            </Button>
          </>
        }
      />
      <div className='grid grid-cols-2 gap-3 xl:grid-cols-4'>
        <Metric label='Фактическая выручка' value={view ? money(view.actualRevenue) : '—'} hint='завершённые брони' icon={Wallet} tone='accent' loading={loading} />
        <Metric label='Забронировано' value={view ? money(view.bookedRevenue) : '—'} hint='активные подтверждения' icon={CalendarClock} loading={loading} />
        <Metric label='Загрузка месяца' value={view ? `${view.occupancy}%` : '—'} hint={view ? `${view.coveredRooms} из ${data?.rooms.length ?? 0} номеров` : '—'} icon={BedDouble} loading={loading} />
        <Metric label='Пользователи' value={data ? String(data.accounts.length) : '—'} hint={`${data?.hotels.length ?? 0} отелей · ${data?.rooms.length ?? 0} номеров`} icon={UsersRound} loading={loading} />
      </div>

      <div className='grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(18rem,0.72fr)]'>
        <Panel className='overflow-hidden'>
          <PanelHeading title='Выручка по отелям' hint='Фактическая выручка; справа — забронированная сумма' action={<span className='rounded-full border border-line bg-paper px-2.5 py-1 text-[10px] text-muted'>все время</span>} />
          <div className='mt-5'>
            {loading || !view ? <div className='h-64 animate-pulse rounded-xl bg-paper-deep/40' /> : <HorizontalBars items={view.hotelRevenue} />}
          </div>
          <div className='mt-6 grid grid-cols-2 gap-2 border-t border-line pt-4 sm:grid-cols-4'>
            <Fact label='Средний чек' value={view ? money(view.avgCheck) : '—'} />
            <Fact label='Завершено' value={view ? String(view.completed.length) : '—'} />
            <Fact label='Подтверждено' value={view ? String(view.active.length) : '—'} />
            <Fact label='Доля завершённых' value={view ? `${view.completionRate}%` : '—'} />
          </div>
        </Panel>

        <Panel className='flex flex-col'>
          <PanelHeading title='Загрузка' hint='Текущий месяц по всем отелям' />
          <div className='flex flex-1 flex-col items-center justify-center pt-3'>
            {loading || !view ? <div className='size-44 animate-pulse rounded-full bg-paper-deep/40' /> : <Donut value={view.occupancy} label='загрузка' sublabel={`${view.availableNights} доступных ночей`} />}
          </div>
          <div className='mt-4 grid grid-cols-2 gap-2 border-t border-line pt-4'>
            <SmallStat label='Подтверждено' value={view?.statuses.confirmed ?? 0} />
            <SmallStat label='Завершено' value={view?.statuses.completed ?? 0} />
            <SmallStat label='Отменено' value={view?.statuses.cancelled ?? 0} />
            <SmallStat label='Ожидает' value={view?.statuses.pending ?? 0} />
          </div>
        </Panel>
      </div>

      <div className='grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(18rem,0.8fr)]'>
        <Panel>
          <PanelHeading title='Последние брони' hint='Свежие изменения по всей системе' action={<Link to={routes.admin_bookings.root} className='inline-flex items-center gap-1 text-xs font-medium text-accent-deep hover:text-ink'>Все брони <ArrowUpRight aria-hidden='true' className='size-3.5' /></Link>} />
          <div className='mt-4'>
            {loading ? <SkeletonRows rows={4} /> : view && view.recent.length > 0 ? (
              <div className='divide-y divide-line/70'>
                {view.recent.map((booking) => (
                  <Link key={booking.id} to={routes.admin_bookings.root} state={{ bookingId: booking.id }} className='flex items-center gap-3 py-3 transition-colors hover:bg-paper/60'>
                    <span className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-paper text-[10px] font-semibold text-ink'>{formatDateDay(booking.reservation.checkIn)}</span>
                    <div className='min-w-0 flex-1'>
                      <p className='truncate text-sm font-medium text-ink'>{roomNames.get(booking.reservation.roomId) ?? 'Номер'}</p>
                      <p className='mt-0.5 truncate text-[10px] text-muted'>{hotelNames.get(booking.reservation.hotelId) ?? 'Отель'} · {booking.guests.length} гост.</p>
                    </div>
                    <div className='shrink-0 text-right'>
                      <p className='text-xs font-semibold text-ink'>{money(booking.total.amount)}</p>
                      <p className='mt-0.5 text-[10px] text-muted'>{dateLabel(booking.reservation.checkIn)} — {dateLabel(booking.reservation.checkOut)}</p>
                    </div>
                    <StatusBadge status={booking.status} />
                  </Link>
                ))}
              </div>
            ) : (
              <div className='rounded-xl border border-dashed border-line bg-paper/50 p-5 text-center text-xs text-muted'>Броней пока нет.</div>
            )}
          </div>
        </Panel>

        <div className='space-y-4'>
          <Panel>
            <PanelHeading title='Требуют внимания' hint='Ближайшие заезды и отмены' />
            <div className='mt-4 space-y-2.5'>
              {loading || !view ? <SkeletonRows rows={3} /> : view.upcoming.length > 0 ? view.upcoming.slice(0, 3).map((booking) => (
                <div key={booking.id} className='flex items-center gap-2.5 rounded-xl bg-paper/60 px-3 py-2.5'>
                  <span className='flex size-7 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700'><CalendarDays aria-hidden='true' className='size-3.5' /></span>
                  <div className='min-w-0'>
                    <p className='truncate text-xs font-medium text-ink'>{dateLabel(booking.reservation.checkIn)} · {roomNames.get(booking.reservation.roomId) ?? 'номер'}</p>
                    <p className='text-[10px] text-muted'>Заезд в ближайшие 7 дней</p>
                  </div>
                </div>
              )) : (
                <div className='flex items-center gap-2.5 rounded-xl bg-paper/60 px-3 py-3 text-xs text-muted'><CircleAlert aria-hidden='true' className='size-4' /> Ближайших заездов нет.</div>
              )}
            </div>
          </Panel>

          <Panel>
            <PanelHeading title='География' hint='Отели по городам' />
            <div className='mt-4 space-y-2'>
              {loading || !view ? <SkeletonRows rows={3} /> : view.cities.slice(0, 4).map(([city, count]) => (
                <div key={city} className='flex items-center gap-2 text-xs'>
                  <span className='min-w-0 flex-1 truncate text-ink'>{city}</span>
                  <span className='text-muted'>{count} {count === 1 ? 'отель' : count < 5 ? 'отеля' : 'отелей'}</span>
                  <span className='h-1.5 w-14 overflow-hidden rounded-full bg-paper-deep/60'><span className='block h-full rounded-full bg-accent' style={{ width: `${Math.min(100, count * 25)}%` }} /></span>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </div>

    </div>
  )
}


function formatDateDay(value: string) {
  return new Date(`${value}T00:00:00Z`).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' })
}

function Metric({
  label,
  value,
  hint,
  icon: Icon,
  loading,
  tone
}: {
  label: string
  value: string
  hint: string
  icon: typeof Building2
  loading: boolean
  tone?: 'accent'
}) {
  return (
    <div className={cn('rounded-[1.25rem] border p-4 sm:p-5', tone === 'accent' ? 'border-accent/15 bg-accent-soft/70' : 'border-line bg-card')}>
      <div className='flex items-center justify-between gap-2'>
        <p className='text-[10px] font-semibold uppercase tracking-[0.14em] text-muted'>{label}</p>
        <span className={cn('flex size-8 items-center justify-center rounded-lg', tone === 'accent' ? 'bg-card text-accent-deep' : 'bg-paper text-muted')}><Icon aria-hidden='true' className='size-4' /></span>
      </div>
      {loading ? <div className='mt-3 h-8 w-24 animate-pulse rounded bg-paper-deep/60' /> : <p className='mt-3 truncate text-[clamp(1.5rem,2.4vw,2.1rem)] font-semibold leading-none tracking-[-0.06em] text-ink'>{value}</p>}
      <p className='mt-2 text-[10px] text-muted'>{hint}</p>
    </div>
  )
}

function Fact({ label, value }: { label: string; value: string }) {
  return <div><p className='text-[9px] uppercase tracking-[0.13em] text-muted'>{label}</p><p className='mt-1 truncate text-sm font-semibold text-ink'>{value}</p></div>
}

function SmallStat({ label, value }: { label: string; value: number }) {
  return <div className='rounded-lg bg-paper/60 px-2.5 py-2'><p className='text-[9px] uppercase tracking-[0.12em] text-muted'>{label}</p><p className='mt-1 text-lg font-semibold tracking-[-0.04em] text-ink'>{value}</p></div>
}


