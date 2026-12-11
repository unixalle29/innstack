import {
  ArrowRight,
  Building2,
  Heart,
  Loader2,
  MapPin,
  Maximize2,
  MessageSquare,
  Quote,
  Star,
  Users
} from 'lucide-react'

import { Link } from 'react-router-dom'

import { routes } from '@/application/core/config'
import { useReviewSummary } from '@/application/modules/reviews'

import { cn } from '@/library/utils'

import { AssetImage, useCatalogImages } from './catalog-images'

import type { CatalogHotel, CatalogRoom } from '../api'

const hotelCovers = [
  'linear-gradient(135deg, #201a33 0%, #5b42bd 58%, #b9a4ff 100%)',
  'linear-gradient(135deg, #1e2a35 0%, #3e6b7c 55%, #b8d9d4 100%)',
  'linear-gradient(135deg, #2c1d2a 0%, #7a4262 55%, #e7b48e 100%)',
  'linear-gradient(135deg, #202428 0%, #53625c 52%, #cbd6ae 100%)',
  'linear-gradient(135deg, #26233a 0%, #4b5e9e 54%, #a9c4f0 100%)'
]

const roomCovers = [
  'linear-gradient(135deg, #251e3a 0%, #6b4fd8 62%, #d7c9ff 100%)',
  'linear-gradient(135deg, #1d2e34 0%, #4b8781 60%, #cce3c7 100%)',
  'linear-gradient(135deg, #30242a 0%, #99566a 62%, #f0c7aa 100%)',
  'linear-gradient(135deg, #242a3a 0%, #5577a8 60%, #c9d9f2 100%)'
]

export const propertyTypeLabels: Record<string, string> = {
  hotel: 'Отель',
  apartment: 'Апартаменты',
  guest_house: 'Гостевой дом'
}

export const roomCategoryLabels: Record<string, string> = {
  standard: 'Стандарт',
  comfort: 'Комфорт',
  suite: 'Люкс',
  family: 'Семейный'
}

function paletteIndex(value: string, length: number) {
  return Array.from(value).reduce((sum, char) => sum + char.charCodeAt(0), 0) % length
}

export function initials(value: string) {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('')
}

export function priceLabel(amount: number) {
  return `${amount.toLocaleString('ru-RU')} ₽`
}

export function ratingTextTone(value: number) {
  if (value >= 9) return 'text-emerald-600'
  if (value >= 8) return 'text-lime-600'
  if (value >= 7) return 'text-amber-600'
  return 'text-rose-600'
}

export function ratingBarTone(value: number) {
  if (value >= 9) return 'bg-emerald-500'
  if (value >= 8) return 'bg-lime-500'
  if (value >= 7) return 'bg-amber-500'
  return 'bg-rose-500'
}

function AsideCta({ label, href }: { label: string; href?: string }) {
  const className =
    'group/cta col-span-2 mt-1 flex h-11 w-full items-center justify-between gap-2 rounded-xl border border-accent/15 bg-accent-soft px-3 text-xs font-semibold text-accent-deep transition-all duration-200 hover:border-accent hover:bg-accent hover:text-white sm:col-span-1 sm:mt-4'
  const content = (
    <>
      <span className='truncate'>{label}</span>
      <span className='flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-white transition-colors duration-200 group-hover/cta:bg-white group-hover/cta:text-accent-deep'>
        <ArrowRight
          aria-hidden='true'
          className='size-3.5 transition-transform duration-200 group-hover/cta:translate-x-0.5'
        />
      </span>
    </>
  )

  if (href) {
    return (
      <Link to={href} viewTransition className={className} aria-label={label}>
        {content}
      </Link>
    )
  }

  return (
    <button type='button' onClick={() => undefined} className={className} aria-label={label}>
      {content}
    </button>
  )
}

export function reviewsLabel(count: number) {
  const lastTwo = count % 100
  const last = count % 10
  if (lastTwo >= 11 && lastTwo <= 14) return `${count} отзывов`
  if (last === 1) return `${count} отзыв`
  if (last >= 2 && last <= 4) return `${count} отзыва`
  return `${count} отзывов`
}

function CoverRings() {
  return (
    <>
      <span className='pointer-events-none absolute -right-10 -top-12 size-36 rounded-full border border-white/15' />
      <span className='pointer-events-none absolute -bottom-20 right-8 size-44 rounded-full border border-white/[0.09]' />
      <span className='pointer-events-none absolute bottom-6 left-4 size-12 rounded-full border border-white/10' />
    </>
  )
}

function StarBadge({ stars }: { stars: number }) {
  return (
    <span
      className='flex items-center gap-0.5 rounded-full border border-white/20 bg-black/15 px-2 py-1.5'
      aria-label={`${stars} звезды`}
    >
      {Array.from({ length: 5 }).map((_, index) => (
        <Star
          key={index}
          aria-hidden='true'
          className={cn('size-3', index < stars ? 'fill-amber-300 text-amber-300' : 'fill-white/5 text-white/25')}
          strokeWidth={1.8}
        />
      ))}
    </span>
  )
}

function FavoriteButton({
  active,
  onToggle,
  compact = false
}: {
  active: boolean
  onToggle: () => void
  compact?: boolean
}) {
  return (
    <button
      type='button'
      onClick={onToggle}
      aria-pressed={active}
      aria-label={active ? 'Убрать из избранного' : 'Добавить в избранное'}
      title={active ? 'Убрать из избранного' : 'Добавить в избранное'}
      className={cn(
        'group/fav absolute z-20 flex items-center justify-center rounded-full border font-medium shadow-[0_8px_24px_rgb(25_21_36_/_0.18)] transition-all duration-200 active:scale-95',
        compact ? 'right-2 top-2 size-9 px-0' : 'right-3 top-3 h-10 gap-2 px-3 text-xs',
        active
          ? 'border-rose-400 bg-rose-500 text-white shadow-[0_8px_24px_rgb(244_63_94_/_0.28)] hover:bg-rose-600'
          : 'border-white/30 bg-white/95 text-ink hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600'
      )}
    >
      <Heart
        aria-hidden='true'
        className={cn(
          'size-4 shrink-0 transition-transform duration-200 group-active/fav:scale-75',
          active && 'favorite-pop fill-current',
          !active && 'text-rose-500'
        )}
      />
      {!compact && (
        <span className='hidden whitespace-nowrap transition-all duration-200 sm:block'>
          {active ? 'В избранном' : 'В избранное'}
        </span>
      )}
    </button>
  )
}

export function HotelCard({ hotel, priceFrom }: { hotel: CatalogHotel; priceFrom?: number | null }) {
  const cover = hotelCovers[paletteIndex(hotel.id, hotelCovers.length)]
  const { images: hotelImages } = useCatalogImages('hotel', hotel.id, 1)
  const propertyType = propertyTypeLabels[hotel.classification.propertyType] ?? hotel.classification.propertyType
  const { summary } = useReviewSummary('hotel', hotel.id)
  const rating = summary?.average ?? 0
  const reviews = summary?.total ?? 0
  const latestText = summary?.latestText ?? ''

  return (
    <article className='isolate overflow-hidden rounded-[1.35rem] border border-line bg-card shadow-[0_12px_35px_rgb(25_21_36_/_0.045)]'>
      <div className='flex flex-col sm:flex-row'>
        <div
          className='relative h-40 w-full shrink-0 overflow-hidden bg-cover bg-center p-4 text-white sm:h-auto sm:w-56 sm:p-4 lg:w-72'
          style={{ backgroundImage: cover }}
        >
          <AssetImage src={hotelImages[0]} alt={hotel.details.name} className='absolute inset-0 h-full w-full' />
          <span className='pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/20 to-ink/30' />
          {!hotelImages[0] && <CoverRings />}
          <div className='relative z-10 flex h-full min-h-32 flex-col justify-between sm:min-h-[14rem]'>
            <span className='w-fit rounded-full border border-white/20 bg-white/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-white/80'>
              {propertyType}
            </span>
            <div className='flex items-end justify-between gap-2'>
              <div>
                <p className='text-[9px] font-semibold uppercase leading-4 tracking-[0.16em] text-white/60'>
                  {hotel.address.city}
                </p>
                <p className='mt-1 text-2xl font-medium leading-none tracking-[-0.07em] sm:text-3xl'>
                  {initials(hotel.details.name)}
                </p>
              </div>
              <StarBadge stars={hotel.classification.stars} />
            </div>
          </div>
        </div>

        <div className='flex min-w-0 flex-1 flex-col sm:flex-row'>
          <div className='flex min-w-0 flex-1 flex-col p-4 sm:p-6'>
            <h3 className='text-lg font-medium leading-6 tracking-[-0.035em] text-ink sm:text-xl'>
              {hotel.details.name}
            </h3>
            <p className='mt-2 line-clamp-2 max-w-[62ch] text-sm leading-6 text-muted'>{hotel.details.description}</p>
            {latestText && (
              <div className='mt-3 flex items-start gap-2 rounded-lg bg-paper/50 px-3 py-2 text-xs leading-5 text-muted'>
                <Quote aria-hidden='true' className='mt-0.5 size-3.5 shrink-0 text-accent' />
                <span className='line-clamp-2'>«{latestText}»</span>
              </div>
            )}
            <div className='mt-auto border-t border-line pt-4'>
              <p className='flex items-start gap-2 text-xs leading-5 text-muted sm:text-sm'>
                <MapPin aria-hidden='true' className='mt-0.5 size-4 shrink-0 text-accent' />
                <span>
                  {hotel.address.city}, {hotel.address.street}, {hotel.address.building}
                </span>
              </p>
            </div>
          </div>

          <aside className='grid shrink-0 grid-cols-2 gap-3 border-t border-line p-4 sm:flex sm:w-48 sm:flex-col sm:items-stretch sm:border-l sm:border-t-0 sm:p-5'>
            <div>
              <p className='text-[10px] font-semibold uppercase tracking-[0.14em] text-muted'>Цена за ночь</p>
              {priceFrom === undefined ? (
                <span className='mt-1 flex items-center gap-1.5 text-xs font-medium text-muted'>
                  <Loader2 aria-hidden='true' className='size-3.5 animate-spin text-accent' />
                  Считаем…
                </span>
              ) : priceFrom === null ? (
                <p className='mt-1 text-sm font-medium text-muted'>По запросу</p>
              ) : (
                <p className='mt-1 text-xl font-medium tracking-[-0.045em] text-ink'>от {priceLabel(priceFrom)}</p>
              )}
            </div>
            <div className='border-l border-line pl-3 text-right sm:border-l-0 sm:border-t sm:pl-0 sm:pt-4 sm:text-left'>
              <p className='text-[10px] font-semibold uppercase tracking-[0.14em] text-muted'>Рейтинг</p>
              <div className='mt-1 flex items-end justify-end gap-1.5 sm:justify-start'>
                <span
                  className={cn(
                    'text-3xl font-semibold leading-none tracking-[-0.06em]',
                    reviews ? ratingTextTone(rating) : 'text-muted'
                  )}
                >
                  {reviews ? rating.toFixed(1) : '—'}
                </span>
                <span className='pb-1 text-[10px] font-medium text-muted'>/ 10</span>
              </div>
              <div className='mt-2 ml-auto h-1.5 w-14 overflow-hidden rounded-full bg-line sm:ml-0'>
                <span
                  className={cn('block h-full rounded-full', reviews ? ratingBarTone(rating) : 'bg-muted/30')}
                  style={{ width: `${reviews ? rating * 10 : 0}%` }}
                />
              </div>
            </div>
            <div className='col-span-2 flex items-center gap-2 border-t border-line pt-3 sm:mt-1 sm:col-span-1'>
              <MessageSquare aria-hidden='true' className='size-4 text-accent' />
              <div>
                <p className='text-[9px] font-semibold uppercase tracking-[0.14em] text-muted'>Отзывы</p>
                <p className='mt-0.5 text-sm font-medium text-ink'>{reviewsLabel(reviews)}</p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </article>
  )
}

export function RoomCard({
  room,
  hotel,
  favorite,
  onToggleFavorite,
  compact = false
}: {
  room: CatalogRoom
  hotel: CatalogHotel | null
  favorite: boolean
  onToggleFavorite: (itemId: string) => void
  compact?: boolean
}) {
  const cover = roomCovers[paletteIndex(room.id, roomCovers.length)]
  const { images: roomImages } = useCatalogImages('room', room.id, 1)
  const category = roomCategoryLabels[room.specification.category] ?? room.specification.category
  const { summary } = useReviewSummary('room', room.id)
  const rating = summary?.average ?? 0
  const reviews = summary?.total ?? 0
  const latestText = summary?.latestText ?? ''

  return (
    <article className='group isolate overflow-hidden rounded-[1.35rem] border border-line bg-card shadow-[0_12px_35px_rgb(25_21_36_/_0.045)] transition-transform duration-300 hover:-translate-y-0.5'>
      <div className='flex flex-col sm:flex-row'>
        <div
          className={cn(
            'relative h-36 w-full shrink-0 overflow-hidden bg-cover bg-center p-4 text-white sm:h-auto sm:w-48 sm:p-4',
            compact ? 'lg:w-[180px]' : 'lg:w-64'
          )}
          style={{ backgroundImage: cover }}
        >
          <AssetImage
            src={roomImages[0]}
            alt={room.details.name}
            className='absolute inset-0 h-full w-full'
            imageClassName='transition-transform duration-700 ease-out group-hover:scale-[1.035]'
          />
          <span className='pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/15 to-ink/25' />
          {!roomImages[0] && <CoverRings />}
          <FavoriteButton active={favorite} onToggle={() => onToggleFavorite(room.id)} compact={compact} />
          <div className='relative z-10 flex h-full min-h-28 flex-col justify-between pr-14 sm:min-h-[14rem]'>
            {!compact && (
              <span className='w-fit rounded-full border border-white/20 bg-white/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-white/80'>
                {hotel ? hotel.address.city : 'Номер'}
              </span>
            )}
            <div>
              {!compact && <p className='text-sm font-medium leading-5 text-white/90'>{category}</p>}
              <p className='mt-1 text-[10px] leading-4 text-white/60'>
                {room.specification.capacity} гостя · {room.specification.area} м²
              </p>
            </div>
          </div>
        </div>

        <div className='flex min-w-0 flex-1 flex-col sm:flex-row'>
          <div className={cn('flex min-w-0 flex-1 flex-col p-4', compact ? 'sm:p-4' : 'sm:p-6')}>
            {hotel ? (
              <div className='flex min-w-0 items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-accent-deep'>
                <Building2 aria-hidden='true' className='size-3.5 shrink-0' />
                <span className='shrink-0 text-muted/70 normal-case tracking-normal'>Отель</span>
                <Link
                  to={`${routes.hotel.root}/${hotel.id}`}
                  className='truncate underline decoration-accent/25 decoration-1 underline-offset-4 transition-colors hover:text-ink hover:decoration-accent'
                  title='Открыть страницу отеля'
                >
                  {hotel.details.name}
                </Link>
                <span className='shrink-0 text-muted/55 normal-case tracking-normal'>· {hotel.address.city}</span>
              </div>
            ) : (
              <p className='text-[10px] font-semibold uppercase tracking-[0.16em] text-accent-deep'>Отель</p>
            )}
            <h3 className='mt-1.5 text-lg font-medium leading-6 tracking-[-0.035em] text-ink sm:text-xl'>
              {room.details.name}
            </h3>
            <p className='mt-2 line-clamp-2 max-w-[62ch] text-sm leading-6 text-muted'>{room.details.description}</p>
            {latestText && !compact && (
              <div className='mt-3 flex items-start gap-2 rounded-lg bg-paper/50 px-3 py-2 text-xs leading-5 text-muted'>
                <Quote aria-hidden='true' className='mt-0.5 size-3.5 shrink-0 text-accent' />
                <span className='line-clamp-2'>«{latestText}»</span>
              </div>
            )}

            <div className='mt-auto border-t border-line pt-4'>
              {hotel && (
                <p className='mb-3 flex items-start gap-2 text-xs leading-5 text-muted'>
                  <MapPin aria-hidden='true' className='mt-0.5 size-4 shrink-0 text-accent' />
                  <span>
                    {hotel.address.city}, {hotel.address.street}, {hotel.address.building}
                  </span>
                </p>
              )}
              <div className='flex flex-wrap gap-2'>
                <span className='inline-flex items-center gap-1.5 rounded-lg bg-paper/70 px-2.5 py-1.5 text-[11px] font-medium text-muted'>
                  <Users aria-hidden='true' className='size-3.5 text-accent' />
                  {room.specification.capacity} гостя
                </span>
                <span className='inline-flex items-center gap-1.5 rounded-lg bg-paper/70 px-2.5 py-1.5 text-[11px] font-medium text-muted'>
                  <Maximize2 aria-hidden='true' className='size-3.5 text-accent' />
                  {room.specification.area} м²
                </span>
              </div>
            </div>
          </div>

          <aside
            className={cn(
              'grid shrink-0 grid-cols-2 gap-3 border-t border-line p-4 sm:flex sm:flex-col sm:items-stretch sm:border-l sm:border-t-0',
              compact ? 'sm:w-[150px] sm:p-4' : 'sm:w-44 sm:p-5'
            )}
          >
            <div>
              <p className='text-[10px] font-semibold uppercase tracking-[0.14em] text-muted'>Цена за ночь</p>
              <p className='mt-1 text-xl font-medium tracking-[-0.045em] text-ink'>{priceLabel(room.price.amount)}</p>
            </div>
            <div className='border-l border-line pl-3 text-right sm:border-l-0 sm:border-t sm:pl-0 sm:pt-4 sm:text-left'>
              <p className='text-[10px] font-semibold uppercase tracking-[0.14em] text-muted'>Рейтинг</p>
              <div className='mt-1 flex items-end justify-end gap-1.5 sm:justify-start'>
                <span
                  className={cn(
                    'text-3xl font-semibold leading-none tracking-[-0.06em]',
                    reviews ? ratingTextTone(rating) : 'text-muted'
                  )}
                >
                  {reviews ? rating.toFixed(1) : '—'}
                </span>
                <span className='pb-1 text-[10px] font-medium text-muted'>/ 10</span>
              </div>
              <div className='mt-2 ml-auto h-1.5 w-14 overflow-hidden rounded-full bg-line sm:ml-0'>
                <span
                  className={cn('block h-full rounded-full', reviews ? ratingBarTone(rating) : 'bg-muted/30')}
                  style={{ width: `${reviews ? rating * 10 : 0}%` }}
                />
              </div>
            </div>
            <div className='col-span-2 flex items-center gap-2 border-t border-line pt-3 sm:mt-1 sm:col-span-1'>
              <MessageSquare aria-hidden='true' className='size-4 text-accent' />
              <div>
                <p className='text-[9px] font-semibold uppercase tracking-[0.14em] text-muted'>Отзывы</p>
                <p className='mt-0.5 text-sm font-medium text-ink'>{reviewsLabel(reviews)}</p>
              </div>
            </div>
            <AsideCta label='К номеру' href={`${routes.room.root}/${room.id}`} />
          </aside>
        </div>
      </div>
    </article>
  )
}

export function CatalogCardSkeleton({ variant }: { variant: 'hotel' | 'room' }) {
  return (
    <div className='flex overflow-hidden rounded-[1.35rem] border border-line bg-card'>
      <div
        className={cn(
          'shrink-0 animate-pulse bg-paper-deep/50',
          variant === 'hotel' ? 'w-32 sm:w-56 lg:w-72' : 'w-28 sm:w-48 lg:w-64'
        )}
      />
      <div className='flex-1 space-y-3 p-4 sm:p-5'>
        <div className='h-5 w-2/3 animate-pulse rounded-md bg-paper-deep/55' />
        <div className='h-3 w-1/2 animate-pulse rounded-md bg-paper-deep/40' />
        <div className='h-3 w-full animate-pulse rounded-md bg-paper-deep/40' />
        <div className='h-3 w-5/6 animate-pulse rounded-md bg-paper-deep/40' />
        <div className='flex gap-2 pt-2'>
          <div className='h-7 w-24 animate-pulse rounded-lg bg-paper-deep/40' />
          <div className='h-7 w-20 animate-pulse rounded-lg bg-paper-deep/40' />
        </div>
      </div>
    </div>
  )
}
