import { authenticatedFetch } from '@/application/modules/auth/api'

export type HotelSearchInput = {
  city?: string
  propertyType?: string
  stars?: number
  maxPrice?: number
}

export type RoomSearchInput = {
  hotelId?: string
  city?: string
  guests?: number
  maxPrice?: number
  excludedRoomIds?: string[]
  categories?: string[]
  stars?: number[]
  propertyTypes?: string[]
  minArea?: number
  maxArea?: number
}

export type RoomMapMarker = {
  roomId: string
  hotelId: string
  latitude: number
  longitude: number
  price: number
}

export type CatalogHotel = {
  id: string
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
    propertyType: string
    stars: number
  }
  createdAt: string
  updatedAt: string
}

export type CatalogRoom = {
  id: string
  hotelId: string
  details: {
    name: string
    description: string
  }
  specification: {
    category: string
    capacity: number
    area: number
  }
  price: {
    amount: number
  }
  createdAt: string
  updatedAt: string
}

export type CatalogPage<T> = {
  items: T[]
  total: number
  limit: number
  offset: number
}

export type CatalogSearchRequest =
  { section: 'hotels'; input: HotelSearchInput } | { section: 'rooms'; input: RoomSearchInput }

export type CatalogPageRequest = {
  limit: number
  offset: number
  sort?: 'asc' | 'desc'
}

type CatalogResponse<T> = {
  result?: CatalogPage<T>
  error?: {
    title?: string
  }
}

async function searchCatalog<T>(
  path: string,
  params: Record<string, string | number | string[] | number[] | undefined>
): Promise<CatalogPage<T>> {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      value.forEach((item) => search.append(key, String(item)))
    } else if (value !== undefined && value !== '') {
      search.set(key, String(value))
    }
  })

  const response = await authenticatedFetch(`${path}?${search}`)
  const payload = (await response.json().catch(() => null)) as CatalogResponse<T> | null

  if (!response.ok || !payload?.result) {
    throw new Error(payload?.error?.title ?? 'Не удалось загрузить каталог.')
  }

  return payload.result
}

export function searchHotels(input: HotelSearchInput, page: CatalogPageRequest): Promise<CatalogPage<CatalogHotel>> {
  return searchCatalog('/api/v1/hotels', {
    city: input.city,
    property_type: input.propertyType,
    stars: input.stars,
    max_price: input.maxPrice,
    limit: page.limit,
    offset: page.offset,
    sort: page.sort
  })
}

export function searchRooms(input: RoomSearchInput, page: CatalogPageRequest): Promise<CatalogPage<CatalogRoom>> {
  return searchCatalog('/api/v1/rooms', {
    hotel_id: input.hotelId,
    city: input.city,
    guests: input.guests,
    max_price: input.maxPrice,
    excluded_room_ids: input.excludedRoomIds,
    category: input.categories,
    stars: input.stars,
    property_type: input.propertyTypes,
    min_area: input.minArea,
    max_area: input.maxArea,
    limit: page.limit,
    offset: page.offset,
    sort: page.sort
  })
}

export async function searchRoomMap(input: RoomSearchInput, signal?: AbortSignal): Promise<RoomMapMarker[]> {
  const search = new URLSearchParams()
  const params: Record<string, string | number | string[] | number[] | undefined> = {
    hotel_id: input.hotelId,
    city: input.city,
    guests: input.guests,
    max_price: input.maxPrice,
    excluded_room_ids: input.excludedRoomIds,
    category: input.categories,
    stars: input.stars,
    property_type: input.propertyTypes,
    min_area: input.minArea,
    max_area: input.maxArea
  }

  Object.entries(params).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      value.forEach((item) => search.append(key, String(item)))
    } else if (value !== undefined && value !== '') {
      search.set(key, String(value))
    }
  })

  const response = await authenticatedFetch(`/api/v1/rooms/map?${search}`, { signal })
  const payload = (await response.json().catch(() => null)) as {
    result?: { items?: RoomMapMarker[] }
    error?: { title?: string }
  } | null

  if (!response.ok || !payload?.result) {
    throw new Error(payload?.error?.title ?? 'Не удалось загрузить карту.')
  }

  return payload.result.items ?? []
}

export async function getHotelById(hotelId: string): Promise<CatalogHotel> {
  const response = await authenticatedFetch(`/api/v1/hotels/${hotelId}`)
  const payload = (await response.json().catch(() => null)) as {
    result?: CatalogHotel
    error?: { title?: string }
  } | null

  if (!response.ok || !payload?.result) {
    throw new Error(payload?.error?.title ?? 'Не удалось загрузить отель.')
  }

  return payload.result
}

export async function getRoomById(roomId: string): Promise<CatalogRoom> {
  const response = await authenticatedFetch(`/api/v1/rooms/${roomId}`)
  const payload = (await response.json().catch(() => null)) as {
    result?: CatalogRoom
    error?: { title?: string }
  } | null

  if (!response.ok || !payload?.result) {
    throw new Error(payload?.error?.title ?? 'Не удалось загрузить номер.')
  }

  return payload.result
}
