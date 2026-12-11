import { authenticatedFetch } from '@/application/modules/auth/api'

export type Favorite = {
  id: string
  roomId: string
  createdAt: string
}

export type FavoritesPage = {
  items: Favorite[]
  total: number
  limit: number
  offset: number
}

type FavoritesResponse = {
  result?: FavoritesPage
  error?: { title?: string }
}

type FavoriteResponse = {
  result?: Favorite
  error?: { title?: string }
}

export async function loadFavorites(limit = 100, offset = 0): Promise<FavoritesPage> {
  const response = await authenticatedFetch(`/api/v1/favorites?limit=${limit}&offset=${offset}`)
  const payload = (await response.json().catch(() => null)) as FavoritesResponse | null

  if (!response.ok || !payload?.result) {
    throw new Error(payload?.error?.title ?? 'Не удалось загрузить избранное.')
  }

  return payload.result
}

export async function addFavorite(roomId: string): Promise<Favorite> {
  const response = await authenticatedFetch(`/api/v1/favorites/rooms/${roomId}`, { method: 'POST' })
  const payload = (await response.json().catch(() => null)) as FavoriteResponse | null

  if (!response.ok || !payload?.result) {
    throw new Error(payload?.error?.title ?? 'Не удалось добавить в избранное.')
  }

  return payload.result
}

export async function removeFavorite(roomId: string): Promise<void> {
  const response = await authenticatedFetch(`/api/v1/favorites/rooms/${roomId}`, { method: 'DELETE' })
  const payload = (await response.json().catch(() => null)) as { error?: { title?: string } } | null

  if (!response.ok) {
    throw new Error(payload?.error?.title ?? 'Не удалось убрать из избранного.')
  }
}
