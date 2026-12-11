import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'

import { cn } from '@/library/utils'

const weekdays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
const monthsShort = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']

function parseISODate(value: string): Date | null {
  if (!value) return null
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime()) ? null : date
}

function toISODate(value: Date) {
  const year = value.getFullYear()
  const month = String(value.getMonth() + 1).padStart(2, '0')
  const day = String(value.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function monthTitle(value: Date) {
  return value.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' })
}

function shortDate(value: string) {
  const date = parseISODate(value)
  return date ? `${date.getDate()} ${monthsShort[date.getMonth()]}` : ''
}

export function AdminDateRangePicker({
  from,
  to,
  onChange
}: {
  from: string
  to: string
  onChange: (from: string, to: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [hovered, setHovered] = useState('')
  const [cursor, setCursor] = useState(() => {
    const current = parseISODate(from) ?? new Date()
    return new Date(current.getFullYear(), current.getMonth(), 1)
  })
  const [position, setPosition] = useState({ top: 0, left: 0, width: 304, openAbove: false })
  const boxRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (!open) return
    const update = () => {
      const anchor = boxRef.current
      if (!anchor) return
      const rect = anchor.getBoundingClientRect()
      const width = Math.min(rect.width, window.innerWidth - 24)
      const left = Math.min(Math.max(12, rect.left), window.innerWidth - width - 12)
      const openAbove = window.innerHeight - rect.bottom < 380 && rect.top > 380
      setPosition({
        top: openAbove ? rect.top - 8 : rect.bottom + 8,
        left,
        width,
        openAbove
      })
    }
    update()
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)
    return () => {
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const handleClick = (event: MouseEvent) => {
      const target = event.target as Node
      if (!boxRef.current?.contains(target) && !panelRef.current?.contains(target)) setOpen(false)
    }
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  useEffect(() => {
    const selected = parseISODate(from)
    if (selected) setCursor(new Date(selected.getFullYear(), selected.getMonth(), 1))
  }, [from])

  function toggle() {
    const selected = parseISODate(from)
    if (selected) setCursor(new Date(selected.getFullYear(), selected.getMonth(), 1))
    setOpen((value) => !value)
  }

  function selectDay(value: string) {
    if (!from || (from && to)) {
      onChange(value, '')
      setHovered('')
      return
    }
    if (value < from) onChange(value, from)
    else onChange(from, value)
    setHovered('')
  }

  function clear() {
    onChange('', '')
    setOpen(false)
    setHovered('')
  }

  const label = `${from ? shortDate(from) : 'Заезд'} — ${to ? shortDate(to) : 'Выезд'}`
  const year = cursor.getFullYear()
  const month = cursor.getMonth()
  const first = new Date(year, month, 1)
  const offset = (first.getDay() + 6) % 7
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const today = toISODate(new Date())
  const hoverEnd = !to && from && hovered >= from ? hovered : ''
  const rangeEnd = to || hoverEnd

  return (
    <div className='relative w-full sm:w-auto' ref={boxRef}>
      <button
        type='button'
        onClick={toggle}
        className={cn(
          'flex h-10 w-full items-center gap-2 rounded-xl border border-line bg-card px-3 text-left text-xs font-medium text-ink transition-colors sm:w-[19rem]',
          open && 'border-accent/35'
        )}
        aria-haspopup='dialog'
        aria-expanded={open}
      >
        <CalendarDays aria-hidden='true' className='size-4 shrink-0 text-muted' />
        <span className='truncate'>{label}</span>
        <ChevronDown aria-hidden='true' className={cn('ml-auto size-3.5 shrink-0 text-muted transition-transform', open && 'rotate-180')} />
      </button>

      {open && createPortal(
        <div
          ref={panelRef}
          role='dialog'
          aria-label='Выбор периода заезда'
          className='admin-rise-in fixed z-[120] max-w-[calc(100vw-1.5rem)] rounded-xl border border-line bg-card p-3 shadow-[0_24px_60px_rgb(25_21_36_/_0.2)]'
          style={{
            top: position.top,
            left: position.left,
            width: position.width,
            transform: position.openAbove ? 'translateY(-100%)' : undefined
          }}
        >
          <div className='flex items-center justify-between gap-2'>
            <button
              type='button'
              onClick={() => setCursor(new Date(year, month - 1, 1))}
              className='flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-paper hover:text-ink'
              aria-label='Предыдущий месяц'
            >
              <ChevronLeft aria-hidden='true' className='size-4' />
            </button>
            <p className='text-xs font-semibold capitalize text-ink'>{monthTitle(cursor)}</p>
            <button
              type='button'
              onClick={() => setCursor(new Date(year, month + 1, 1))}
              className='flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-paper hover:text-ink'
              aria-label='Следующий месяц'
            >
              <ChevronRight aria-hidden='true' className='size-4' />
            </button>
          </div>

          <div className='mt-3 grid grid-cols-7 gap-1 text-center text-[9px] font-medium uppercase tracking-[0.08em] text-muted'>
            {weekdays.map((weekday) => <span key={weekday} className='py-1'>{weekday}</span>)}
          </div>

          <div className='mt-1 grid grid-cols-7 gap-1'>
            {Array.from({ length: offset }).map((_, index) => <span key={`empty-${index}`} />)}
            {Array.from({ length: daysInMonth }).map((_, index) => {
              const value = toISODate(new Date(year, month, index + 1))
              const isStart = value === from
              const isEnd = value === rangeEnd
              const inRange = Boolean(from && rangeEnd && value > from && value < rangeEnd)
              return (
                <button
                  key={value}
                  type='button'
                  onClick={() => selectDay(value)}
                  onMouseEnter={() => from && !to && setHovered(value)}
                  className={cn(
                    'flex h-8 items-center justify-center rounded-lg text-[11px] font-medium transition-colors',
                    isStart || isEnd
                      ? 'bg-ink text-white'
                      : inRange
                        ? 'bg-accent-soft text-accent-deep'
                        : value === today
                          ? 'border border-accent/30 text-accent-deep'
                          : 'text-ink hover:bg-paper'
                  )}
                >
                  {index + 1}
                </button>
              )
            })}
          </div>

          <div className='mt-3 flex items-center justify-between border-t border-line pt-3'>
            <p className='text-[10px] text-muted'>
              {from && !to ? 'Выберите дату окончания' : from && to ? `${shortDate(from)} — ${shortDate(to)}` : 'Фильтр по дате заезда'}
            </p>
            <button type='button' onClick={clear} className='text-[10px] font-medium text-muted transition-colors hover:text-ink'>
              Сбросить
            </button>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}
