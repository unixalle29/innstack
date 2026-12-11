import { useEffect, useState } from 'react'
import { ArrowRight, BedDouble, Heart } from 'lucide-react'
import { Link } from 'react-router-dom'

import { routes } from '@/application/core/config'
import { AppLayout, StatePanel } from '@/application/core/root'
import { getHotelById, getRoomById, type CatalogHotel, type CatalogRoom } from '@/application/modules/hotels/api'
import { CatalogCardSkeleton, RoomCard } from '@/application/modules/hotels/ui/catalog-cards'
import { Button } from '@/library/ui'

import { useFavorites } from './favorites-context'

type FavoriteRoom = {
  room: CatalogRoom
  hotel: CatalogHotel | null
}

function roomsLabel(count: number) {
  const lastTwo = count % 100
  const last = count % 10
  if (lastTwo >= 11 && lastTwo <= 14) return `${count} номеров`
  if (last === 1) return `${count} номер`
  if (last >= 2 && last <= 4) return `${count} номера`
  return `${count} номеров`
}

export function FavoritesScreen() {
  const { roomIds, toggleFavorite } = useFavorites()
  const [rooms, setRooms] = useState<FavoriteRoom[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (roomIds.length === 0) {
      setRooms([])
      setLoading(false)
      setError('')
      return
    }

    let active = true
    setLoading(true)
    setError('')

    void Promise.all(
      roomIds.map(async (roomId): Promise<FavoriteRoom | null> => {
        try {
          const room = await getRoomById(roomId)
          const hotel = await getHotelById(room.hotelId).catch(() => null)
          return { room, hotel }
        } catch {
          return null
        }
      })
    )
      .then((items) => {
        if (active) {
          setRooms(items.filter((item): item is FavoriteRoom => item !== null))
        }
      })
      .catch(() => {
        if (active) {
          setError('Не удалось загрузить избранные номера.')
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [roomIds])

  const loadedCount = rooms.length

  return (
    <AppLayout>
      <section className='relative overflow-hidden rounded-[2rem] bg-ink px-5 py-8 text-white sm:px-8 sm:py-10 lg:px-12'>
        <div
          className='pointer-events-none absolute -right-16 -top-24 size-80 rounded-full border border-white/10'
          aria-hidden='true'
        />
        <div
          className='pointer-events-none absolute -bottom-40 right-1/4 size-96 rounded-full border border-white/[0.06]'
          aria-hidden='true'
        />
        <div
          className='pointer-events-none absolute left-1/3 top-0 h-px w-56 bg-gradient-to-r from-transparent via-accent/70 to-transparent'
          aria-hidden='true'
        />

        <div className='relative z-10 grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end'>
          <div>
            <h2 className='text-[clamp(2.4rem,5vw,4.2rem)] font-medium leading-[0.92] tracking-[-0.07em]'>Избранное</h2>
            <p className='mt-4 max-w-[34rem] text-pretty text-sm leading-6 text-white/55'>
              Номера, к которым хочется вернуться. Все детали, цены и отзывы всегда под рукой.
            </p>
          </div>

          <div className='flex items-center justify-between gap-5 rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-sm sm:min-w-72 sm:p-5'>
            <div className='flex items-center gap-3'>
              <span className='flex size-11 items-center justify-center rounded-xl bg-accent text-white shadow-[0_10px_25px_rgb(91_66_189_/_0.35)]'>
                <BedDouble aria-hidden='true' className='size-5' />
              </span>
              <div>
                <p className='text-2xl font-medium leading-none tracking-[-0.05em]'>{roomIds.length}</p>
                <p className='mt-1 text-[11px] text-white/45'>{roomsLabel(roomIds.length)} сохранено</p>
              </div>
            </div>
            <Link
              to={routes.rooms.root}
              className='group flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] text-white/70 transition-colors hover:border-white/20 hover:bg-white/10 hover:text-white'
              aria-label='Перейти к номерам'
            >
              <ArrowRight aria-hidden='true' className='size-4 transition-transform group-hover:translate-x-0.5' />
            </Link>
          </div>
        </div>
      </section>

      <div className='mt-5'>
        {loading ? (
          <div className='grid gap-4'>
            {Array.from({ length: Math.min(Math.max(roomIds.length, 2), 4) }, (_, index) => (
              <CatalogCardSkeleton key={index} variant='room' />
            ))}
          </div>
        ) : error ? (
          <StatePanel
            variant='error'
            title='Не удалось загрузить избранное'
            description={error}
            action={
              <Button type='button' variant='secondary' onClick={() => window.location.reload()}>
                Повторить
              </Button>
            }
          />
        ) : roomIds.length === 0 ? (
          <StatePanel
            icon={Heart}
            title='В избранном пока пусто'
            description='Нажимайте на сердечко в каталоге — понравившиеся номера появятся здесь.'
            action={
              <Button asChild variant='secondary'>
                <Link to={routes.rooms.root}>Найти номер</Link>
              </Button>
            }
          />
        ) : loadedCount === 0 ? (
          <StatePanel
            variant='error'
            title='Не удалось показать избранное'
            description='Возможно, часть сохранённых номеров больше недоступна. Попробуйте обновить страницу.'
            action={
              <Button type='button' variant='secondary' onClick={() => window.location.reload()}>
                Обновить
              </Button>
            }
          />
        ) : (
          <>
            <div className='mb-3 flex flex-wrap items-end justify-between gap-3 px-1'>
              <div>
                <h3 className='text-xl font-medium tracking-[-0.04em] text-ink'>Сохранённые номера</h3>
              </div>
              <div className='flex items-center gap-3 text-xs text-muted'>
                <span className='rounded-full border border-line bg-card px-3 py-1.5'>{roomsLabel(loadedCount)}</span>
                <Link
                  to={routes.rooms.root}
                  className='group inline-flex items-center gap-1.5 font-medium text-accent-deep transition-colors hover:text-ink'
                >
                  Добавить ещё
                  <ArrowRight
                    aria-hidden='true'
                    className='size-3.5 transition-transform group-hover:translate-x-0.5'
                  />
                </Link>
              </div>
            </div>
            <div className='grid gap-4'>
              {rooms.map(({ room, hotel }) => (
                <RoomCard
                  key={room.id}
                  room={room}
                  hotel={hotel}
                  favorite
                  onToggleFavorite={() => toggleFavorite(room.id)}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </AppLayout>
  )
}
