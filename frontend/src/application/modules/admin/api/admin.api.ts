import { authenticatedFetch } from '@/application/modules/auth/api'
import type { AuthProfile } from '@/application/modules/auth/api/auth.types'
import type { BookingGuest, BookingStatus } from '@/application/modules/bookings/api'
import type { CatalogHotel, CatalogRoom } from '@/application/modules/hotels/api'

export type AccountRole = 'guest' | 'admin'
export type PropertyType = 'hotel' | 'apartment' | 'guest_house'
export type RoomCategory = 'standard' | 'comfort' | 'suite' | 'family'

export type AdminAccount = {
  id: string
  username: string
  role: AccountRole
  profile: AuthProfile
  createdAt: string
  updatedAt: string
}

export type AdminHotel = CatalogHotel
export type AdminRoom = CatalogRoom

export type AdminHotelMapMarker = {
  hotelId: string
  name: string
  stars: number
  latitude: number
  longitude: number
}

export type AdminAddressSuggestion = {
  value: string
  city: string | null
  street: string | null
  house: string | null
  latitude: number | null
  longitude: number | null
}

export type AdminHotelInput = {
  details: {
    name: string
    description: string
  }
  address: {
    city: string
    street: string
    building: string
    latitude: number
    longitude: number
  }
  classification: {
    property_type: PropertyType
    stars: number
  }
}

export type AdminRoomInput = {
  hotel_id: string
  details: {
    name: string
    description: string
  }
  specification: {
    category: RoomCategory
    capacity: number
    area: number
  }
  price: {
    amount: number
  }
}

export type AdminBooking = {
  id: string
  accountId: string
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

export type AnalyticsFilters = {
  dateFrom: string
  dateTo: string
  hotelId?: string
  roomId?: string
  accountId?: string
}

export type AnalyticsMoney = {
  amount: number
}

export type AnalyticsMonthlyRevenue = {
  month: string
  revenue: AnalyticsMoney
}

export type AnalyticsMonthlyBookings = {
  month: string
  bookings: number
}

export type AnalyticsMonthlyCompletedBookings = {
  month: string
  completedBookings: number
}

export type AnalyticsMonthlyNights = {
  month: string
  nights: number
}

export type AnalyticsMonthlyAdr = {
  month: string
  adr: AnalyticsMoney
}

export type AnalyticsStatus = {
  status: BookingStatus
  bookings: number
}

export type AnalyticsHotelRevenue = {
  hotelId: string
  hotelName: string
  revenue: AnalyticsMoney
}

export type AnalyticsHotelBookings = {
  hotelId: string
  hotelName: string
  bookings: number
}

export type AnalyticsRoomRevenue = {
  hotelId: string
  roomId: string
  roomName: string
  revenue: AnalyticsMoney
}

export type AnalyticsRoomBookings = {
  hotelId: string
  roomId: string
  roomName: string
  bookings: number
}

export type AnalyticsLeadTime = {
  range: number
  bookings: number
}

export type AdminBookingFilters = {
  accountId?: string
  hotelId?: string
  roomId?: string
  status?: BookingStatus
  checkInFrom?: string
  checkInTo?: string
  sort?: 'asc' | 'desc'
}

export type AdminAsset = {
  id: string
  target: {
    targetType: 'hotel' | 'room'
    targetId: string
  }
  file: {
    name: string
    contentType: string
    sizeBytes: number
    storageKey: string
  }
  status: string
  createdAt: string
  updatedAt: string
}

export type AdminAssetReservation = {
  asset: AdminAsset
  uploadUrl: string
  uploadHeaders: Record<string, string>
  expiresAt: string
}

type Page<T> = {
  items: T[]
  total: number
  limit: number
  offset: number
}

type ApiPayload<T> = {
  result?: T
  error?: {
    title?: string
    data?: unknown
  }
}

function messageFrom(payload: ApiPayload<unknown> | null, fallback: string) {
  const data = payload?.error?.data
  if (typeof data === 'string' && data) return data
  if (Array.isArray(data)) {
    const item = data.find((entry) => entry && typeof entry === 'object' && 'message' in entry)
    if (item && typeof item.message === 'string') return item.message
  }
  return payload?.error?.title ?? fallback
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { ...(init.headers as Record<string, string> | undefined) }
  if (init.body) headers['Content-Type'] = 'application/json'
  const response = await authenticatedFetch(path, { ...init, headers })
  const payload = (await response.json().catch(() => null)) as ApiPayload<T> | null

  if (!response.ok || !payload?.result) {
    throw new Error(messageFrom(payload, 'Не удалось выполнить запрос.'))
  }

  return payload.result
}

function query(params: Record<string, string | number | undefined>) {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') search.set(key, String(value))
  })
  return search.toString()
}

function analyticsQuery(filters: AnalyticsFilters) {
  return query({
    date_from: filters.dateFrom,
    date_to: filters.dateTo,
    hotel_id: filters.hotelId,
    room_id: filters.roomId,
    account_id: filters.accountId
  })
}

async function analyticsItems<T>(path: string, filters: AnalyticsFilters): Promise<T[]> {
  const page = await request<{ items: T[] }>(`/api/v1/analytics/${path}?${analyticsQuery(filters)}`)
  return page.items
}

export function analyticsPeriod(months = 12): { dateFrom: string; dateTo: string } {
  const now = new Date()
  const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - months + 1, 1))
  const to = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0))
  return { dateFrom: from.toISOString().slice(0, 10), dateTo: to.toISOString().slice(0, 10) }
}

export function loadAnalyticsMonthlyRevenue(filters: AnalyticsFilters): Promise<AnalyticsMonthlyRevenue[]> {
  return analyticsItems('monthly/revenue', filters)
}

export function loadAnalyticsMonthlyBookings(filters: AnalyticsFilters): Promise<AnalyticsMonthlyBookings[]> {
  return analyticsItems('monthly/bookings', filters)
}

export function loadAnalyticsMonthlyCompletedBookings(
  filters: AnalyticsFilters
): Promise<AnalyticsMonthlyCompletedBookings[]> {
  return analyticsItems('monthly/completed-bookings', filters)
}

export function loadAnalyticsMonthlyNights(filters: AnalyticsFilters): Promise<AnalyticsMonthlyNights[]> {
  return analyticsItems('monthly/nights', filters)
}

export function loadAnalyticsMonthlyAdr(filters: AnalyticsFilters): Promise<AnalyticsMonthlyAdr[]> {
  return analyticsItems('monthly/adr', filters)
}

export function loadAnalyticsStatuses(filters: AnalyticsFilters): Promise<AnalyticsStatus[]> {
  return analyticsItems('statuses', filters)
}

export function loadAnalyticsTopHotelsRevenue(filters: AnalyticsFilters): Promise<AnalyticsHotelRevenue[]> {
  return analyticsItems('top-hotels/revenue', filters)
}

export function loadAnalyticsTopHotelsBookings(filters: AnalyticsFilters): Promise<AnalyticsHotelBookings[]> {
  return analyticsItems('top-hotels/bookings', filters)
}

export function loadAnalyticsTopRoomsRevenue(filters: AnalyticsFilters): Promise<AnalyticsRoomRevenue[]> {
  return analyticsItems('top-rooms/revenue', filters)
}

export function loadAnalyticsTopRoomsBookings(filters: AnalyticsFilters): Promise<AnalyticsRoomBookings[]> {
  return analyticsItems('top-rooms/bookings', filters)
}

export function loadAnalyticsLeadTime(filters: AnalyticsFilters): Promise<AnalyticsLeadTime[]> {
  return analyticsItems('lead-time', filters)
}

export function loadAdminHotels(): Promise<Page<AdminHotel>> {
  return request(`/api/v1/hotels?${query({ limit: 100 })}`)
}

export function loadAdminHotelMap(): Promise<{ items: AdminHotelMapMarker[] }> {
  return request('/api/v1/hotels/map')
}

export function loadAdminAddressSuggestions(query: string, limit = 6): Promise<{ items: AdminAddressSuggestion[] }> {
  return request(`/api/v1/addresses/suggest?${new URLSearchParams({ query, limit: String(limit) })}`)
}

export function createAdminHotel(input: AdminHotelInput): Promise<AdminHotel> {
  return request('/api/v1/hotels', { method: 'POST', body: JSON.stringify(input) })
}

export function updateAdminHotel(hotelId: string, input: AdminHotelInput): Promise<AdminHotel> {
  return request(`/api/v1/hotels/${hotelId}`, { method: 'PUT', body: JSON.stringify(input) })
}

export function loadAdminRooms(hotelId?: string): Promise<Page<AdminRoom>> {
  return request(`/api/v1/rooms?${query({ limit: 100, hotel_id: hotelId })}`)
}

export function createAdminRoom(input: AdminRoomInput): Promise<AdminRoom> {
  return request('/api/v1/rooms', { method: 'POST', body: JSON.stringify(input) })
}

export function updateAdminRoom(roomId: string, input: AdminRoomInput): Promise<AdminRoom> {
  return request(`/api/v1/rooms/${roomId}`, { method: 'PUT', body: JSON.stringify(input) })
}

export function loadAdminAccount(accountId: string): Promise<AdminAccount> {
  return request(`/api/v1/accounts/${accountId}`)
}

export function loadAdminAccounts(role?: AccountRole): Promise<Page<AdminAccount>> {
  return request(`/api/v1/accounts?${query({ limit: 100, role })}`)
}

export function updateAdminAccountRole(accountId: string, role: AccountRole): Promise<AdminAccount> {
  return request(`/api/v1/accounts/${accountId}/role`, { method: 'PATCH', body: JSON.stringify({ role }) })
}

export function loadAdminBookings(filters: AdminBookingFilters = {}): Promise<Page<AdminBooking>> {
  return request(
    `/api/v1/bookings/all?${query({
      limit: 100,
      account_id: filters.accountId,
      hotel_id: filters.hotelId,
      room_id: filters.roomId,
      status: filters.status,
      check_in_from: filters.checkInFrom,
      check_in_to: filters.checkInTo,
      sort: filters.sort
    })}`
  )
}

export function cancelAdminBooking(bookingId: string): Promise<AdminBooking> {
  return request(`/api/v1/bookings/${bookingId}/cancellation`, { method: 'POST' })
}

export function completeAdminBooking(bookingId: string): Promise<AdminBooking> {
  return request(`/api/v1/bookings/${bookingId}/completion`, { method: 'POST' })
}

export function loadAdminAssets(targetType: 'hotel' | 'room', targetId: string): Promise<{ items: AdminAsset[]; total: number }> {
  return request(
    `/api/v1/catalog/assets?${query({
      target_type: targetType,
      target_id: targetId,
      limit: 100
    })}`
  )
}

export function reserveAdminAsset(
  targetType: 'hotel' | 'room',
  targetId: string,
  file: {
    name: string
    contentType: string
    sizeBytes: number
    checksumAlgorithm: string
    checksumValue: string
  }
): Promise<AdminAssetReservation> {
  return request('/api/v1/catalog/assets', {
    method: 'POST',
    body: JSON.stringify({
      target: {
        target_type: targetType,
        target_id: targetId
      },
      file: {
        name: file.name,
        content_type: file.contentType,
        size_bytes: file.sizeBytes,
        checksum_algorithm: file.checksumAlgorithm,
        checksum_value: file.checksumValue
      }
    })
  })
}

export function completeAdminAsset(assetId: string): Promise<AdminAsset> {
  return request(`/api/v1/catalog/assets/${assetId}/complete`, { method: 'POST' })
}

export function deleteAdminAsset(assetId: string): Promise<null> {
  return request(`/api/v1/catalog/assets/${assetId}`, { method: 'DELETE' })
}

export function loadAdminAssetUrl(assetId: string): Promise<{ url: string }> {
  return request(`/api/v1/catalog/assets/${assetId}/download`)
}

export async function sha256File(file: File): Promise<string> {
  const buffer = await file.arrayBuffer()
  const digest = await crypto.subtle.digest('SHA-256', buffer)
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

export async function uploadAdminAsset(
  targetType: 'hotel' | 'room',
  targetId: string,
  file: File
): Promise<AdminAsset> {
  const reservation = await reserveAdminAsset(targetType, targetId, {
    name: file.name,
    contentType: file.type,
    sizeBytes: file.size,
    checksumAlgorithm: 'sha256',
    checksumValue: await sha256File(file)
  })

  const upload = await fetch(reservation.uploadUrl, {
    method: 'PUT',
    headers: reservation.uploadHeaders,
    body: file
  })

  if (!upload.ok) {
    throw new Error('Не удалось загрузить файл в хранилище.')
  }

  return completeAdminAsset(reservation.asset.id)
}
