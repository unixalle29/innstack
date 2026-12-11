import { authenticatedFetch } from '@/application/modules/auth/api'

type OccupiedRoomIdsPayload = {
  result?: {
    roomIds: string[]
  }
  error?: {
    title?: string
  }
}

export type BookingGuestInput = {
  last_name: string
  first_name: string
  middle_name: string
  phone: string
  age: number
}

export type CreateBookingInput = {
  hotelId: string
  roomId: string
  checkIn: string
  checkOut: string
  guests: BookingGuestInput[]
}

export type CreatedBooking = {
  id: string
  status: string
  total: {
    amount: number
  }
  reservation: {
    checkIn: string
    checkOut: string
  }
}

type CreateBookingPayload = {
  result?: CreatedBooking
  error?: {
    title?: string
    data?: unknown
  }
}

function errorMessage(payload: CreateBookingPayload | null, fallback: string) {
  const message = typeof payload?.error?.data === 'string' ? payload.error.data : payload?.error?.title

  if (message && /not available|unavailable|occupied/i.test(message)) {
    return 'Этот номер уже занят на выбранные даты. Выберите другие даты или номер.'
  }

  return message ?? fallback
}

export async function loadOccupiedRoomIds(checkIn: string, checkOut: string, signal?: AbortSignal): Promise<string[]> {
  const search = new URLSearchParams({ check_in: checkIn, check_out: checkOut })
  const response = await authenticatedFetch(`/api/v1/bookings/occupied-room-ids?${search}`, { signal })
  const payload = (await response.json().catch(() => null)) as OccupiedRoomIdsPayload | null

  if (!response.ok || !payload?.result) {
    throw new Error(payload?.error?.title ?? 'Не удалось загрузить занятые номера.')
  }

  return payload.result.roomIds
}

export async function createBooking(input: CreateBookingInput): Promise<CreatedBooking> {
  const response = await authenticatedFetch('/api/v1/bookings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      reservation: {
        hotel_id: input.hotelId,
        room_id: input.roomId,
        check_in: input.checkIn,
        check_out: input.checkOut
      },
      guests: input.guests
    })
  })
  const payload = (await response.json().catch(() => null)) as CreateBookingPayload | null

  if (!response.ok || !payload?.result) {
    throw new Error(errorMessage(payload, 'Не удалось создать бронь.'))
  }

  return payload.result
}

export type BookingStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed'

export type BookingGuest = {
  lastName: string
  firstName: string
  middleName: string
  phone: string
  age: number
}

export type Booking = {
  id: string
  reservation: {
    hotelId: string
    roomId: string
    checkIn: string
    checkOut: string
  }
  guests: BookingGuest[]
  total: {
    amount: number
  }
  status: BookingStatus
  createdAt: string
  updatedAt: string
}

export type BookingsPage = {
  items: Booking[]
  total: number
  limit: number
  offset: number
}

type BookingsPayload = {
  result?: BookingsPage
  error?: {
    title?: string
  }
}

export async function loadBookings(status: BookingStatus, limit = 20, offset = 0): Promise<BookingsPage> {
  const search = new URLSearchParams({ status, limit: String(limit), offset: String(offset) })
  const response = await authenticatedFetch(`/api/v1/bookings?${search}`)
  const payload = (await response.json().catch(() => null)) as BookingsPayload | null

  if (!response.ok || !payload?.result) {
    throw new Error(payload?.error?.title ?? 'Не удалось загрузить бронирования.')
  }

  return payload.result
}

export async function cancelBooking(bookingId: string): Promise<Booking> {
  const response = await authenticatedFetch(`/api/v1/bookings/${bookingId}/cancellation`, { method: 'POST' })
  const payload = (await response.json().catch(() => null)) as {
    result?: Booking
    error?: { title?: string; data?: unknown }
  } | null

  if (!response.ok || !payload?.result) {
    throw new Error(errorMessage(payload, 'Не удалось отменить бронь.'))
  }

  return payload.result
}

export async function completeBooking(bookingId: string): Promise<Booking> {
  const response = await authenticatedFetch(`/api/v1/bookings/${bookingId}/completion`, { method: 'POST' })
  const payload = (await response.json().catch(() => null)) as {
    result?: Booking
    error?: { title?: string; data?: unknown }
  } | null

  if (!response.ok || !payload?.result) {
    throw new Error(errorMessage(payload, 'Не удалось завершить бронь.'))
  }

  return payload.result
}
