import { authenticatedFetch } from '@/application/modules/auth/api'

export type CatalogAssetTargetType = 'hotel' | 'room'

export type CatalogAsset = {
  id: string
  target: {
    targetType: CatalogAssetTargetType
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

type AssetListPayload = {
  result?: {
    items?: CatalogAsset[]
  }
  error?: {
    title?: string
  }
}

type AssetDownloadPayload = {
  result?: {
    url?: string
  }
  error?: {
    title?: string
  }
}

type CachedImages = {
  expiresAt: number
  promise: Promise<string[]>
}

const IMAGE_CACHE_TTL = 4 * 60 * 1000
const imageCache = new Map<string, CachedImages>()

async function loadAssets(targetType: CatalogAssetTargetType, targetId: string, limit: number) {
  const params = new URLSearchParams({
    target_type: targetType,
    target_id: targetId,
    limit: String(limit)
  })
  const response = await authenticatedFetch(`/api/v1/catalog/assets?${params}`)
  const payload = (await response.json().catch(() => null)) as AssetListPayload | null

  if (!response.ok || !payload?.result) {
    throw new Error(payload?.error?.title ?? 'Не удалось загрузить изображения.')
  }

  return payload.result.items ?? []
}

async function loadDownloadUrl(assetId: string) {
  const response = await authenticatedFetch(`/api/v1/catalog/assets/${assetId}/download`)
  const payload = (await response.json().catch(() => null)) as AssetDownloadPayload | null

  if (!response.ok || !payload?.result?.url) {
    throw new Error(payload?.error?.title ?? 'Не удалось получить ссылку на изображение.')
  }

  return payload.result.url
}

export function loadCatalogAssetImages(
  targetType: CatalogAssetTargetType,
  targetId: string,
  limit = 5
): Promise<string[]> {
  const key = `${targetType}:${targetId}:${limit}`
  const cached = imageCache.get(key)

  if (cached && cached.expiresAt > Date.now()) {
    return cached.promise
  }

  const promise = (async () => {
    const assets = await loadAssets(targetType, targetId, limit)
    return Promise.all(assets.map((asset) => loadDownloadUrl(asset.id)))
  })()

  imageCache.set(key, { expiresAt: Date.now() + IMAGE_CACHE_TTL, promise })
  return promise
}
