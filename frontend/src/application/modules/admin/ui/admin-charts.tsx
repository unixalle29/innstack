import { useId, useState } from 'react'

import { cn } from '@/library/utils'

export type RevenuePoint = {
  label: string
  booked: number
  actual: number
}

export function RevenueBars({ data, className }: { data: RevenuePoint[]; className?: string }) {
  const [active, setActive] = useState<number | null>(null)
  const max = Math.max(...data.flatMap((point) => [point.booked, point.actual]), 1)
  const width = 760
  const height = 260
  const padding = { top: 24, right: 12, bottom: 34, left: 12 }
  const plotWidth = width - padding.left - padding.right
  const plotHeight = height - padding.top - padding.bottom
  const step = plotWidth / Math.max(data.length, 1)
  const barWidth = Math.min(38, step * 0.24)
  const activePoint = active !== null ? data[active] : null

  return (
    <div className={cn('relative', className)}>
      <svg viewBox={`0 0 ${width} ${height}`} className='h-auto w-full overflow-visible' role='img' aria-label='Выручка по месяцам'>
        {[0.25, 0.5, 0.75, 1].map((part) => (
          <line
            key={part}
            x1={padding.left}
            x2={width - padding.right}
            y1={padding.top + plotHeight * (1 - part)}
            y2={padding.top + plotHeight * (1 - part)}
            stroke='#e5e0ea'
            strokeDasharray='3 6'
          />
        ))}
        {data.map((point, index) => {
          const x = padding.left + step * index + step / 2
          const bookedHeight = (point.booked / max) * plotHeight
          const actualHeight = (point.actual / max) * plotHeight
          return (
            <g key={point.label} onMouseEnter={() => setActive(index)} onMouseLeave={() => setActive(null)}>
              <rect x={x - step / 2} y={padding.top} width={step} height={plotHeight} fill='transparent' />
              <rect x={x - barWidth - 3} y={padding.top + plotHeight - bookedHeight} width={barWidth} height={bookedHeight} rx={5} fill='#d8d2e5' />
              <rect x={x + 3} y={padding.top + plotHeight - actualHeight} width={barWidth} height={actualHeight} rx={5} fill={active === index ? '#191524' : '#5b42bd'} className='transition-colors' />
              <text x={x} y={height - 10} textAnchor='middle' className='fill-[#8a8494] text-[10px]'>{point.label}</text>
            </g>
          )
        })}
      </svg>
      {activePoint && (
        <div className='pointer-events-none absolute right-2 top-0 rounded-xl border border-line bg-card px-3 py-2 shadow-lg'>
          <p className='text-[10px] font-semibold uppercase tracking-[0.14em] text-muted'>{activePoint.label}</p>
          <p className='mt-1 text-xs text-ink'>Забронировано: <span className='font-semibold'>{formatCompact(activePoint.booked)}</span></p>
          <p className='text-xs text-accent-deep'>Фактически: <span className='font-semibold'>{formatCompact(activePoint.actual)}</span></p>
        </div>
      )}
      <div className='mt-1 flex items-center gap-4 text-[10px] text-muted'>
        <span className='flex items-center gap-1.5'><span className='size-2 rounded-sm bg-[#d8d2e5]' /> Забронировано</span>
        <span className='flex items-center gap-1.5'><span className='size-2 rounded-sm bg-accent' /> Фактически</span>
      </div>
    </div>
  )
}

export function Donut({
  value,
  label,
  sublabel,
  className
}: {
  value: number
  label: string
  sublabel?: string
  className?: string
}) {
  const id = useId()
  const radius = 58
  const circumference = 2 * Math.PI * radius
  const clamped = Math.max(0, Math.min(100, value))
  const dash = (clamped / 100) * circumference

  return (
    <div className={cn('flex flex-col items-center', className)}>
      <div className='relative size-44'>
        <svg viewBox='0 0 160 160' className='size-full -rotate-90'>
          <defs>
            <linearGradient id={id} x1='0' y1='0' x2='1' y2='1'>
              <stop offset='0%' stopColor='#5b42bd' />
              <stop offset='100%' stopColor='#1d1830' />
            </linearGradient>
          </defs>
          <circle cx='80' cy='80' r={radius} fill='none' stroke='#ece8f2' strokeWidth='14' />
          <circle cx='80' cy='80' r={radius} fill='none' stroke='#5b42bd' strokeWidth='14' strokeLinecap='round' strokeDasharray={`${dash} ${circumference}`} />
        </svg>
        <div className='absolute inset-0 flex flex-col items-center justify-center'>
          <span className='text-4xl font-semibold tracking-[-0.07em] text-ink'>{clamped.toFixed(0)}%</span>
          <span className='mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted'>{label}</span>
        </div>
      </div>
      {sublabel && <p className='mt-3 text-xs text-muted'>{sublabel}</p>}
    </div>
  )
}

export function MiniTrend({ values, className }: { values: number[]; className?: string }) {
  const max = Math.max(...values, 1)
  const min = Math.min(...values, 0)
  const points = values
    .map((value, index) => {
      const x = (index / Math.max(values.length - 1, 1)) * 100
      const y = 30 - ((value - min) / Math.max(max - min, 1)) * 26
      return `${x},${y}`
    })
    .join(' ')

  return (
    <svg viewBox='0 0 100 32' preserveAspectRatio='none' className={cn('h-8 w-full', className)} aria-hidden='true'>
      <polyline points={points} fill='none' stroke='currentColor' strokeWidth='2' vectorEffect='non-scaling-stroke' />
    </svg>
  )
}

export function HorizontalBars({
  items
}: {
  items: Array<{ label: string; value: number; meta?: string }>
}) {
  const max = Math.max(...items.map((item) => item.value), 1)
  return (
    <div className='space-y-3'>
      {items.map((item) => (
        <div key={item.label}>
          <div className='flex items-baseline justify-between gap-3 text-xs'>
            <span className='min-w-0 truncate font-medium text-ink'>{item.label}</span>
            <span className='shrink-0 text-muted'>{item.meta ?? formatCompact(item.value)}</span>
          </div>
          <div className='mt-1.5 h-1.5 overflow-hidden rounded-full bg-paper-deep/60'>
            <div className='h-full rounded-full bg-accent' style={{ width: `${Math.max(4, (item.value / max) * 100)}%` }} />
          </div>
        </div>
      ))}
    </div>
  )
}


export function RevenueAreaChart({ data, className }: { data: RevenuePoint[]; className?: string }) {
  const [active, setActive] = useState<number | null>(null)
  const width = 760
  const height = 280
  const padding = { top: 26, right: 18, bottom: 34, left: 18 }
  const plotWidth = width - padding.left - padding.right
  const plotHeight = height - padding.top - padding.bottom
  const max = Math.max(...data.flatMap((point) => [point.booked, point.actual]), 1)
  const step = plotWidth / Math.max(data.length - 1, 1)
  const x = (index: number) => padding.left + step * index
  const y = (value: number) => padding.top + plotHeight - (value / max) * plotHeight
  const line = (key: 'booked' | 'actual') => data.map((point, index) => `${index === 0 ? 'M' : 'L'} ${x(index)} ${y(point[key])}`).join(' ')
  const area = `${line('actual')} L ${x(data.length - 1)} ${padding.top + plotHeight} L ${x(0)} ${padding.top + plotHeight} Z`
  const activePoint = active !== null ? data[active] : null

  return (
    <div className={cn('relative', className)}>
      <svg viewBox={`0 0 ${width} ${height}`} className='h-auto w-full overflow-visible' role='img' aria-label='Выручка по месяцам'>
        {[0, 0.25, 0.5, 0.75, 1].map((part) => (
          <line key={part} x1={padding.left} x2={width - padding.right} y1={padding.top + plotHeight * part} y2={padding.top + plotHeight * part} stroke='#e4dfe9' strokeDasharray={part === 0 ? undefined : '3 7'} />
        ))}
        <path d={area} fill='#5b42bd' fillOpacity='0.07' />
        <path d={line('booked')} fill='none' stroke='#b9b1ca' strokeWidth='2' strokeDasharray='5 6' />
        <path d={line('actual')} fill='none' stroke='#5b42bd' strokeWidth='2.5' strokeLinecap='round' strokeLinejoin='round' />
        {data.map((point, index) => (
          <g key={point.label} onMouseEnter={() => setActive(index)} onMouseLeave={() => setActive(null)}>
            <rect x={x(index) - step / 2} y={padding.top} width={step} height={plotHeight} fill='transparent' />
            <circle cx={x(index)} cy={y(point.actual)} r={active === index ? 5 : 3.5} fill='#ffffff' stroke='#5b42bd' strokeWidth='2' />
            {active === index && <line x1={x(index)} x2={x(index)} y1={padding.top} y2={padding.top + plotHeight} stroke='#5b42bd' strokeOpacity='0.18' />}
            <text x={x(index)} y={height - 9} textAnchor='middle' className='fill-[#8a8494] text-[10px]'>{point.label}</text>
          </g>
        ))}
      </svg>
      {activePoint && (
        <div className='pointer-events-none absolute right-1 top-0 rounded-xl border border-line bg-card px-3 py-2 shadow-lg'>
          <p className='text-[10px] font-semibold uppercase tracking-[0.14em] text-muted'>{activePoint.label}</p>
          <p className='mt-1 text-xs text-ink'>Забронировано: <span className='font-semibold'>{formatCompact(activePoint.booked)}</span></p>
          <p className='text-xs text-accent-deep'>Фактически: <span className='font-semibold'>{formatCompact(activePoint.actual)}</span></p>
        </div>
      )}
      <div className='mt-2 flex items-center gap-4 text-[10px] text-muted'>
        <span className='flex items-center gap-1.5'><span className='h-0.5 w-4 rounded bg-[#b9b1ca]' /> Забронировано</span>
        <span className='flex items-center gap-1.5'><span className='h-0.5 w-4 rounded bg-accent' /> Фактически</span>
      </div>
    </div>
  )
}

export function formatCompact(value: number) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toLocaleString('ru-RU', { maximumFractionDigits: 1 })} млн ₽`
  if (value >= 1000) return `${Math.round(value / 1000).toLocaleString('ru-RU')} тыс ₽`
  return `${value.toLocaleString('ru-RU')} ₽`
}
