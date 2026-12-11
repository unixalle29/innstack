import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, ExternalLink, Loader2, MapPin } from 'lucide-react'

import { cn } from '@/library/utils'

import type { RoomMapMarker } from '../api'

type YandexMaps = {
  Map: new (element: HTMLElement, options: Record<string, unknown>) => YandexMap
  Placemark: new (
    coords: [number, number],
    properties: Record<string, unknown>,
    options: Record<string, unknown>
  ) => unknown
  ready: (callback: () => void) => void
}

type MapBounds = [[number, number], [number, number]]

type YandexMap = {
  geoObjects: {
    add: (object: unknown) => void
    removeAll: () => void
    getBounds: () => unknown
  }
  setBounds: (bounds: unknown, options: Record<string, unknown>) => void
  setCenter: (center: [number, number], zoom?: number) => void
  setZoom: (zoom: number) => void
  options: { set: (key: string, value: unknown) => void }
  destroy: () => void
}

declare global {
  interface Window {
    ymaps?: YandexMaps
  }
}

let mapsPromise: Promise<YandexMaps> | null = null

function loadYandexMaps() {
  if (window.ymaps) {
    return Promise.resolve(window.ymaps)
  }
  if (mapsPromise) {
    return mapsPromise
  }

  mapsPromise = new Promise<YandexMaps>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-innstack-ymaps]')
    const script = existing ?? document.createElement('script')
    script.dataset.innstackYmaps = 'true'
    script.src = 'https://api-maps.yandex.ru/2.1/?lang=ru_RU'
    script.async = true
    script.onload = () => {
      if (!window.ymaps) {
        reject(new Error('Yandex Maps is unavailable'))
        return
      }
      window.ymaps.ready(() => resolve(window.ymaps as YandexMaps))
    }
    script.onerror = () => reject(new Error('Failed to load Yandex Maps'))
    if (!existing) {
      document.head.appendChild(script)
    }
  })

  return mapsPromise
}

function priceIcon(price: number, active: boolean) {
  const width = 96
  const height = 40
  const fill = active ? '#2a165f' : '#5b42bd'
  const label = `от ${price.toLocaleString('ru-RU')} ₽`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs><filter id="s" x="-40%" y="-40%" width="180%" height="200%"><feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#2a165f" flood-opacity=".28"/></filter></defs><rect x="2" y="1" width="${width - 4}" height="29" rx="14.5" fill="${fill}" filter="url(#s)"/><path d="M${width / 2 - 6} 29 L${width / 2} 38 L${width / 2 + 6} 29 Z" fill="${fill}"/><text x="${width / 2}" y="20" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="#ffffff">${label}</text></svg>`
  return { href: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`, size: [width, height] }
}

export function RoomsMap({
  markers,
  loading,
  className,
  mobile = false
}: {
  markers: RoomMapMarker[]
  loading: boolean
  className?: string
  mobile?: boolean
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<YandexMap | null>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState(false)

  const hotelMarkers = useMemo(() => {
    const byHotel = new Map<
      string,
      { hotelId: string; latitude: number; longitude: number; price: number; rooms: number }
    >()
    markers.forEach((marker) => {
      const current = byHotel.get(marker.hotelId)
      if (!current) {
        byHotel.set(marker.hotelId, {
          hotelId: marker.hotelId,
          latitude: marker.latitude,
          longitude: marker.longitude,
          price: marker.price,
          rooms: 1
        })
        return
      }
      current.price = Math.min(current.price, marker.price)
      current.rooms += 1
    })
    return Array.from(byHotel.values())
  }, [markers])

  const mapArea = useMemo<MapBounds | null>(() => {
    if (hotelMarkers.length === 0) {
      return null
    }

    const latitudes = hotelMarkers.map((marker) => marker.latitude)
    const longitudes = hotelMarkers.map((marker) => marker.longitude)
    const minLatitude = Math.min(...latitudes)
    const maxLatitude = Math.max(...latitudes)
    const minLongitude = Math.min(...longitudes)
    const maxLongitude = Math.max(...longitudes)
    const latitudePadding = Math.max(0.4, (maxLatitude - minLatitude) * 0.25)
    const longitudePadding = Math.max(0.4, (maxLongitude - minLongitude) * 0.25)

    return [
      [minLatitude - latitudePadding, minLongitude - longitudePadding],
      [maxLatitude + latitudePadding, maxLongitude + longitudePadding]
    ]
  }, [hotelMarkers])

  useEffect(() => {
    let active = true
    const container = containerRef.current
    if (!container) {
      return
    }

    void loadYandexMaps()
      .then((ymaps) => {
        if (!active) {
          return
        }
        const map = new ymaps.Map(container, {
          center: [56.5, 41.5],
          zoom: 4,
          maxZoom: 17,
          controls: [],
          behaviors: ['drag', 'multiTouch', 'scrollZoom']
        })
        map.options.set('maxZoom', 17)
        map.options.set('minZoom', 3)
        mapRef.current = map
        setReady(true)
      })
      .catch(() => {
        if (active) {
          setError(true)
        }
      })

    return () => {
      active = false
      mapRef.current?.destroy()
      mapRef.current = null
    }
  }, [])

  useEffect(() => {
    const ymaps = window.ymaps
    const map = mapRef.current
    if (!ready || !ymaps || !map) {
      return
    }

    map.geoObjects.removeAll()
    map.options.set('restrictMapArea', mapArea ?? false)

    const placemarks = hotelMarkers.map((marker, index) => {
      const icon = priceIcon(marker.price, index === 0)
      return new ymaps.Placemark(
        [marker.latitude, marker.longitude],
        {
          hintContent: `${marker.rooms.toLocaleString('ru-RU')} номеров · от ${marker.price.toLocaleString('ru-RU')} ₽`
        },
        {
          iconLayout: 'default#image',
          iconImageHref: icon.href,
          iconImageSize: icon.size,
          iconImageOffset: [-icon.size[0] / 2, -icon.size[1]],
          cursor: 'pointer'
        }
      )
    })

    placemarks.forEach((placemark) => map.geoObjects.add(placemark))

    if (hotelMarkers.length === 1) {
      map.setCenter([hotelMarkers[0].latitude, hotelMarkers[0].longitude], 12)
    } else if (hotelMarkers.length > 1) {
      const latitudes = hotelMarkers.map((marker) => marker.latitude)
      const longitudes = hotelMarkers.map((marker) => marker.longitude)
      const latitudeSpread = Math.max(...latitudes) - Math.min(...latitudes)
      const longitudeSpread = Math.max(...longitudes) - Math.min(...longitudes)
      if (latitudeSpread > 18 || longitudeSpread > 42) {
        map.setCenter([56.5, 41.5], 3)
      } else {
        map.setBounds(
          [
            [Math.min(...latitudes), Math.min(...longitudes)],
            [Math.max(...latitudes), Math.max(...longitudes)]
          ],
          { checkZoomRange: true, zoomMargin: 50 }
        )
      }
    }
  }, [hotelMarkers, mapArea, ready])

  return (
    <aside
      className={cn(
        mobile
          ? 'relative h-[calc(100svh-12rem)] min-h-[26rem] overflow-hidden rounded-[1.5rem] border border-line bg-card shadow-[0_18px_55px_rgb(25_21_36_/_0.1)] min-[1280px]:sticky min-[1280px]:top-[5.5rem] min-[1280px]:h-[calc(100vh-5.5rem)] min-[1280px]:min-h-0'
          : 'sticky top-[5.5rem] h-[calc(100vh-5.5rem)] overflow-hidden rounded-[1.5rem] border border-line bg-card shadow-[0_18px_55px_rgb(25_21_36_/_0.1)]',
        className
      )}
    >
      <div className='flex h-full flex-col'>
        <div className='hidden items-center justify-between gap-3 border-b border-line bg-gradient-to-b from-[#f8f5ff] to-card px-4 py-3.5 min-[1280px]:flex'>
          <div className='flex items-center gap-2.5'>
            <span className='flex size-9 items-center justify-center rounded-xl bg-accent-soft text-accent-deep'>
              <MapPin aria-hidden='true' className='size-4' />
            </span>
            <div>
              <p className='text-[15px] font-semibold tracking-[-0.03em] text-ink'>На карте</p>
              <p className='text-[10px] text-muted'>{hotelMarkers.length.toLocaleString('ru-RU')} отелей</p>
            </div>
          </div>
          <a
            href='https://yandex.ru/maps/'
            target='_blank'
            rel='noreferrer'
            className='flex size-9 items-center justify-center rounded-lg border border-line text-muted transition-colors hover:text-accent-deep'
            aria-label='Открыть Яндекс Карты'
          >
            <ExternalLink aria-hidden='true' className='size-4' />
          </a>
        </div>

        <div className='relative min-h-0 flex-1 overflow-hidden bg-[#e8efe3]'>
          <div ref={containerRef} className='absolute inset-0' />
          {loading && (
            <div className='absolute inset-0 z-10 flex items-center justify-center bg-card/60 backdrop-blur-sm'>
              <span className='flex items-center gap-2 rounded-full border border-line bg-card px-4 py-2 text-xs text-muted shadow-sm'>
                <Loader2 aria-hidden='true' className='size-4 animate-spin text-accent' />
                Обновляем карту
              </span>
            </div>
          )}
          {!loading && error && (
            <div className='absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-paper/90 px-6 text-center'>
              <AlertTriangle aria-hidden='true' className='size-5 text-rose-500' />
              <p className='text-sm font-medium text-ink'>Карта недоступна</p>
              <p className='text-xs text-muted'>Попробуйте обновить страницу.</p>
            </div>
          )}
          {!loading && !error && hotelMarkers.length === 0 && (
            <div className='absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-paper/90 px-6 text-center'>
              <MapPin aria-hidden='true' className='size-5 text-muted' />
              <p className='text-sm font-medium text-ink'>Здесь пока пусто</p>
              <p className='text-xs text-muted'>Измените фильтры или город.</p>
            </div>
          )}
        </div>

        <div className='flex items-center justify-between gap-3 border-t border-line px-4 py-3'>
          <div>
            <p className='text-xs font-semibold text-ink'>Цены за ночь</p>
            <p className='mt-0.5 text-[10px] text-muted'>Нажмите на маркер, чтобы увидеть цену</p>
          </div>
          <span className='rounded-full border border-line bg-paper px-2.5 py-1 text-[10px] text-muted'>
            Яндекс Карты
          </span>
        </div>
      </div>
    </aside>
  )
}
