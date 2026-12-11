import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Building2,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Loader2,
  MapPin,
  Search,
  Star,
  Users,
  X
} from 'lucide-react'

import { loadOccupiedRoomIds } from '@/application/modules/bookings/api'

import { formatCityRegionLabel, loadCitySuggestions, type CatalogSearchRequest, type CitySuggestion } from '../api'

import { Button } from '@/library/ui'
import { cn } from '@/library/utils'

const guests = ['1 гость', '2 гостя', '3 гостя', '4 гостя', '5 гостей']
const propertyTypes = ['Любой тип', 'Отель', 'Апартаменты', 'Гостевой дом']
const starRatings = ['Любая звездность', '5 звёзд', '4 звезды', '3 звезды', '2 звезды', '1 звезда']
const propertyTypeValues: Record<string, string> = {
  Отель: 'hotel',
  Апартаменты: 'apartment',
  'Гостевой дом': 'guest_house'
}

export function toDateParam(date: Date | null) {
  if (!date) return undefined
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

const months = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь'
]

const monthsShort = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']
const weekdays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

function sameDay(first: Date | null, second: Date | null) {
  return Boolean(first && second && first.getTime() === second.getTime())
}

function formatDate(date: Date) {
  return `${date.getDate()} ${monthsShort[date.getMonth()]}`
}

function useOutsideClose(ref: React.RefObject<HTMLDivElement | null>, onClose: () => void) {
  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        onClose()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [onClose, ref])
}

function CityPicker({
  value,
  onChange,
  error
}: {
  value: CitySuggestion | null
  onChange: (value: CitySuggestion | null) => void
  error?: string
}) {
  const [query, setQuery] = useState(() => value?.details.city ?? '')
  const [open, setOpen] = useState(false)
  const [suggestions, setSuggestions] = useState<CitySuggestion[]>([])
  const [loading, setLoading] = useState(false)
  const [lookupError, setLookupError] = useState('')
  const [activeIndex, setActiveIndex] = useState(-1)
  const ref = useRef<HTMLDivElement>(null)

  useOutsideClose(ref, () => setOpen(false))

  useEffect(() => {
    if (value) {
      setQuery(value.details.city)
    }
  }, [value])

  useEffect(() => {
    if (value) {
      setSuggestions([])
      setLoading(false)
      setLookupError('')
      return
    }

    const trimmed = query.trim()
    if (trimmed.length < 3) {
      setSuggestions([])
      setLoading(false)
      setLookupError('')
      setActiveIndex(-1)
      return
    }

    setLoading(true)
    setLookupError('')
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      loadCitySuggestions(trimmed, 8, controller.signal)
        .then((items) => {
          if (!controller.signal.aborted) {
            setSuggestions(items)
            setActiveIndex(-1)
          }
        })
        .catch((requestError) => {
          if (!controller.signal.aborted) {
            setSuggestions([])
            setLookupError(requestError instanceof Error ? requestError.message : 'Не удалось загрузить города.')
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setLoading(false)
          }
        })
    }, 250)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [query, value])

  function choose(suggestion: CitySuggestion) {
    setQuery(suggestion.details.city)
    onChange(suggestion)
    setOpen(false)
    setActiveIndex(-1)
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setOpen(true)
      setActiveIndex((current) => Math.min(current + 1, suggestions.length - 1))
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((current) => Math.max(current - 1, 0))
    }

    if (event.key === 'Enter' && activeIndex >= 0) {
      event.preventDefault()
      const suggestion = suggestions[activeIndex]
      if (suggestion) {
        choose(suggestion)
      }
    }

    if (event.key === 'Escape') {
      setOpen(false)
      setActiveIndex(-1)
    }
  }

  const isExpanded = open && !value
  const hasQuery = query.trim().length >= 3

  return (
    <div ref={ref} className='relative min-w-0'>
      <span className='field-label'>Город</span>
      <div
        className={cn(
          'field flex h-12 items-center gap-2.5 px-3 py-0',
          error && 'border-red-400 ring-2 ring-red-100',
          !error && isExpanded && 'border-accent ring-2 ring-accent/10'
        )}
      >
        <MapPin aria-hidden='true' className='size-4 shrink-0 text-muted/70' strokeWidth={1.8} />
        <input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            onChange(null)
            setOpen(true)
          }}
          onFocus={() => {
            if (!value) {
              setOpen(true)
            }
          }}
          onKeyDown={handleKeyDown}
          placeholder='Начните вводить город'
          autoComplete='off'
          role='combobox'
          aria-expanded={isExpanded}
          aria-controls='city-options'
          aria-autocomplete='list'
          aria-invalid={Boolean(error)}
          className='h-full min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted/60'
        />
        {loading ? (
          <Loader2 aria-hidden='true' className='size-4 shrink-0 animate-spin text-accent' />
        ) : query ? (
          <button
            type='button'
            onClick={() => {
              setQuery('')
              onChange(null)
              setSuggestions([])
              setLookupError('')
              setOpen(true)
            }}
            className='flex size-6 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-paper hover:text-ink'
            aria-label='Очистить город'
          >
            <X aria-hidden='true' className='size-3.5' />
          </button>
        ) : null}
        <ChevronDown
          aria-hidden='true'
          className={cn('size-4 shrink-0 text-muted transition-transform', isExpanded && 'rotate-180')}
        />
      </div>

      {error && <p className='mt-1.5 text-xs font-medium text-red-600'>{error}</p>}

      <div
        aria-hidden={!isExpanded}
        className={cn(
          'absolute left-0 right-0 top-full z-30 mt-2 origin-top overflow-hidden rounded-2xl border border-line bg-card p-1 shadow-[0_18px_50px_rgb(25_21_36_/_0.14)] transition-all duration-200 ease-out',
          isExpanded
            ? 'pointer-events-auto translate-y-0 scale-100 opacity-100'
            : 'pointer-events-none -translate-y-1 scale-[0.99] opacity-0'
        )}
      >
        {loading ? (
          <div className='flex items-center gap-2 px-3 py-3 text-sm text-muted'>
            <Loader2 aria-hidden='true' className='size-4 animate-spin text-accent' />
            Ищем города…
          </div>
        ) : lookupError ? (
          <p className='px-3 py-3 text-sm text-red-600'>{lookupError}</p>
        ) : !hasQuery ? (
          <div className='flex items-center gap-2 px-3 py-3 text-sm text-muted'>
            <Search aria-hidden='true' className='size-4' />
            Введите минимум 3 буквы
          </div>
        ) : suggestions.length ? (
          <div id='city-options' role='listbox' className='max-h-72 overflow-y-auto overscroll-contain'>
            {suggestions.map((suggestion, index) => (
              <button
                key={`${suggestion.details.city}-${suggestion.details.region}`}
                type='button'
                role='option'
                aria-selected={index === activeIndex}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => choose(suggestion)}
                className={cn(
                  'group flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors',
                  index === activeIndex ? 'bg-paper' : 'hover:bg-paper'
                )}
              >
                <span className='flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-deep transition-colors group-hover:bg-accent group-hover:text-white'>
                  <MapPin aria-hidden='true' className='size-4' />
                </span>
                <span className='min-w-0 flex-1'>
                  {formatCityRegionLabel(suggestion) && (
                    <span className='block break-words text-[11px] leading-4 text-muted'>
                      {formatCityRegionLabel(suggestion)}
                    </span>
                  )}
                  <span className='block break-words text-sm font-medium leading-5 text-ink'>
                    {suggestion.details.city}
                  </span>
                </span>
                {index === activeIndex && <Check aria-hidden='true' className='size-4 shrink-0 text-accent' />}
              </button>
            ))}
          </div>
        ) : (
          <p className='px-3 py-3 text-sm text-muted'>Ничего не нашли. Попробуйте иначе.</p>
        )}
      </div>
    </div>
  )
}

export function DropdownPicker({
  label,
  icon: Icon,
  options,
  initialValue,
  onChange
}: {
  label: string
  icon: typeof Users
  options: string[]
  initialValue: string
  onChange?: (value: string) => void
}) {
  const [value, setValue] = useState(initialValue)
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useOutsideClose(ref, () => setOpen(false))

  return (
    <div ref={ref} className='relative min-w-0'>
      <span className='field-label'>{label}</span>
      <button
        type='button'
        onClick={() => setOpen((current) => !current)}
        className={cn(
          'field flex h-12 w-full items-center gap-2.5 px-3 py-0 text-left',
          open && 'border-accent ring-2 ring-accent/10'
        )}
        aria-expanded={open}
        aria-haspopup='listbox'
      >
        <Icon aria-hidden='true' className='size-4 shrink-0 text-muted/70' strokeWidth={1.8} />
        <span className='min-w-0 flex-1 truncate text-sm text-ink'>{value}</span>
        <ChevronDown
          aria-hidden='true'
          className={cn('size-4 shrink-0 text-muted transition-transform', open && 'rotate-180')}
        />
      </button>

      {open && (
        <div
          role='listbox'
          className='absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-xl border border-line bg-card p-1 shadow-[0_18px_50px_rgb(25_21_36_/_0.14)]'
        >
          {options.map((item) => (
            <button
              key={item}
              type='button'
              role='option'
              aria-selected={value === item}
              className={cn(
                'flex w-full items-center rounded-lg px-3 py-2.5 text-left text-sm transition-colors hover:bg-paper',
                value === item ? 'font-medium text-accent-deep' : 'text-ink'
              )}
              onClick={() => {
                setValue(item)
                setOpen(false)
                onChange?.(item)
              }}
            >
              {item}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function PriceRange({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const min = 3000
  const max = 300000
  const progress = ((value - min) / (max - min)) * 100

  return (
    <div className='min-w-0'>
      <span className='field-label'>Цена за ночь</span>
      <div className='field flex h-12 items-center gap-3 px-3 py-0'>
        <input
          type='range'
          min={min}
          max={max}
          step={3000}
          value={value}
          onChange={(event) => onChange(Number(event.target.value))}
          aria-label='Цена за ночь'
          className='price-range min-w-0 flex-1'
          style={{ '--price-progress': `${progress}%` } as React.CSSProperties}
        />
        <span className='shrink-0 text-xs font-medium text-ink'>до {value.toLocaleString('ru-RU')} ₽</span>
      </div>
    </div>
  )
}

export function DateRangePicker({ onChange }: { onChange?: (checkIn: Date | null, checkOut: Date | null) => void }) {
  const [checkIn, setCheckIn] = useState<Date | null>(null)
  const [checkOut, setCheckOut] = useState<Date | null>(null)
  const [open, setOpen] = useState(false)
  const [dropUp, setDropUp] = useState(false)
  const [viewDate, setViewDate] = useState(() => startOfMonth(new Date()))
  const ref = useRef<HTMLDivElement>(null)
  const today = startOfDay(new Date())

  useOutsideClose(ref, () => setOpen(false))

  const days = useMemo(() => {
    const year = viewDate.getFullYear()
    const month = viewDate.getMonth()
    const firstDay = new Date(year, month, 1)
    const offset = (firstDay.getDay() + 6) % 7
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const cells: Array<Date | null> = Array.from({ length: offset }, () => null)

    for (let day = 1; day <= daysInMonth; day += 1) {
      cells.push(new Date(year, month, day))
    }

    return cells
  }, [viewDate])

  function selectDay(day: Date) {
    if (!checkIn || checkOut) {
      setCheckIn(day)
      setCheckOut(null)
      onChange?.(day, null)
      return
    }

    if (day <= checkIn) {
      setCheckIn(day)
      onChange?.(day, null)
      return
    }

    setCheckOut(day)
    onChange?.(checkIn, day)
  }

  function dayClass(day: Date) {
    if (sameDay(day, checkIn) || sameDay(day, checkOut)) {
      return 'bg-accent text-white'
    }

    if (checkIn && checkOut && day > checkIn && day < checkOut) {
      return 'bg-accent-soft text-accent-deep'
    }

    if (day < today) {
      return 'text-muted/35'
    }

    return 'text-ink hover:bg-paper'
  }

  return (
    <div ref={ref} className='relative min-w-0'>
      <span className='field-label'>Даты</span>
      <button
        type='button'
        onClick={() => {
          const nextOpen = !open
          if (nextOpen && ref.current) {
            const rect = ref.current.getBoundingClientRect()
            setDropUp(window.innerWidth >= 768 && window.innerHeight - rect.bottom < 380)
          }
          setOpen(nextOpen)
          setViewDate(startOfMonth(checkIn ?? new Date()))
        }}
        className={cn(
          'field flex h-12 w-full items-center gap-2.5 px-3 py-0 text-left',
          open && 'border-accent ring-2 ring-accent/10'
        )}
        aria-expanded={open}
      >
        <CalendarDays aria-hidden='true' className='size-4 shrink-0 text-muted/70' strokeWidth={1.8} />
        <span className='min-w-0 flex-1 truncate text-sm text-ink'>
          {checkIn ? formatDate(checkIn) : 'Заезд'} — {checkOut ? formatDate(checkOut) : 'Выезд'}
        </span>
        <ChevronDown
          aria-hidden='true'
          className={cn('size-4 shrink-0 text-muted transition-transform', open && 'rotate-180')}
        />
      </button>

      {open && (
        <div
          className={cn(
            'absolute left-0 z-30 max-h-[calc(100svh-2rem)] w-full overflow-y-auto rounded-xl border border-line bg-card p-4 shadow-[0_18px_50px_rgb(25_21_36_/_0.14)]',
            dropUp ? 'bottom-full mb-2' : 'top-full mt-2'
          )}
        >
          <div className='flex items-center justify-between'>
            <button
              type='button'
              className='flex size-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-paper hover:text-ink'
              onClick={() => setViewDate((date) => new Date(date.getFullYear(), date.getMonth() - 1, 1))}
              aria-label='Предыдущий месяц'
            >
              <ChevronLeft aria-hidden='true' className='size-4' />
            </button>
            <p className='text-sm font-medium text-ink'>
              {months[viewDate.getMonth()]} {viewDate.getFullYear()}
            </p>
            <button
              type='button'
              className='flex size-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-paper hover:text-ink'
              onClick={() => setViewDate((date) => new Date(date.getFullYear(), date.getMonth() + 1, 1))}
              aria-label='Следующий месяц'
            >
              <ChevronRight aria-hidden='true' className='size-4' />
            </button>
          </div>

          <div className='mt-4 grid grid-cols-7 text-center text-[0.65rem] font-medium text-muted'>
            {weekdays.map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>
          <div className='mt-2 grid grid-cols-7 gap-1 text-center text-sm'>
            {days.map((day, index) =>
              day ? (
                <button
                  key={day.toISOString()}
                  type='button'
                  disabled={day < today}
                  onClick={() => selectDay(day)}
                  className={cn(
                    'flex aspect-square w-full items-center justify-center rounded-md text-sm transition-colors disabled:cursor-not-allowed',
                    dayClass(day)
                  )}
                >
                  {day.getDate()}
                </button>
              ) : (
                <span key={`empty-${index}`} />
              )
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export function HotelSearchBar({
  section = 'hotels',
  onSearch
}: {
  section?: 'hotels' | 'rooms'
  onSearch: (request: CatalogSearchRequest) => void
}) {
  const isHotelSearch = section === 'hotels'
  const [city, setCity] = useState<CitySuggestion | null>(null)
  const [propertyType, setPropertyType] = useState('Любой тип')
  const [stars, setStars] = useState('Любая звездность')
  const [guestsValue, setGuestsValue] = useState('2 гостя')
  const [maxPrice, setMaxPrice] = useState(300000)
  const [dates, setDates] = useState<{ checkIn: Date | null; checkOut: Date | null }>({
    checkIn: null,
    checkOut: null
  })
  const [occupiedRoomIds, setOccupiedRoomIds] = useState<string[]>([])
  const [occupiedLoading, setOccupiedLoading] = useState(false)

  useEffect(() => {
    if (isHotelSearch) {
      setOccupiedRoomIds([])
      setOccupiedLoading(false)
      return
    }

    const checkIn = toDateParam(dates.checkIn)
    const checkOut = toDateParam(dates.checkOut)
    if (!checkIn || !checkOut) {
      setOccupiedRoomIds([])
      setOccupiedLoading(false)
      return
    }

    const controller = new AbortController()
    setOccupiedLoading(true)

    loadOccupiedRoomIds(checkIn, checkOut, controller.signal)
      .then((roomIds) => {
        if (!controller.signal.aborted) {
          setOccupiedRoomIds(roomIds)
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setOccupiedRoomIds([])
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setOccupiedLoading(false)
        }
      })

    return () => {
      controller.abort()
    }
  }, [dates.checkIn, dates.checkOut, isHotelSearch])

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (isHotelSearch) {
      onSearch({
        section: 'hotels',
        input: {
          city: city?.details.city,
          propertyType: propertyTypeValues[propertyType],
          stars: stars === 'Любая звездность' ? undefined : Number.parseInt(stars, 10),
          maxPrice
        }
      })
      return
    }

    onSearch({
      section: 'rooms',
      input: {
        city: city?.details.city,
        guests: Number.parseInt(guestsValue, 10),
        maxPrice,
        excludedRoomIds: occupiedRoomIds
      }
    })
  }

  return (
    <form id='catalog-search' className='rounded-card border border-line bg-card p-3 sm:p-4' onSubmit={handleSubmit}>
      <div
        className={cn(
          'grid gap-3 lg:items-end',
          isHotelSearch ? 'lg:grid-cols-[1.05fr_1fr_1fr_0.9fr_auto]' : 'lg:grid-cols-[1.05fr_1.3fr_0.7fr_0.9fr_auto]'
        )}
      >
        <CityPicker value={city} onChange={setCity} />
        {isHotelSearch ? (
          <>
            <DropdownPicker
              key='property-type'
              label='Тип размещения'
              icon={Building2}
              options={propertyTypes}
              initialValue='Любой тип'
              onChange={setPropertyType}
            />
            <DropdownPicker
              key='stars'
              label='Звёздность'
              icon={Star}
              options={starRatings}
              initialValue='Любая звездность'
              onChange={setStars}
            />
          </>
        ) : (
          <>
            <DateRangePicker key='dates' onChange={(checkIn, checkOut) => setDates({ checkIn, checkOut })} />
            <DropdownPicker
              key='guests'
              label='Гости'
              icon={Users}
              options={guests}
              initialValue='2 гостя'
              onChange={setGuestsValue}
            />
          </>
        )}
        <PriceRange value={maxPrice} onChange={setMaxPrice} />
        <div>
          <span className='field-label invisible hidden lg:block'>Найти</span>
          <Button type='submit' className='h-12 w-full lg:w-auto' disabled={!isHotelSearch && occupiedLoading}>
            {!isHotelSearch && occupiedLoading ? 'Проверяем даты…' : 'Найти'}
          </Button>
        </div>
      </div>
    </form>
  )
}
