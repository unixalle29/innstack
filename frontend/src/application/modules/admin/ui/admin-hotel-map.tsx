import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, Loader2, MapPin } from 'lucide-react'

import type { AdminHotelMapMarker } from '@/application/modules/admin/api/admin.api'
import { cn } from '@/library/utils'

type YandexMaps = {
  Map: new (element: HTMLElement, options: Record<string, unknown>) => YandexMap
  Placemark: new (coords: [number, number], properties: Record<string, unknown>, options: Record<string, unknown>) => unknown
  ready: (callback: () => void) => void
}

type YandexMap = {
  geoObjects: { add: (object: unknown) => void; removeAll: () => void }
  setBounds: (bounds: unknown, options: Record<string, unknown>) => void
  setCenter: (center: [number, number], zoom?: number) => void
  options: { set: (key: string, value: unknown) => void }
  destroy: () => void
}

const MARKER_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" width="40" height="48" viewBox="0 0 40 48">
  <path d="M20 1C9.5 1 1 9.5 1 20c0 13 19 27 19 27s19-14 19-27C39 9.5 30.5 1 20 1Z" fill="#5b42bd" stroke="#ffffff" stroke-width="2"/>
  <rect x="12" y="12" width="16" height="16" rx="3" fill="#ffffff"/>
  <path d="M16 25V18h8v7M19 25v-3h2v3" fill="none" stroke="#5b42bd" stroke-width="1.6" stroke-linejoin="round"/>
</svg>`
const MARKER_ICON = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(MARKER_SVG)}`

let mapsPromise: Promise<YandexMaps> | null = null

function loadYandexMaps() {
  const current = (window as unknown as { ymaps?: YandexMaps }).ymaps
  if (current) return Promise.resolve(current)
  if (mapsPromise) return mapsPromise
  mapsPromise = new Promise<YandexMaps>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-innstack-admin-ymaps]')
    const script = existing ?? document.createElement('script')
    script.dataset.innstackAdminYmaps = 'true'
    script.src = 'https://api-maps.yandex.ru/2.1/?lang=ru_RU'
    script.async = true
    script.onload = () => {
      const loaded = (window as unknown as { ymaps?: YandexMaps }).ymaps
      if (!loaded) return reject(new Error('Yandex Maps is unavailable'))
      loaded.ready(() => resolve(loaded))
    }
    script.onerror = () => reject(new Error('Failed to load Yandex Maps'))
    if (!existing) document.head.appendChild(script)
  })
  return mapsPromise
}

export function AdminHotelMap({ markers, loading, className }: { markers: AdminHotelMapMarker[]; loading: boolean; className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<YandexMap | null>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState(false)

  const mapArea = useMemo(() => {
    if (markers.length === 0) return null
    const latitudes = markers.map((marker) => marker.latitude)
    const longitudes = markers.map((marker) => marker.longitude)
    const latPadding = Math.max(0.1, (Math.max(...latitudes) - Math.min(...latitudes)) * 0.25)
    const lonPadding = Math.max(0.1, (Math.max(...longitudes) - Math.min(...longitudes)) * 0.25)
    return [
      [Math.min(...latitudes) - latPadding, Math.min(...longitudes) - lonPadding],
      [Math.max(...latitudes) + latPadding, Math.max(...longitudes) + lonPadding]
    ] as [[number, number], [number, number]]
  }, [markers])

  useEffect(() => {
    let active = true
    const container = containerRef.current
    if (!container) return
    void loadYandexMaps()
      .then((ymaps) => {
        if (!active) return
        const map = new ymaps.Map(container, {
          center: [56.5, 41.5],
          zoom: 4,
          controls: [],
          behaviors: ['drag', 'multiTouch', 'scrollZoom']
        })
        map.options.set('minZoom', 3)
        map.options.set('maxZoom', 17)
        mapRef.current = map
        setReady(true)
      })
      .catch(() => active && setError(true))
    return () => {
      active = false
      mapRef.current?.destroy()
      mapRef.current = null
    }
  }, [])

  useEffect(() => {
    const ymaps = (window as unknown as { ymaps?: YandexMaps }).ymaps
    const map = mapRef.current
    if (!ready || !ymaps || !map) return
    map.geoObjects.removeAll()
    markers.forEach((marker) => {
      map.geoObjects.add(
        new ymaps.Placemark(
          [marker.latitude, marker.longitude],
          {
            hintContent: marker.name,
            balloonContent: `<strong>${marker.name}</strong><br/>${marker.stars} звёзд`
          },
          {
            iconLayout: 'default#image',
            iconImageHref: MARKER_ICON,
            iconImageSize: [40, 48],
            iconImageOffset: [-20, -46],
            cursor: 'pointer'
          }
        )
      )
    })
    if (markers.length === 1) {
      map.setCenter([markers[0].latitude, markers[0].longitude], 13)
    } else if (markers.length > 1) {
      const latitudes = markers.map((marker) => marker.latitude)
      const longitudes = markers.map((marker) => marker.longitude)
      const latitudeSpread = Math.max(...latitudes) - Math.min(...latitudes)
      const longitudeSpread = Math.max(...longitudes) - Math.min(...longitudes)
      const center: [number, number] = [
        latitudes.reduce((sum, value) => sum + value, 0) / latitudes.length,
        longitudes.reduce((sum, value) => sum + value, 0) / longitudes.length
      ]
      if (latitudeSpread < 0.35 && longitudeSpread < 0.35) {
        map.setCenter(center, 13)
      } else {
        map.setBounds(mapArea ?? [[Math.min(...latitudes), Math.min(...longitudes)], [Math.max(...latitudes), Math.max(...longitudes)]], { checkZoomRange: true, zoomMargin: 60 })
      }
    }
  }, [mapArea, markers, ready])

  return (
    <div className={cn('relative min-h-[32rem] overflow-hidden rounded-[1.4rem] border border-line bg-[#e9eee4]', className)}>
      <div ref={containerRef} className='absolute inset-0' />
      {loading && (
        <div className='absolute inset-0 z-10 flex items-center justify-center bg-[#e9eee4]/70 backdrop-blur-sm'>
          <span className='flex items-center gap-2 rounded-full border border-line bg-card px-4 py-2 text-xs font-medium text-muted shadow-sm'><Loader2 aria-hidden='true' className='size-4 animate-spin' /> Загружаем карту</span>
        </div>
      )}
      {error && (
        <div className='absolute inset-0 z-10 flex flex-col items-center justify-center bg-card/92 p-6 text-center'>
          <span className='flex size-11 items-center justify-center rounded-xl bg-amber-50 text-amber-700'><AlertTriangle aria-hidden='true' className='size-5' /></span>
          <p className='mt-3 text-sm font-medium text-ink'>Карта недоступна</p>
          <p className='mt-1 text-xs text-muted'>Проверьте соединение и обновите страницу.</p>
        </div>
      )}
      {!loading && !error && markers.length === 0 && (
        <div className='absolute inset-0 flex flex-col items-center justify-center bg-card/90 p-6 text-center'>
          <span className='flex size-11 items-center justify-center rounded-xl bg-paper text-muted'><MapPin aria-hidden='true' className='size-5' /></span>
          <p className='mt-3 text-sm font-medium text-ink'>Отелей пока нет</p>
          <p className='mt-1 text-xs text-muted'>Добавьте отель, чтобы он появился на карте.</p>
        </div>
      )}
    </div>
  )
}
