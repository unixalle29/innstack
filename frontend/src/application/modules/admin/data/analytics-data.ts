import type {
  AnalyticsHotelBookings,
  AnalyticsHotelRevenue,
  AnalyticsLeadTime,
  AnalyticsRoomBookings,
  AnalyticsRoomRevenue,
  AnalyticsStatus
} from '@/application/modules/admin/api/admin.api'
import type { ChartPoint, ChartSlice, RankItem } from '@/application/modules/admin/ui/analytics-charts'
import type { BookingStatus } from '@/application/modules/bookings/api'

const monthShort = new Intl.DateTimeFormat('ru-RU', { month: 'short' })
const monthLong = new Intl.DateTimeFormat('ru-RU', { month: 'long' })

const statusMeta: Record<BookingStatus, { label: string; color: string }> = {
  completed: { label: 'Завершены', color: '#5b42bd' },
  confirmed: { label: 'Подтверждены', color: '#191524' },
  pending: { label: 'Ожидают', color: '#b9b1ca' },
  cancelled: { label: 'Отменены', color: '#8a8494' }
}

const leadTimeLabels = ['0–3', '4–7', '8–14', '15–30', '31+']

function monthKeys(dateFrom: string, dateTo: string): Date[] {
  const start = new Date(`${dateFrom}T00:00:00Z`)
  const end = new Date(`${dateTo}T00:00:00Z`)
  const cursor = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1))
  const last = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), 1))
  const result: Date[] = []
  while (cursor <= last) {
    result.push(new Date(cursor))
    cursor.setUTCMonth(cursor.getUTCMonth() + 1)
  }
  return result
}

export function monthLabel(value: string): string {
  return monthShort.format(new Date(`${value.slice(0, 7)}-01T00:00:00Z`)).replace('.', '')
}

export function monthlyPoints<T extends { month: string }>(
  rows: T[],
  dateFrom: string,
  dateTo: string,
  value: (row: T) => number
): ChartPoint[] {
  const values = new Map(rows.map((row) => [row.month.slice(0, 7), value(row)]))
  return monthKeys(dateFrom, dateTo).map((month) => {
    const key = month.toISOString().slice(0, 7)
    return { label: monthLabel(key), value: values.get(key) ?? 0 }
  })
}

export function percentagePoints(
  rows: Array<{ month: string; nights: number }>,
  dateFrom: string,
  dateTo: string
): ChartPoint[] {
  const values = new Map(rows.map((row) => [row.month.slice(0, 7), row.nights]))
  return monthKeys(dateFrom, dateTo).map((month) => {
    const key = month.toISOString().slice(0, 7)
    const days = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0)).getUTCDate()
    return { label: monthLabel(key), value: Math.round(((values.get(key) ?? 0) / days) * 100) }
  })
}

export function statusSlices(rows: AnalyticsStatus[]): ChartSlice[] {
  const counts = new Map(rows.map((row) => [row.status, row.bookings]))
  return (Object.keys(statusMeta) as BookingStatus[])
    .map((status) => ({
      label: statusMeta[status].label,
      value: counts.get(status) ?? 0,
      color: statusMeta[status].color
    }))
    .filter((slice) => slice.value > 0)
}

export function hotelRanks(revenue: AnalyticsHotelRevenue[], bookings: AnalyticsHotelBookings[]): RankItem[] {
  const counts = new Map(bookings.map((row) => [row.hotelId, row.bookings]))
  return revenue.map((row) => ({
    label: row.hotelName,
    value: row.revenue.amount,
    meta: counts.has(row.hotelId) ? `${counts.get(row.hotelId)} броней` : undefined
  }))
}

export function roomRanks(revenue: AnalyticsRoomRevenue[], bookings: AnalyticsRoomBookings[]): RankItem[] {
  const counts = new Map(bookings.map((row) => [row.roomId, row.bookings]))
  return revenue.map((row) => ({
    label: row.roomName,
    value: row.revenue.amount,
    meta: counts.has(row.roomId) ? `${counts.get(row.roomId)} броней` : undefined
  }))
}

export function leadTimePoints(rows: AnalyticsLeadTime[]): ChartPoint[] {
  const values = new Map(rows.map((row) => [row.range, row.bookings]))
  return leadTimeLabels.map((label, index) => ({ label, value: values.get(index) ?? 0 }))
}

export function trendChange(points: ChartPoint[]): number {
  if (points.length < 2) return 0
  const previous = points[points.length - 2]?.value ?? 0
  const current = points[points.length - 1]?.value ?? 0
  if (!previous) return 0
  return ((current - previous) / previous) * 100
}

export function total(points: ChartPoint[]): number {
  return points.reduce((sum, point) => sum + point.value, 0)
}

export function periodLabel(dateFrom: string, dateTo: string): string {
  const from = new Date(`${dateFrom}T00:00:00Z`)
  const to = new Date(`${dateTo}T00:00:00Z`)
  const fromMonth = monthLong.format(from)
  const toMonth = monthLong.format(to)
  const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1)
  if (from.getUTCFullYear() === to.getUTCFullYear()) {
    return `${capitalize(fromMonth)} — ${toMonth} ${to.getUTCFullYear()}`
  }
  return `${capitalize(fromMonth)} ${from.getUTCFullYear()} — ${toMonth} ${to.getUTCFullYear()}`
}
