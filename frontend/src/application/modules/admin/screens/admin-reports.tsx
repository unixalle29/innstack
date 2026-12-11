import { useEffect, useMemo, useState } from 'react'
import { ChartNoAxesCombined, Download, Gauge, TrendingUp, Wallet } from 'lucide-react'

import {
  loadAdminBookings,
  loadAdminHotels,
  loadAdminRooms,
  type AdminBooking,
  type AdminHotel,
  type AdminRoom
} from '@/application/modules/admin/api/admin.api'
import { Donut, HorizontalBars, RevenueAreaChart, formatCompact, type RevenuePoint } from '@/application/modules/admin/ui/admin-charts'
import { PageHeader, Panel, PanelHeading } from '@/application/modules/admin/ui/admin-ui'
import { Button } from '@/library/ui'
import { cn } from '@/library/utils'

type Period = '3m' | '6m' | '12m'

const MONTHS = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек']

type MonthStats = {
  key: string
  label: string
  booked: number
  actual: number
  occupancy: number
  adr: number
  revpar: number
  completed: number
  occupiedNights: number
  days: number
  start: Date
  end: Date
}

type Data = {
  hotels: AdminHotel[]
  rooms: AdminRoom[]
  bookings: AdminBooking[]
}

function isoDate(value: Date) {
  return value.toISOString().slice(0, 10)
}

function money(amount: number) {
  return `${Math.round(amount).toLocaleString('ru-RU')} ₽`
}

function nightsOverlap(booking: AdminBooking, start: Date, end: Date) {
  const checkIn = new Date(`${booking.reservation.checkIn}T00:00:00Z`)
  const checkOut = new Date(`${booking.reservation.checkOut}T00:00:00Z`)
  const from = Math.max(start.getTime(), checkIn.getTime())
  const to = Math.min(end.getTime(), checkOut.getTime())
  return Math.max(0, Math.round((to - from) / 86_400_000))
}

export function AdminReports() {
  const [period, setPeriod] = useState<Period>('6m')
  const [data, setData] = useState<Data | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    setLoading(true)
    void Promise.all([loadAdminHotels(), loadAdminRooms(), loadAdminBookings()])
      .then(([hotelPage, roomPage, bookingPage]) => {
        setData({ hotels: hotelPage.items, rooms: roomPage.items, bookings: bookingPage.items })
      })
      .catch((requestError) => setError(requestError instanceof Error ? requestError.message : 'Не удалось загрузить отчёты.'))
      .finally(() => setLoading(false))
  }, [])

  const months = useMemo(() => {
    if (!data) return []
    const now = new Date()
    return Array.from({ length: 12 }).map((_, index) => {
      const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11 + index, 1))
      const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1))
      const days = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0)).getUTCDate()
      const inMonth = data.bookings.filter(
        (booking) =>
          booking.status !== 'cancelled' &&
          booking.reservation.checkIn >= isoDate(start) &&
          booking.reservation.checkIn < isoDate(end)
      )
      const completed = inMonth.filter((booking) => booking.status === 'completed')
      const actual = completed.reduce((sum, booking) => sum + booking.total.amount, 0)
      const booked = inMonth.reduce((sum, booking) => sum + booking.total.amount, 0)
      const occupied = data.bookings
        .filter((booking) => booking.status === 'confirmed' || booking.status === 'completed')
        .reduce((sum, booking) => sum + nightsOverlap(booking, start, end), 0)
      const coveredRooms = new Set(
        data.bookings
          .filter((booking) => {
            if (booking.status !== 'confirmed' && booking.status !== 'completed') return false
            return new Date(`${booking.reservation.checkIn}T00:00:00Z`) < end && new Date(`${booking.reservation.checkOut}T00:00:00Z`) > start
          })
          .map((booking) => booking.reservation.roomId)
      ).size
      const available = data.rooms.length * days
      return {
        key: isoDate(start).slice(0, 7),
        label: MONTHS[start.getUTCMonth()],
        booked,
        actual,
        occupancy: data.rooms.length ? Math.round((coveredRooms / data.rooms.length) * 100) : 0,
        adr: occupied ? Math.round(actual / occupied) : 0,
        revpar: available ? Math.round(actual / available) : 0,
        completed: completed.length,
        occupiedNights: occupied,
        days,
        start,
        end
      } satisfies MonthStats
    })
  }, [data])

  const count = period === '3m' ? 3 : period === '6m' ? 6 : 12
  const selected = months.slice(-count)
  const chartData: RevenuePoint[] = selected.map((month) => ({ label: month.label, booked: month.booked, actual: month.actual }))
  const availableNights = selected.reduce((sum, month) => sum + (data?.rooms.length ?? 0) * month.days, 0)
  const occupiedNights = selected.reduce((sum, month) => sum + month.occupiedNights, 0)
  const summary = {
    actual: selected.reduce((sum, month) => sum + month.actual, 0),
    booked: selected.reduce((sum, month) => sum + month.booked, 0),
    occupancy: selected.length ? Math.round(selected.reduce((sum, month) => sum + month.occupancy, 0) / selected.length) : 0,
    adr: occupiedNights ? Math.round(selected.reduce((sum, month) => sum + month.actual, 0) / occupiedNights) : 0,
    revpar: availableNights ? Math.round(selected.reduce((sum, month) => sum + month.actual, 0) / availableNights) : 0,
    completed: selected.reduce((sum, month) => sum + month.completed, 0)
  }
  const startDate = selected[0]?.start
  const endDate = selected[selected.length - 1]?.end

  const hotelTotals = useMemo(() => {
    if (!data || !startDate || !endDate) return []
    return data.hotels
      .map((hotel) => {
        const completed = data.bookings.filter(
          (booking) =>
            booking.status === 'completed' &&
            booking.reservation.hotelId === hotel.id &&
            booking.reservation.checkIn >= isoDate(startDate) &&
            booking.reservation.checkIn < isoDate(endDate)
        )
        return {
          label: hotel.details.name,
          value: completed.reduce((sum, booking) => sum + booking.total.amount, 0),
          meta: `${completed.length} броней`,
          count: completed.length
        }
      })
      .filter((item) => item.count > 0)
      .sort((a, b) => b.value - a.value)
      .slice(0, 5)
  }, [data, endDate, startDate])

  const roomTotals = useMemo(() => {
    if (!data || !startDate || !endDate) return []
    const periodDays = selected.reduce((sum, month) => sum + month.days, 0)
    return data.rooms
      .map((room) => {
        const completed = data.bookings.filter(
          (booking) =>
            booking.status === 'completed' &&
            booking.reservation.roomId === room.id &&
            booking.reservation.checkIn >= isoDate(startDate) &&
            booking.reservation.checkIn < isoDate(endDate)
        )
        const nights = completed.reduce((sum, booking) => sum + nightsOverlap(booking, startDate, endDate), 0)
        const revenue = completed.reduce((sum, booking) => sum + booking.total.amount, 0)
        return {
          name: room.details.name,
          bookings: completed.length,
          revenue,
          occupancy: periodDays ? Math.min(100, Math.round((nights / periodDays) * 100)) : 0
        }
      })
      .filter((room) => room.bookings > 0)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5)
  }, [data, endDate, selected, startDate])

  function exportCsv() {
    const rows = [
      ['Месяц', 'Забронировано', 'Фактически', 'Загрузка %', 'ADR', 'RevPAR'],
      ...selected.map((month) => [month.label, month.booked, month.actual, month.occupancy, month.adr, month.revpar])
    ]
    const csv = rows.map((row) => row.join(';')).join('\n')
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `innstack-revenue-${period}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className='space-y-5'>
      <PageHeader
        eyebrow='Аналитика'
        title='Отчёты'
        description='Выручка, загрузка и эффективность по завершённым и подтверждённым броням.'
        actions={<Button variant='secondary' size='sm' onClick={exportCsv} disabled={selected.length === 0}><Download aria-hidden='true' className='size-4' /> CSV</Button>}
      />

      {error && <div role='alert' className='rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-700'>{error}</div>}

      <div className='flex w-fit rounded-xl border border-line bg-card p-1'>
        {([['3m', '3 месяца'], ['6m', 'Полгода'], ['12m', 'Год']] as Array<[Period, string]>).map(([value, label]) => (
          <button key={value} type='button' onClick={() => setPeriod(value)} className={cn('h-9 rounded-lg px-4 text-xs font-medium transition-colors', period === value ? 'bg-ink text-white' : 'text-muted hover:text-ink')}>{label}</button>
        ))}
      </div>

      <div className='grid grid-cols-2 gap-3 xl:grid-cols-[1.3fr_1fr_1fr_1fr]'>
        <ReportMetric icon={Wallet} label='Фактическая выручка' value={money(summary.actual)} compactValue={formatCompact(summary.actual)} featured />
        <ReportMetric icon={TrendingUp} label='ADR' value={money(summary.adr)} />
        <ReportMetric icon={Gauge} label='Загрузка' value={`${summary.occupancy}%`} />
        <ReportMetric icon={ChartNoAxesCombined} label='RevPAR' value={money(summary.revpar)} />
      </div>

      <div className='grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(18rem,0.7fr)]'>
        <Panel>
          <PanelHeading title='Выручка' hint='Забронированные и завершённые брони по месяцам' action={<span className='rounded-full border border-line bg-paper px-2.5 py-1 text-[10px] text-muted'>{period === '3m' ? '3 месяца' : period === '6m' ? '6 месяцев' : '12 месяцев'}</span>} />
          <div className='mt-5'>{loading ? <div className='h-64 animate-pulse rounded-xl bg-paper-deep/40' /> : <RevenueAreaChart data={chartData} />}</div>
        </Panel>
        <Panel className='flex flex-col'>
          <PanelHeading title='Загрузка' hint='Средняя по всем отелям' />
          <div className='flex flex-1 items-center justify-center py-4'>{loading ? <div className='size-44 animate-pulse rounded-full bg-paper-deep/40' /> : <Donut value={summary.occupancy} label='загрузка' sublabel={`${money(summary.revpar)} RevPAR`} />}</div>
          <div className='grid grid-cols-2 gap-2 border-t border-line pt-4'>
            <div className='rounded-xl bg-paper/60 p-3'><p className='text-[9px] uppercase tracking-[0.14em] text-muted'>Забронировано</p><p className='mt-1 text-sm font-semibold text-ink'>{money(summary.booked)}</p></div>
            <div className='rounded-xl bg-paper/60 p-3'><p className='text-[9px] uppercase tracking-[0.14em] text-muted'>Завершено</p><p className='mt-1 text-sm font-semibold text-ink'>{summary.completed}</p></div>
          </div>
        </Panel>
      </div>

      <div className='grid gap-4 xl:grid-cols-2'>
        <Panel>
          <PanelHeading title='Топ отелей' hint='По фактической выручке за период' />
          <div className='mt-5'>{hotelTotals.length > 0 ? <HorizontalBars items={hotelTotals} /> : <p className='text-xs leading-5 text-muted'>Нет завершённых броней за выбранный период.</p>}</div>
        </Panel>
        <Panel>
          <PanelHeading title='Топ номеров' hint='По фактической выручке за период' />
          <div className='mt-4 divide-y divide-line/70'>
            {roomTotals.length > 0 ? roomTotals.map((room, index) => (
              <div key={room.name} className='flex items-center gap-3 py-3'>
                <span className='flex size-7 shrink-0 items-center justify-center rounded-lg bg-paper text-[10px] font-semibold text-muted'>{index + 1}</span>
                <div className='min-w-0 flex-1'>
                  <p className='truncate text-xs font-medium text-ink'>{room.name}</p>
                  <p className='mt-0.5 text-[10px] text-muted'>{room.bookings} броней · загрузка {room.occupancy}%</p>
                </div>
                <span className='shrink-0 text-xs font-semibold text-ink'>{money(room.revenue)}</span>
              </div>
            )) : <p className='py-3 text-xs leading-5 text-muted'>Нет завершённых броней за выбранный период.</p>}
          </div>
        </Panel>
      </div>
    </div>
  )
}

function ReportMetric({
  icon: Icon,
  label,
  value,
  compactValue,
  featured
}: {
  icon: typeof Wallet
  label: string
  value: string
  compactValue?: string
  featured?: boolean
}) {
  return (
    <div className={featured ? 'rounded-[1.25rem] border border-accent/15 bg-accent-soft/70 p-4' : 'rounded-[1.25rem] border border-line bg-card p-4'}>
      <div className='flex items-center justify-between gap-2'>
        <p className='text-[9px] font-semibold uppercase tracking-[0.14em] text-muted'>{label}</p>
        <span className='flex size-7 items-center justify-center rounded-lg bg-paper text-muted'><Icon aria-hidden='true' className='size-3.5' /></span>
      </div>
      <p className={featured ? 'mt-3 truncate text-[clamp(1.6rem,2.4vw,2.1rem)] font-semibold leading-none tracking-[-0.06em] text-ink' : 'mt-3 truncate text-xl font-semibold leading-none tracking-[-0.055em] text-ink'}><span className='sm:hidden'>{compactValue ?? value}</span><span className='hidden sm:inline'>{value}</span></p>
    </div>
  )
}
