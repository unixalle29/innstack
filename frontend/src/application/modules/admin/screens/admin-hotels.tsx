import { useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, Building2, MapPin, Plus, Star } from 'lucide-react'
import { Link } from 'react-router-dom'

import { routes } from '@/application/core/config'
import {
  loadAdminHotels,
  loadAdminRooms,
  type AdminHotel,
  type AdminRoom
} from '@/application/modules/admin/api/admin.api'
import { EmptyState, InlineNotice, SkeletonRows } from '@/application/modules/admin/ui/admin-ui'
import { AdminPagination } from '@/application/modules/admin/ui/admin-pagination'
import { AdminHotelMap } from '@/application/modules/admin/ui/admin-hotel-map'
import { AdminPhoto } from '@/application/modules/admin/ui/admin-photo'
import { propertyTypeLabels } from '@/application/modules/admin/ui/hotel-constants'
import { useCatalogImages } from '@/application/modules/hotels/ui/catalog-images'
import { Button } from '@/library/ui'
import { cn } from '@/library/utils'

const PAGE_SIZE = 20

export function AdminHotels() {
  const [hotels, setHotels] = useState<AdminHotel[]>([])
  const [rooms, setRooms] = useState<AdminRoom[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)

  async function load() {
    setLoading(true)
    setError('')
    try {
      const [hotelPage, roomPage] = await Promise.all([loadAdminHotels(), loadAdminRooms()])
      setHotels(hotelPage.items)
      setRooms(roomPage.items)
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Не удалось загрузить отели.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])
  const roomsByHotel = useMemo(() => {
    const grouped = new Map<string, AdminRoom[]>()
    rooms.forEach((room) => grouped.set(room.hotelId, [...(grouped.get(room.hotelId) ?? []), room]))
    return grouped
  }, [rooms])

  const cityCount = useMemo(() => new Set(hotels.map((hotel) => hotel.address.city)).size, [hotels])
  const mapMarkers = useMemo(
    () => hotels.map((hotel) => ({
      hotelId: hotel.id,
      name: hotel.details.name,
      stars: hotel.classification.stars,
      latitude: hotel.address.latitude,
      longitude: hotel.address.longitude
    })),
    [hotels]
  )

  const hotelsLabel = plural(hotels.length, 'отель', 'отеля', 'отелей')
  const roomsLabel = plural(rooms.length, 'номер', 'номера', 'номеров')
  const citiesLabel = plural(cityCount, 'город', 'города', 'городов')
  const pageCount = Math.max(1, Math.ceil(hotels.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const pageStart = (currentPage - 1) * PAGE_SIZE
  const pageItems = hotels.slice(pageStart, pageStart + PAGE_SIZE)
  const pageEnd = Math.min(pageStart + PAGE_SIZE, hotels.length)

  useEffect(() => {
    if (page > pageCount) setPage(pageCount)
  }, [page, pageCount])




  return (
    <div className='space-y-5'>
      <header className='flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between'>
        <div>
          <h1 className='text-[clamp(2rem,3.2vw,2.8rem)] font-medium leading-none tracking-[-0.06em] text-ink'>Отели</h1>
          <p className='mt-2 text-xs text-muted'>
            {hotels.length} {hotelsLabel} <span className='mx-1 text-line'>/</span>
            {rooms.length} {roomsLabel} <span className='mx-1 text-line'>/</span>
            {cityCount} {citiesLabel}
          </p>
        </div>
        <Button asChild size='sm' className='rounded-lg'>
          <Link to={`${routes.admin_hotels.root}/new`}><Plus aria-hidden='true' className='size-4' /> Добавить отель</Link>
        </Button>
      </header>

      {error && <InlineNotice tone='error' onClose={() => setError('')}>{error}</InlineNotice>}

      {loading ? (
        <SkeletonRows rows={5} />
      ) : hotels.length === 0 ? (
        <EmptyState
          icon={<Building2 aria-hidden='true' className='size-5' />}
          title='Отелей пока нет'
          description='Добавьте первый отель — после этого можно будет заполнить номера и фотографии.'
          action={<Button asChild size='sm' className='rounded-lg'><Link to={`${routes.admin_hotels.root}/new`}><Plus aria-hidden='true' className='size-4' /> Добавить отель</Link></Button>}
        />
      ) : (
        <div className='space-y-4'>
          <div className='grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(360px,0.8fr)]'>
            <div className='order-2 overflow-hidden rounded-xl border border-line bg-card xl:order-1'>
              {pageItems.map((hotel) => (
                <HotelRow key={hotel.id} hotel={hotel} rooms={roomsByHotel.get(hotel.id) ?? []} />
              ))}
            </div>
            <div className='order-1 xl:sticky xl:top-24 xl:order-2'>
              <AdminHotelMap markers={mapMarkers} loading={false} className='h-64 min-h-[260px] xl:h-full' />
            </div>
          </div>
          <AdminPagination
            page={currentPage}
            pageCount={pageCount}
            pageStart={pageStart}
            pageEnd={pageEnd}
            total={hotels.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
            ariaLabel='Пагинация отелей'
            className='rounded-xl border border-line bg-card'
          />
        </div>
      )}

    </div>
  )
}

function HotelRow({ hotel, rooms }: { hotel: AdminHotel; rooms: AdminRoom[] }) {
  const { images } = useCatalogImages('hotel', hotel.id, 1)
  const minPrice = rooms.length ? Math.min(...rooms.map((room) => room.price.amount)) : null

  return (
    <Link
      to={`${routes.admin_hotels.root}/${hotel.id}`}
      className='group flex items-center gap-3 border-b border-line p-3 transition-colors last:border-b-0 hover:bg-paper/45 sm:gap-4 sm:p-4'
    >
      <div className='relative h-16 w-20 shrink-0 overflow-hidden rounded-lg bg-paper-deep sm:h-20 sm:w-28'>
        <AdminPhoto src={images[0]} alt={hotel.details.name} className='absolute inset-0' />
      </div>

      <div className='min-w-0 flex-1'>
        <p className='flex flex-wrap items-center gap-1.5 text-[9px] font-medium uppercase tracking-[0.12em] text-muted'>
          {propertyTypeLabels[hotel.classification.propertyType] ?? hotel.classification.propertyType}
          <span className='size-1 rounded-full bg-line' />
          {hotel.address.city}
          <Stars value={hotel.classification.stars} />
        </p>
        <h2 className='mt-1 truncate text-sm font-medium tracking-[-0.03em] text-ink sm:text-base'>{hotel.details.name}</h2>
        <p className='mt-0.5 flex items-center gap-1 text-[10px] text-muted'>
          <MapPin aria-hidden='true' className='size-3 shrink-0 text-accent' />
          <span className='truncate'>{hotel.address.street}, {hotel.address.building}</span>
        </p>
        <p className='mt-1 text-[10px] text-muted sm:hidden'>{rooms.length} номеров · от {minPrice ? `${minPrice.toLocaleString('ru-RU')} ₽` : '—'}</p>
      </div>

      <div className='hidden shrink-0 items-center gap-6 sm:flex'>
        <div className='text-right'>
          <p className='text-[9px] uppercase tracking-[0.12em] text-muted'>Номеров</p>
          <p className='mt-0.5 text-sm font-semibold tabular-nums text-ink'>{rooms.length}</p>
        </div>
        <div className='text-right'>
          <p className='text-[9px] uppercase tracking-[0.12em] text-muted'>От</p>
          <p className='mt-0.5 whitespace-nowrap text-sm font-semibold tabular-nums text-ink'>{minPrice ? `${minPrice.toLocaleString('ru-RU')} ₽` : '—'}</p>
        </div>
      </div>

      <span className='flex size-8 shrink-0 items-center justify-center rounded-lg border border-line text-muted transition-colors group-hover:border-ink group-hover:bg-ink group-hover:text-white'>
        <ArrowUpRight aria-hidden='true' className='size-4' />
      </span>
    </Link>
  )
}

function Stars({ value }: { value: number }) {
  return (
    <span className='ml-1 flex items-center gap-0.5' aria-label={`${value} звёзд`}>
      {Array.from({ length: 5 }).map((_, index) => (
        <Star key={index} aria-hidden='true' className={cn('size-3', index < value ? 'fill-amber-400 text-amber-400' : 'text-line')} />
      ))}
    </span>
  )
}

function plural(value: number, one: string, few: string, many: string) {
  const mod10 = value % 10
  const mod100 = value % 100
  if (mod10 === 1 && mod100 !== 11) return one
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few
  return many
}
