import { Check, Clock3, X } from 'lucide-react'

import type { BookingStatus } from '@/application/modules/bookings/api'
import { cn } from '@/library/utils'

export const bookingStatusLabels: Record<BookingStatus, string> = {
  confirmed: 'Подтверждено',
  completed: 'Завершено',
  cancelled: 'Отменено',
  pending: 'Ожидает'
}

export function BookingStatusPill({ status }: { status: BookingStatus }) {
  const tone = {
    confirmed: 'border-accent/20 bg-accent-soft text-accent-deep',
    completed: 'border-line bg-paper text-muted',
    cancelled: 'border-line bg-card text-muted',
    pending: 'border-line bg-card text-ink'
  }[status]
  const Icon = status === 'pending' ? Clock3 : status === 'cancelled' ? X : Check

  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[9px] font-semibold', tone)}>
      <Icon aria-hidden='true' className='size-3' strokeWidth={2} />
      {bookingStatusLabels[status]}
    </span>
  )
}
