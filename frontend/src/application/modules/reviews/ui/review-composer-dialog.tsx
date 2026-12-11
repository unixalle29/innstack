import { useEffect, useState } from 'react'
import { ArrowRight, BedDouble, Building2, Check, Loader2, X } from 'lucide-react'

import { Button } from '@/library/ui'
import { cn } from '@/library/utils'

import { createReview, type ReviewTargetType } from '../api'
import { invalidateReviewSummary } from '../model/review-summary-cache'

type ReviewComposerDialogProps = {
  hotelId: string
  hotelName: string
  roomId: string
  roomName: string
  dateRange: string
  onClose: () => void
}

const suggestionChips = ['Чисто и уютно', 'Отзывчивый персонал', 'Удобное расположение', 'Хороший завтрак']

function ratingLabel(value: number) {
  if (!value) return 'Поставьте оценку'
  if (value >= 9) return 'Великолепно'
  if (value >= 7) return 'Хорошо'
  if (value >= 5) return 'Нормально'
  return 'Плохо'
}

function ratingTone(value: number) {
  if (value >= 9) return 'text-emerald-600'
  if (value >= 7) return 'text-lime-600'
  if (value >= 5) return 'text-amber-600'
  return 'text-rose-600'
}

export function ReviewComposerDialog({
  hotelId,
  hotelName,
  roomId,
  roomName,
  dateRange,
  onClose
}: ReviewComposerDialogProps) {
  const [targetType, setTargetType] = useState<ReviewTargetType>('hotel')
  const [rating, setRating] = useState(0)
  const [text, setText] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [created, setCreated] = useState(false)

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [onClose])

  async function handleSubmit() {
    if (!rating) {
      setError('Поставьте оценку проживания.')
      return
    }
    if (!text.trim()) {
      setError('Напишите несколько слов о проживании.')
      return
    }

    setSubmitting(true)
    setError('')
    try {
      const targetId = targetType === 'hotel' ? hotelId : roomId
      await createReview({ targetType, targetId, rating, text: text.trim() })
      invalidateReviewSummary(targetType, targetId)
      setCreated(true)
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Не удалось отправить отзыв.')
    } finally {
      setSubmitting(false)
    }
  }

  function addSuggestion(suggestion: string) {
    setText((current) => (current.trim() ? `${current.trim()} ${suggestion}.` : `${suggestion}.`))
    setError('')
  }

  const targetName = targetType === 'hotel' ? hotelName : roomName
  const TargetIcon = targetType === 'hotel' ? Building2 : BedDouble

  return (
    <div
      className='fixed inset-0 z-[60] flex items-end justify-center bg-ink/60 p-0 backdrop-blur-[3px] sm:items-center sm:p-6'
      role='dialog'
      aria-modal='true'
      aria-label='Оставить отзыв'
      onClick={onClose}
    >
      <div
        className='relative grid h-[min(94svh,52rem)] w-full max-w-4xl grid-rows-[minmax(0,1fr)] overflow-hidden rounded-t-[2rem] border border-line bg-card shadow-[0_35px_120px_rgb(0_0_0_/_0.3)] sm:h-[min(88svh,52rem)] sm:grid-cols-[0.78fr_1.22fr] sm:rounded-[2rem]'
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type='button'
          onClick={onClose}
          aria-label='Закрыть отзыв'
          className='group absolute right-4 top-4 z-30 flex size-10 items-center justify-center rounded-full bg-ink text-white shadow-[0_10px_28px_rgb(25_21_36_/_0.24)] transition-all duration-200 hover:bg-accent-deep hover:shadow-[0_12px_32px_rgb(91_66_189_/_0.3)] active:scale-95'
        >
          <X aria-hidden='true' className='size-4 transition-transform duration-200 group-hover:rotate-90' />
        </button>

        <aside className='relative hidden overflow-hidden bg-ink p-8 text-white sm:flex sm:flex-col sm:justify-between'>
          <div className='pointer-events-none absolute -right-24 -top-24 size-72 rounded-full border border-white/10' />
          <div className='pointer-events-none absolute -bottom-32 -left-20 size-80 rounded-full border border-white/[0.06]' />
          <div className='relative'>
            <h2 className='max-w-[9ch] text-[clamp(2.4rem,4vw,3.75rem)] font-medium leading-[0.92] tracking-[-0.07em]'>
              Как прошла поездка?
            </h2>
            <p className='mt-5 max-w-[20rem] text-sm leading-6 text-white/55'>
              Пара честных слов помогает другим гостям выбрать своё место.
            </p>
          </div>

          <div className='relative'>
            <div className='flex size-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.06]'>
              <TargetIcon aria-hidden='true' className='size-6 text-white/80' />
            </div>
            <p className='mt-5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/35'>Поездка</p>
            <p className='mt-2 text-xl font-medium leading-tight tracking-[-0.04em]'>{hotelName}</p>
            <p className='mt-1.5 text-xs leading-5 text-white/45'>
              {roomName} · {dateRange}
            </p>
            <div className='mt-6 flex items-center gap-2 border-t border-white/10 pt-4 text-[10px] text-white/35'>
              <Check aria-hidden='true' className='size-3.5' strokeWidth={2.4} />
              Отзыв можно оставить после завершённой поездки
            </div>
          </div>
        </aside>

        <section className='flex min-h-0 flex-col overflow-hidden'>
          <div className='border-b border-line px-5 py-4 pr-16 sm:hidden'>
            <p className='text-[10px] font-semibold uppercase tracking-[0.14em] text-muted'>Поездка</p>
            <p className='mt-1 truncate text-sm font-medium text-ink'>{hotelName}</p>
            <p className='mt-0.5 truncate text-[11px] text-muted'>
              {roomName} · {dateRange}
            </p>
          </div>

          {created ? (
            <div className='flex flex-1 flex-col items-center justify-center p-8 text-center sm:p-12'>
              <span className='flex size-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600'>
                <Check aria-hidden='true' className='size-8' strokeWidth={2.4} />
              </span>
              <h3 className='mt-6 text-2xl font-medium tracking-[-0.05em] text-ink'>Отзыв опубликован</h3>
              <p className='mt-2 max-w-sm text-sm leading-6 text-muted'>
                {targetType === 'hotel' ? 'Спасибо за отзыв об отеле' : 'Спасибо за отзыв о номере'} «{targetName}».
              </p>
              <Button type='button' onClick={onClose} className='mt-7 h-11 w-full max-w-xs text-xs'>
                Готово
              </Button>
            </div>
          ) : (
            <>
              <div className='min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain p-5 sm:p-7'>
                <div>
                  <p className='text-[10px] font-semibold uppercase tracking-[0.14em] text-muted'>Что оцениваете</p>
                  <div
                    className='mt-2 grid grid-cols-2 gap-1 rounded-2xl border border-line bg-paper/60 p-1'
                    role='tablist'
                    aria-label='Что оцениваете'
                  >
                    {(
                      [
                        ['hotel', 'Отель', Building2],
                        ['room', 'Номер', BedDouble]
                      ] as const
                    ).map(([target, label, Icon]) => (
                      <button
                        key={target}
                        type='button'
                        role='tab'
                        aria-selected={targetType === target}
                        onClick={() => {
                          setTargetType(target)
                          setError('')
                        }}
                        className={cn(
                          'flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-medium transition-all duration-200',
                          targetType === target
                            ? 'bg-accent text-white shadow-[0_6px_18px_rgb(91_66_189_/_0.24)]'
                            : 'text-muted hover:bg-card/70 hover:text-ink'
                        )}
                      >
                        <Icon
                          aria-hidden='true'
                          className={cn('size-4', targetType === target ? 'text-white' : 'text-muted/70')}
                        />
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className='flex items-end justify-between gap-4'>
                    <div>
                      <p className='text-[10px] font-semibold uppercase tracking-[0.14em] text-muted'>Оценка</p>
                      <div className='mt-1 flex items-end gap-1.5'>
                        <span
                          className={cn(
                            'text-5xl font-semibold leading-none tracking-[-0.08em]',
                            rating ? ratingTone(rating) : 'text-muted/25'
                          )}
                        >
                          {rating || '—'}
                        </span>
                        <span className='pb-1 text-xs font-medium text-muted'>/10</span>
                      </div>
                    </div>
                    <span className='pb-1 text-xs font-medium text-muted'>{ratingLabel(rating)}</span>
                  </div>
                  <div className='mt-4 grid grid-cols-5 gap-1.5 sm:grid-cols-10'>
                    {Array.from({ length: 10 }, (_, index) => index + 1).map((value) => (
                      <button
                        key={value}
                        type='button'
                        onClick={() => {
                          setRating(value)
                          setError('')
                        }}
                        aria-label={`Оценка ${value} из 10`}
                        aria-pressed={rating === value}
                        className={cn(
                          'flex h-10 items-center justify-center rounded-lg border text-xs font-semibold transition-all duration-150',
                          rating === value
                            ? 'border-accent bg-accent text-white'
                            : 'border-line bg-card text-muted hover:-translate-y-0.5 hover:border-accent/30 hover:text-accent-deep'
                        )}
                      >
                        {value}
                      </button>
                    ))}
                  </div>
                </div>

                <label className='block'>
                  <span className='field-label'>Текст отзыва</span>
                  <textarea
                    value={text}
                    onChange={(event) => {
                      setText(event.target.value)
                      setError('')
                    }}
                    rows={5}
                    maxLength={2000}
                    placeholder='Что понравилось, что запомнилось, что стоит знать другим гостям'
                    className='field min-h-36 resize-y rounded-2xl leading-6'
                  />
                  <span className='mt-1 block text-right text-[10px] text-muted'>{text.length}/2000</span>
                </label>

                <div>
                  <p className='text-[10px] font-semibold uppercase tracking-[0.14em] text-muted'>Быстрые фразы</p>
                  <div className='mt-2 flex flex-wrap gap-1.5'>
                    {suggestionChips.map((suggestion) => (
                      <button
                        key={suggestion}
                        type='button'
                        onClick={() => addSuggestion(suggestion)}
                        className='rounded-full border border-line bg-paper/50 px-3 py-1.5 text-[11px] text-muted transition-colors hover:border-accent/30 hover:bg-accent-soft hover:text-accent-deep'
                      >
                        + {suggestion}
                      </button>
                    ))}
                  </div>
                </div>

                {error && (
                  <p className='rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs leading-5 text-rose-700'>
                    {error}
                  </p>
                )}
              </div>

              <div className='border-t border-line bg-card p-4 sm:px-7 sm:py-5'>
                <Button
                  type='button'
                  onClick={() => void handleSubmit()}
                  disabled={submitting}
                  className='h-12 w-full text-sm'
                >
                  {submitting ? (
                    <>
                      <Loader2 aria-hidden='true' className='size-4 animate-spin' />
                      Публикуем…
                    </>
                  ) : (
                    <>
                      Опубликовать отзыв
                      <ArrowRight aria-hidden='true' className='size-4' />
                    </>
                  )}
                </Button>
                <p className='mt-2 text-center text-[10px] text-muted'>Отзыв увидят другие гости после публикации.</p>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  )
}
