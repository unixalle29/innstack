import { useEffect, useState } from 'react'
import { Loader2, MessageSquareText, Quote, Star } from 'lucide-react'

import { StatePanel } from '@/application/core/root'
import { Button } from '@/library/ui'
import { cn } from '@/library/utils'

import { loadReviews, type Review, type ReviewTargetType } from '../api'

const PAGE_SIZE = 5

export type ReviewRatingSummary = {
  average: number
  total: number
}

type ReviewsSectionProps = {
  targetType: ReviewTargetType
  targetId: string
  title: string
  subtitle: string
  onSummaryChange?: (summary: ReviewRatingSummary) => void
}

function initials(value: string) {
  return (
    value
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0]?.toUpperCase())
      .join('') || 'Г'
  )
}

function plural(count: number, one: string, few: string, many: string) {
  const lastTwo = count % 100
  const last = count % 10
  if (lastTwo >= 11 && lastTwo <= 14) return `${count} ${many}`
  if (last === 1) return `${count} ${one}`
  if (last >= 2 && last <= 4) return `${count} ${few}`
  return `${count} ${many}`
}

function ratingTone(value: number) {
  if (value >= 9) return 'text-emerald-600'
  if (value >= 8) return 'text-lime-600'
  if (value >= 7) return 'text-amber-600'
  return 'text-rose-600'
}

function formatDate(value: string) {
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return ''
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).format(date)
}

function ReviewSkeleton() {
  return (
    <div className='rounded-2xl border border-line bg-card p-5'>
      <div className='flex items-center gap-3'>
        <div className='size-10 animate-pulse rounded-full bg-paper-deep/50' />
        <div className='space-y-2'>
          <div className='h-3 w-24 animate-pulse rounded bg-paper-deep/45' />
          <div className='h-2.5 w-16 animate-pulse rounded bg-paper-deep/35' />
        </div>
      </div>
      <div className='mt-4 h-3 w-full animate-pulse rounded bg-paper-deep/35' />
      <div className='mt-2 h-3 w-4/5 animate-pulse rounded bg-paper-deep/35' />
    </div>
  )
}

function ReviewCard({ review, featured }: { review: Review; featured: boolean }) {
  const filledStars = Math.max(1, Math.round(review.rating / 2))

  return (
    <article
      className={cn(
        'relative overflow-hidden rounded-[1.35rem] border border-line bg-card p-5 shadow-[0_12px_35px_rgb(25_21_36_/_0.035)] transition-shadow duration-200 hover:shadow-[0_18px_45px_rgb(25_21_36_/_0.07)]',
        featured && 'lg:col-span-2 lg:p-6'
      )}
    >
      <span
        aria-hidden='true'
        className='pointer-events-none absolute -right-6 -top-8 size-28 rounded-full border border-accent/[0.08]'
      />
      <div className='relative flex items-start justify-between gap-4'>
        <div className='flex items-center gap-3'>
          <span className='flex size-10 items-center justify-center rounded-full border border-accent/10 bg-accent-soft text-[11px] font-semibold text-accent-deep'>
            {initials(review.author.name)}
          </span>
          <div>
            <p className='text-sm font-medium text-ink'>{review.author.name}</p>
            <p className='mt-0.5 text-[10px] text-muted'>{formatDate(review.createdAt)}</p>
          </div>
        </div>
        <span className={cn('rounded-full bg-paper px-2.5 py-1.5 text-xs font-semibold', ratingTone(review.rating))}>
          {review.rating.toFixed(1)}
        </span>
      </div>

      <div className='relative mt-4 flex items-center gap-1 text-amber-500'>
        {Array.from({ length: 5 }).map((_, index) => (
          <Star
            key={index}
            aria-hidden='true'
            className={cn('size-3.5', index < filledStars ? 'fill-current' : 'fill-transparent text-line')}
            strokeWidth={1.8}
          />
        ))}
        <span className='ml-1 text-[10px] text-muted'>Оценка проживания</span>
      </div>

      <p className={cn('relative mt-4 text-sm leading-7 text-ink', featured && 'sm:text-base sm:leading-8')}>
        «{review.text}»
      </p>

      {featured && (
        <Quote aria-hidden='true' className='absolute bottom-4 right-4 size-8 text-accent/[0.08]' strokeWidth={1.2} />
      )}
    </article>
  )
}

export function ReviewsSection({ targetType, targetId, title, subtitle, onSummaryChange }: ReviewsSectionProps) {
  const [reviews, setReviews] = useState<Review[]>([])
  const [total, setTotal] = useState(0)
  const [average, setAverage] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')
    setReviews([])
    setTotal(0)
    setAverage(0)

    void loadReviews(targetType, targetId, PAGE_SIZE, 0, controller.signal)
      .then((page) => {
        if (controller.signal.aborted) return
        setReviews(page.items)
        setTotal(page.total)
        setAverage(page.averageRating)
      })
      .catch((requestError) => {
        if (controller.signal.aborted) return
        setError(requestError instanceof Error ? requestError.message : 'Не удалось загрузить отзывы.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => {
      controller.abort()
    }
  }, [targetId, targetType])

  useEffect(() => {
    onSummaryChange?.({ average, total })
  }, [average, onSummaryChange, total])

  async function loadMore() {
    setLoadingMore(true)
    try {
      const page = await loadReviews(targetType, targetId, PAGE_SIZE, reviews.length)
      setReviews((current) => [...current, ...page.items])
      setTotal(page.total)
      setAverage(page.averageRating)
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Не удалось загрузить отзывы.')
    } finally {
      setLoadingMore(false)
    }
  }

  return (
    <section className='space-y-4'>
      <div className='flex flex-col gap-5 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between'>
        <div>
          <h2 className='text-[clamp(2rem,3.4vw,3rem)] font-medium tracking-[-0.06em] text-ink'>{title}</h2>
          <p className='mt-1.5 max-w-[34rem] text-xs leading-5 text-muted'>{subtitle}</p>
        </div>
        <div className='flex items-end gap-4 sm:shrink-0'>
          <div className='text-right text-[10px] leading-4 text-muted'>
            <p className='font-semibold uppercase tracking-[0.12em]'>Рейтинг гостей</p>
            <p className='mt-1 text-xs font-medium text-ink'>
              {loading ? 'Загружаем…' : plural(total, 'отзыв', 'отзыва', 'отзывов')}
            </p>
          </div>
          <div className='flex items-end gap-1 border-l border-line pl-4'>
            <span
              className={cn(
                'text-5xl font-semibold leading-none tracking-[-0.08em]',
                total ? ratingTone(average) : 'text-muted'
              )}
            >
              {total ? average.toFixed(1) : '—'}
            </span>
            <span className='pb-1 text-xs text-muted'>/10</span>
          </div>
        </div>
      </div>

      {error && reviews.length === 0 && !loading ? (
        <StatePanel
          variant='error'
          compact
          title='Не удалось загрузить отзывы'
          description={error}
          action={
            <Button type='button' variant='secondary' onClick={() => window.location.reload()}>
              Повторить
            </Button>
          }
        />
      ) : (
        <>
          {error && (
            <div className='rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs leading-5 text-rose-700'>
              {error}
            </div>
          )}

          {loading ? (
            <div className='grid gap-3 lg:grid-cols-2'>
              <ReviewSkeleton />
              <ReviewSkeleton />
              <ReviewSkeleton />
            </div>
          ) : reviews.length > 0 ? (
            <div className='grid gap-3 lg:grid-cols-2'>
              {reviews.map((review, index) => (
                <ReviewCard key={review.id} review={review} featured={index === 0} />
              ))}
            </div>
          ) : (
            <StatePanel
              icon={MessageSquareText}
              compact
              title='Пока нет отзывов'
              description='Отзывы появятся после завершённых поездок.'
            />
          )}
        </>
      )}

      {!loading && reviews.length < total && (
        <Button
          type='button'
          variant='primary'
          onClick={() => void loadMore()}
          disabled={loadingMore}
          className='h-12 w-full text-sm'
        >
          {loadingMore ? (
            <>
              <Loader2 aria-hidden='true' className='size-4 animate-spin' />
              Загружаем…
            </>
          ) : (
            `Показать ещё ${Math.min(PAGE_SIZE, total - reviews.length)} отзывов`
          )}
        </Button>
      )}
    </section>
  )
}
