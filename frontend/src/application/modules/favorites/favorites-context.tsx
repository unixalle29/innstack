import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

import { getAuthSession } from '@/application/modules/auth/api'

import { addFavorite, loadFavorites, removeFavorite, type Favorite } from './api'

type FavoritesContextValue = {
  roomIds: string[]
  favoriteIds: Set<string>
  toggleFavorite: (roomId: string) => void
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null)

function roomIdsFrom(items: Favorite[]) {
  return items.map((item) => item.roomId)
}

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [roomIds, setRoomIds] = useState<string[]>([])

  const refresh = useCallback(async () => {
    if (!getAuthSession()) {
      setRoomIds([])
      return
    }

    try {
      const items: Favorite[] = []
      let offset = 0

      for (;;) {
        const page = await loadFavorites(100, offset)
        items.push(...page.items)
        offset += page.items.length
        if (offset >= page.total || page.items.length === 0) {
          break
        }
      }

      setRoomIds(roomIdsFrom(items))
    } catch {
      setRoomIds([])
    }
  }, [])

  useEffect(() => {
    void refresh()
    const handleAuthChanged = () => void refresh()
    window.addEventListener('innstack:auth-changed', handleAuthChanged)
    return () => window.removeEventListener('innstack:auth-changed', handleAuthChanged)
  }, [refresh])

  const favoriteIds = useMemo(() => new Set(roomIds), [roomIds])

  function toggleFavorite(roomId: string) {
    const isFavorite = roomIds.includes(roomId)
    setRoomIds((current) => (isFavorite ? current.filter((id) => id !== roomId) : [...current, roomId]))

    const request = isFavorite ? removeFavorite(roomId) : addFavorite(roomId)

    void request.catch(() => {
      void refresh()
    })
  }

  return (
    <FavoritesContext.Provider value={{ roomIds, favoriteIds, toggleFavorite }}>{children}</FavoritesContext.Provider>
  )
}

export function useFavorites() {
  const context = useContext(FavoritesContext)
  if (!context) {
    throw new Error('useFavorites must be used within FavoritesProvider')
  }
  return context
}
