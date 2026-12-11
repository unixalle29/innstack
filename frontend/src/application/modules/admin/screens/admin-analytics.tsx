import { useEffect, useMemo, useState } from 'react'
import { CalendarCheck, CalendarRange, Percent, TrendingDown, TrendingUp, Wallet } from 'lucide-react'

import {
  analyticsPeriod,
  loadAnalyticsLeadTime,
  loadAnalyticsMonthlyAdr,
  loadAnalyticsMonthlyBookings,
  loadAnalyticsMonthlyCompletedBookings,
  loadAnalyticsMonthlyNights,
  loadAnalyticsMonthlyRevenue,
  loadAnalyticsStatuses,
  loadAnalyticsTopHotelsBookings,
  loadAnalyticsTopHotelsRevenue,
  loadAnalyticsTopRoomsBookings,
  loadAnalyticsTopRoomsRevenue,
  type AnalyticsHotelBookings,
  type AnalyticsHotelRevenue,
  type AnalyticsLeadTime,
  type AnalyticsMonthlyAdr,
  type AnalyticsMonthlyBookings,
  type AnalyticsMonthlyCompletedBookings,
  type AnalyticsMonthlyNights,
  type AnalyticsMonthlyRevenue,
  type AnalyticsRoomBookings,
  type AnalyticsRoomRevenue,
  type AnalyticsStatus
} from '@/application/modules/admin/api/admin.api'
import {
  hotelRanks,
  leadTimePoints,
  monthlyPoints,
  periodLabel,
  roomRanks,
  statusSlices,
  total,
  trendChange
} from '@/application/modules/admin/data/analytics-data'
import {
  AreaTrendChart,
  BarsChart,
  ChartCard,
  StatusBreakdown,
  RankBars,
  Sparkline
} from '@/application/modules/admin/ui/analytics-charts'
import { InlineNotice, SkeletonRows } from '@/application/modules/admin/ui/admin-ui'
import { cn } from '@/library/utils'

type AnalyticsReport = {
  revenue: AnalyticsMonthlyRevenue[]
  bookings: AnalyticsMonthlyBookings[]
  completedBookings: AnalyticsMonthlyCompletedBookings[]
  nights: AnalyticsMonthlyNights[]
  adr: AnalyticsMonthlyAdr[]
  statuses: AnalyticsStatus[]
  hotelRevenue: AnalyticsHotelRevenue[]
  hotelBookings: AnalyticsHotelBookings[]
  roomRevenue: AnalyticsRoomRevenue[]
  roomBookings: AnalyticsRoomBookings[]
  leadTime: AnalyticsLeadTime[]
}

function money(value: number) {
  if (Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toLocaleString('ru-RU', { maximumFractionDigits: 1 })} млн ₽`
  if (Math.abs(value) >= 1000) return `${Math.round(value / 1000).toLocaleString('ru-RU')} тыс ₽`
  return `${value.toLocaleString('ru-RU')} ₽`
}

function number(value: number) {
  return value.toLocaleString('ru-RU')
}

function bookingsLabel(value: number) {
  if (value % 10 === 1 && value % 100 !== 11) return `${value} бронь`
  if ([2, 3, 4].includes(value % 10) && ![12, 13, 14].includes(value % 100)) return `${value} брони`
  return `${value} броней`
}

export function AdminAnalytics() {
  const period = useMemo(() => analyticsPeriod(12), [])
  const filters = useMemo(() => ({ ...period }), [period])
  const [report, setReport] = useState<AnalyticsReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')

    Promise.all([
      loadAnalyticsMonthlyRevenue(filters),
      loadAnalyticsMonthlyBookings(filters),
      loadAnalyticsMonthlyCompletedBookings(filters),
      loadAnalyticsMonthlyNights(filters),
      loadAnalyticsMonthlyAdr(filters),
      loadAnalyticsStatuses(filters),
      loadAnalyticsTopHotelsRevenue(filters),
      loadAnalyticsTopHotelsBookings(filters),
      loadAnalyticsTopRoomsRevenue(filters),
      loadAnalyticsTopRoomsBookings(filters),
      loadAnalyticsLeadTime(filters)
    ])
      .then(([revenue, bookings, completedBookings, nights, adr, statuses, hotelRevenue, hotelBookings, roomRevenue, roomBookings, leadTime]) => {
        if (!active) return
        setReport({
          revenue,
          bookings,
          completedBookings,
          nights,
          adr,
          statuses,
          hotelRevenue,
          hotelBookings,
          roomRevenue,
          roomBookings,
          leadTime
        })
      })
      .catch((requestError) => {
        if (active) setError(requestError instanceof Error ? requestError.message : 'Не удалось загрузить аналитику.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [filters])

  const revenuePoints = useMemo(
    () => monthlyPoints(report?.revenue ?? [], filters.dateFrom, filters.dateTo, (row) => row.revenue.amount),
    [report, filters]
  )
  const bookingPoints = useMemo(
    () => monthlyPoints(report?.bookings ?? [], filters.dateFrom, filters.dateTo, (row) => row.bookings),
    [report, filters]
  )
  const completedPoints = useMemo(
    () => monthlyPoints(report?.completedBookings ?? [], filters.dateFrom, filters.dateTo, (row) => row.completedBookings),
    [report, filters]
  )
  const nightPoints = useMemo(
    () => monthlyPoints(report?.nights ?? [], filters.dateFrom, filters.dateTo, (row) => row.nights),
    [report, filters]
  )
  const adrPoints = useMemo(
    () => monthlyPoints(report?.adr ?? [], filters.dateFrom, filters.dateTo, (row) => row.adr.amount),
    [report, filters]
  )

  const revenueTotal = total(revenuePoints)
  const bookingsTotal = total(bookingPoints)
  const completedTotal = total(completedPoints)
  const nightsTotal = total(nightPoints)
  const averageStay = completedTotal ? nightsTotal / completedTotal : 0
  const adr = nightsTotal ? revenueTotal / nightsTotal : 0
  const statusItems = statusSlices(report?.statuses ?? [])
  const hotelItems = hotelRanks(report?.hotelRevenue ?? [], report?.hotelBookings ?? [])
  const roomItems = roomRanks(report?.roomRevenue ?? [], report?.roomBookings ?? [])
  const leadTime = leadTimePoints(report?.leadTime ?? [])

  return (
    <div className='space-y-5'>
      <header>
        <p className='text-[10px] font-semibold uppercase tracking-[0.18em] text-accent-deep'>Аналитика</p>
        <h1 className='mt-2 text-[clamp(2rem,3.4vw,3rem)] font-medium leading-[0.98] tracking-[-0.06em] text-ink'>Статистика</h1>
        <p className='mt-2 text-xs text-muted'>{periodLabel(filters.dateFrom, filters.dateTo)}</p>
      </header>

      {error && <InlineNotice tone='error' onClose={() => setError('')}>{error}</InlineNotice>}

      {loading ? (
        <div className='rounded-xl border border-line bg-card p-4'>
          <SkeletonRows rows={8} />
        </div>
      ) : (
        <>
          <section className='grid grid-cols-2 gap-3 xl:grid-cols-4'>
            <KpiCard label='Выручка' value={money(revenueTotal)} change={trendChange(revenuePoints)} points={revenuePoints.map((point) => point.value)} icon={Wallet} />
            <KpiCard label='Бронирования' value={number(bookingsTotal)} change={trendChange(bookingPoints)} points={bookingPoints.map((point) => point.value)} icon={CalendarCheck} />
            <KpiCard label='Средняя длительность' value={`${averageStay.toLocaleString('ru-RU', { maximumFractionDigits: 1 })} ночи`} change={trendChange(completedPoints)} points={nightPoints.map((point) => point.value)} icon={CalendarRange} />
            <KpiCard label='ADR' value={money(adr)} change={trendChange(adrPoints)} points={adrPoints.map((point) => point.value)} icon={Percent} />
          </section>

          <div className='grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(320px,0.85fr)]'>
            <ChartCard title='Выручка по месяцам' hint='Завершённые бронирования'>
              <AreaTrendChart data={revenuePoints} formatValue={money} primaryLabel='Выручка' />
            </ChartCard>
            <ChartCard title='Статусы броней' hint='Распределение за период'>
              <StatusBreakdown slices={statusItems} centerLabel='броней за период' formatValue={number} />
            </ChartCard>
          </div>

          <div className='grid gap-4 xl:grid-cols-2'>
            <ChartCard title='Бронирования' hint='Количество броней по месяцам'>
              <BarsChart data={bookingPoints} formatValue={bookingsLabel} axisLabel='Бронирования по месяцам' />
            </ChartCard>
            <ChartCard title='ADR по месяцам' hint='Средняя стоимость ночи'>
              <BarsChart data={adrPoints} formatValue={money} axisLabel='ADR по месяцам' />
            </ChartCard>
          </div>

          <div className='grid items-start gap-4 xl:grid-cols-2'>
            <ChartCard title='Топ отелей по выручке' hint='Завершённые проживания'>
              <RankBars items={hotelItems} formatValue={money} />
            </ChartCard>
            <ChartCard title='Топ номеров по выручке' hint='Самые доходные номера'>
              <RankBars items={roomItems} formatValue={money} />
            </ChartCard>
          </div>

          <ChartCard title='Когда бронируют' hint='Сколько дней остаётся до заезда в момент бронирования'>
            <BarsChart data={leadTime} wide formatValue={(value) => bookingsLabel(value)} axisLabel='Срок бронирования' />
          </ChartCard>
        </>
      )}
    </div>
  )
}

function KpiCard({
  label,
  value,
  change,
  points,
  icon: Icon
}: {
  label: string
  value: string
  change: number
  points: number[]
  icon: typeof Wallet
}) {
  const positive = change >= 0
  const TrendIcon = positive ? TrendingUp : TrendingDown

  return (
    <article className='min-w-0 rounded-xl border border-line bg-card p-4'>
      <div className='flex items-center justify-between gap-2'>
        <p className='truncate text-[9px] uppercase tracking-[0.12em] text-muted'>{label}</p>
        <Icon aria-hidden='true' className='size-4 shrink-0 text-muted/60' strokeWidth={1.7} />
      </div>
      <p className='mt-3 truncate text-xl font-semibold tracking-[-0.05em] text-ink sm:text-2xl'>{value}</p>
      <div className='mt-3 flex items-end justify-between gap-2'>
        <span title='Изменение к прошлому месяцу' className={cn('flex shrink-0 items-center gap-1 text-[10px] font-medium', positive ? 'text-accent-deep' : 'text-muted')}>
          <TrendIcon aria-hidden='true' className='size-3' />
          {positive ? '+' : ''}{change.toLocaleString('ru-RU', { maximumFractionDigits: 1 })}%
        </span>
        <Sparkline values={points.length ? points : [0]} className='h-8 w-20' />
      </div>
    </article>
  )
}
