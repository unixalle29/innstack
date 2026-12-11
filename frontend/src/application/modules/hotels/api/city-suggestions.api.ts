import { authenticatedFetch } from '@/application/modules/auth/api'

export type CitySuggestion = {
  details: {
    city: string
    region: string
    regionType: string | null
    regionTypeFull: string | null
  }
  coordinates: {
    latitude: number | null
    longitude: number | null
  }
}

type CitySuggestionsPayload = {
  result?: {
    items: CitySuggestion[]
  }
  error?: {
    title?: string
  }
}

export async function loadCitySuggestions(query: string, limit = 8, signal?: AbortSignal): Promise<CitySuggestion[]> {
  const search = new URLSearchParams({ query, limit: String(limit) })
  const response = await authenticatedFetch(`/api/v1/cities/suggest?${search}`, { signal })
  const payload = (await response.json().catch(() => null)) as CitySuggestionsPayload | null

  if (!response.ok || !payload?.result) {
    throw new Error(payload?.error?.title ?? 'Не удалось загрузить города.')
  }

  return payload.result.items
}

export function formatCityRegionLabel(suggestion: CitySuggestion) {
  const { city, region, regionType, regionTypeFull } = suggestion.details

  if (!region || city === region) {
    return ''
  }

  if (regionType === 'респ' && regionTypeFull) {
    return `${regionTypeFull[0].toUpperCase()}${regionTypeFull.slice(1)} ${region}`
  }

  if (regionTypeFull) {
    return `${region} ${regionTypeFull}`
  }

  return region
}
