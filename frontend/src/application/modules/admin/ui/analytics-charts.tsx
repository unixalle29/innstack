import { useEffect, useId, useRef, useState, type ReactNode } from 'react'

import { cn } from '@/library/utils'

export type ChartPoint = {
  label: string
  value: number
  comparison?: number
}

export type ChartSlice = {
  label: string
  value: number
  color: string
}

export type RankItem = {
  label: string
  value: number
  meta?: string
}

function compact(value: number) {
  if (Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toLocaleString('ru-RU', { maximumFractionDigits: 1 })} млн`
  if (Math.abs(value) >= 1000) return `${(value / 1000).toLocaleString('ru-RU', { maximumFractionDigits: 1 })} тыс`
  return value.toLocaleString('ru-RU', { maximumFractionDigits: 1 })
}

function niceScale(maxValue: number, intervals = 5) {
  const safe = Math.max(maxValue, 1)
  const rough = safe / intervals
  const magnitude = 10 ** Math.floor(Math.log10(rough))
  const normalized = rough / magnitude
  const nice = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 2.5 ? 2.5 : normalized <= 3 ? 3 : normalized <= 5 ? 5 : 10
  const step = nice * magnitude
  return { max: Math.ceil(safe / step) * step, step }
}


function smoothPath(points: Array<{ x: number; y: number }>) {
  if (points.length === 0) return ''
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`
  let path = `M ${points[0].x} ${points[0].y}`
  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1]
    const current = points[index]
    const middle = (previous.x + current.x) / 2
    path += ` C ${middle} ${previous.y}, ${middle} ${current.y}, ${current.x} ${current.y}`
  }
  return path
}

function useChartWidth() {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const update = () => setWidth(element.clientWidth)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return { ref, width }
}

function axisFontSize(viewBoxWidth: number, renderedWidth: number) {
  if (renderedWidth <= 0) return 12
  return (renderedWidth < 520 ? 10.5 : 11.5) * (viewBoxWidth / renderedWidth)
}

export function ChartCard({
  title,
  hint,
  action,
  children,
  className
}: {
  title: string
  hint?: string
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={cn('min-w-0 rounded-xl border border-line bg-card p-4 sm:p-5', className)}>
      <div className='flex items-start justify-between gap-3'>
        <div className='min-w-0'>
          <h2 className='text-sm font-medium tracking-[-0.02em] text-ink'>{title}</h2>
          {hint && <p className='mt-1 text-[10px] leading-5 text-muted'>{hint}</p>}
        </div>
        {action}
      </div>
      <div className='mt-4'>{children}</div>
    </section>
  )
}

export function Sparkline({ values, className, color = '#5b42bd' }: { values: number[]; className?: string; color?: string }) {
  const id = useId()
  const max = Math.max(...values, 1)
  const min = Math.min(...values, 0)
  const points = values.map((value, index) => ({
    x: (index / Math.max(values.length - 1, 1)) * 120,
    y: 31 - ((value - min) / Math.max(max - min, 1)) * 24
  }))
  const line = smoothPath(points)
  const area = `${line} L 120 34 L 0 34 Z`

  return (
    <svg viewBox='0 0 120 34' preserveAspectRatio='none' className={cn('h-9 w-24 overflow-visible', className)} aria-hidden='true'>
      <defs>
        <linearGradient id={id} x1='0' y1='0' x2='0' y2='1'>
          <stop offset='0%' stopColor={color} stopOpacity='0.2' />
          <stop offset='100%' stopColor={color} stopOpacity='0' />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${id})`} />
      <path d={line} fill='none' stroke={color} strokeWidth='2' strokeLinecap='round' vectorEffect='non-scaling-stroke' />
    </svg>
  )
}

export function AreaTrendChart({
  data,
  formatValue = compact,
  comparisonLabel = 'Прошлый период',
  primaryLabel = 'Текущий период',
  className
}: {
  data: ChartPoint[]
  formatValue?: (value: number) => string
  comparisonLabel?: string
  primaryLabel?: string
  className?: string
}) {
  const [active, setActive] = useState<number | null>(null)
  const { ref, width: renderedWidth } = useChartWidth()
  const gradientId = useId()
  const width = 760
  const height = 280
  const padding = { top: 20, right: 18, bottom: 40, left: 58 }
  const plotWidth = width - padding.left - padding.right
  const plotHeight = height - padding.top - padding.bottom
  const scale = niceScale(Math.max(...data.flatMap((point) => [point.value, point.comparison ?? 0]), 1))
  const max = scale.max
  const step = plotWidth / Math.max(data.length - 1, 1)
  const x = (index: number) => padding.left + step * index
  const y = (value: number) => padding.top + plotHeight - (value / max) * plotHeight
  const currentPoints = data.map((point, index) => ({ x: x(index), y: y(point.value) }))
  const comparisonPoints = data.map((point, index) => ({ x: x(index), y: y(point.comparison ?? 0) }))
  const currentLine = smoothPath(currentPoints)
  const comparisonLine = smoothPath(comparisonPoints)
  const currentArea = `${currentLine} L ${x(data.length - 1)} ${padding.top + plotHeight} L ${x(0)} ${padding.top + plotHeight} Z`
  const activePoint = active !== null ? data[active] : null
  const tickValues = Array.from({ length: Math.round(max / scale.step) + 1 }, (_, index) => index * scale.step)
  const fontSize = axisFontSize(width, renderedWidth)

  return (
    <div ref={ref} className={cn('relative', className)}>
      <svg viewBox={`0 0 ${width} ${height}`} className='h-auto w-full overflow-visible' role='img' aria-label='График динамики'>
        <defs>
          <linearGradient id={gradientId} x1='0' y1='0' x2='0' y2='1'>
            <stop offset='0%' stopColor='#5b42bd' stopOpacity='0.18' />
            <stop offset='100%' stopColor='#5b42bd' stopOpacity='0' />
          </linearGradient>
        </defs>
        {tickValues.map((value) => (
          <g key={value}>
            <line x1={padding.left} x2={width - padding.right} y1={y(value)} y2={y(value)} stroke='#ece8f2' strokeDasharray='3 7' />
            <text x={padding.left - 9} y={y(value) + 4} textAnchor='end' style={{ fontSize }} className='fill-[#8a8494]'>{compact(value)}</text>
          </g>
        ))}
        <path d={currentArea} fill={`url(#${gradientId})`} />
        {data.some((point) => point.comparison !== undefined) && (
          <path d={comparisonLine} fill='none' stroke='#b9b1ca' strokeWidth='2' strokeDasharray='5 6' strokeLinecap='round' />
        )}
        <path d={currentLine} fill='none' stroke='#5b42bd' strokeWidth='2.5' strokeLinecap='round' strokeLinejoin='round' />
        {data.map((point, index) => (
          <g key={`${point.label}-${index}`} onMouseEnter={() => setActive(index)} onMouseLeave={() => setActive(null)}>
            <rect x={x(index) - step / 2} y={padding.top} width={step} height={plotHeight} fill='transparent' />
            <circle cx={x(index)} cy={y(point.value)} r={active === index ? 5 : 3.5} fill='#ffffff' stroke='#5b42bd' strokeWidth='2' />
            {active === index && <line x1={x(index)} x2={x(index)} y1={padding.top} y2={padding.top + plotHeight} stroke='#5b42bd' strokeOpacity='0.18' />}
            {(data.length <= 8 || index % 2 === 0) && (
              <text
                x={x(index)}
                y={height - 12}
                textAnchor={index === 0 ? 'start' : index === data.length - 1 ? 'end' : 'middle'}
                style={{ fontSize }}
                className='fill-[#8a8494]'
              >
                {point.label}
              </text>
            )}
          </g>
        ))}
      </svg>
      {activePoint && (
        <div className='pointer-events-none absolute right-1 top-0 rounded-lg border border-line bg-card px-3 py-2 shadow-[0_8px_20px_rgb(25_21_36_/_0.1)]'>
          <p className='text-[9px] font-semibold uppercase tracking-[0.12em] text-muted'>{activePoint.label}</p>
          <p className='mt-1 text-xs font-semibold text-ink'>{formatValue(activePoint.value)}</p>
          {activePoint.comparison !== undefined && <p className='mt-0.5 text-[10px] text-muted'>{comparisonLabel}: {formatValue(activePoint.comparison)}</p>}
        </div>
      )}
      <div className='mt-1 flex items-center gap-4 text-[10px] text-muted'>
        <span className='flex items-center gap-1.5'><span className='h-0.5 w-4 rounded bg-accent' /> {primaryLabel}</span>
        {data.some((point) => point.comparison !== undefined) && (
          <span className='flex items-center gap-1.5'><span className='h-0.5 w-4 rounded bg-[#b9b1ca]' /> {comparisonLabel}</span>
        )}
      </div>
    </div>
  )
}

export function BarsChart({
  data,
  formatValue = compact,
  color = '#5b42bd',
  className,
  axisLabel,
  wide = false
}: {
  data: ChartPoint[]
  formatValue?: (value: number) => string
  color?: string
  className?: string
  axisLabel?: string
  wide?: boolean
}) {
  const [active, setActive] = useState<number | null>(null)
  const { ref, width: renderedWidth } = useChartWidth()
  const width = wide ? 1120 : 760
  const height = wide ? 260 : 230
  const padding = { top: 18, right: 12, bottom: 40, left: 58 }
  const plotWidth = width - padding.left - padding.right
  const plotHeight = height - padding.top - padding.bottom
  const scale = niceScale(Math.max(...data.map((point) => point.value), 1))
  const max = scale.max
  const step = plotWidth / Math.max(data.length, 1)
  const barWidth = Math.min(42, step * 0.52)
  const y = (value: number) => padding.top + plotHeight - (value / max) * plotHeight
  const activePoint = active !== null ? data[active] : null
  const ticks = Array.from({ length: Math.round(max / scale.step) + 1 }, (_, index) => index * scale.step)
  const fontSize = axisFontSize(width, renderedWidth)

  return (
    <div ref={ref} className={cn('relative', className)}>
      <svg viewBox={`0 0 ${width} ${height}`} className='h-auto w-full overflow-visible' role='img' aria-label={axisLabel ?? 'Столбчатый график'}>
        {ticks.map((value) => (
          <g key={value}>
            <line x1={padding.left} x2={width - padding.right} y1={y(value)} y2={y(value)} stroke='#ece8f2' strokeDasharray='3 7' />
            <text x={padding.left - 9} y={y(value) + 4} textAnchor='end' style={{ fontSize }} className='fill-[#8a8494]'>{compact(value)}</text>
          </g>
        ))}
        {data.map((point, index) => {
          const x = padding.left + step * index + step / 2
          const barHeight = (point.value / max) * plotHeight
          return (
            <g key={`${point.label}-${index}`} onMouseEnter={() => setActive(index)} onMouseLeave={() => setActive(null)}>
              <rect x={x - step / 2} y={padding.top} width={step} height={plotHeight} fill='transparent' />
              <rect
                x={x - barWidth / 2}
                y={padding.top + plotHeight - barHeight}
                width={barWidth}
                height={barHeight}
                rx={4}
                fill={active === index ? '#191524' : color}
                opacity={active === index ? 1 : 0.9}
                className='transition-colors'
              />
              {(data.length <= 8 || index % 2 === 0) && (
                <text
                  x={x}
                  y={height - 12}
                  textAnchor={index === 0 ? 'start' : index === data.length - 1 ? 'end' : 'middle'}
                  style={{ fontSize }}
                  className='fill-[#8a8494]'
                >
                  {point.label}
                </text>
              )}
            </g>
          )
        })}
      </svg>
      {activePoint && (
        <div className='pointer-events-none absolute right-1 top-0 rounded-lg border border-line bg-card px-3 py-2 shadow-[0_8px_20px_rgb(25_21_36_/_0.1)]'>
          <p className='text-[9px] font-semibold uppercase tracking-[0.12em] text-muted'>{activePoint.label}</p>
          <p className='mt-1 text-xs font-semibold text-ink'>{formatValue(activePoint.value)}</p>
        </div>
      )}
    </div>
  )
}

export function StatusBreakdown({
  slices,
  centerLabel,
  formatValue = compact,
  className
}: {
  slices: ChartSlice[]
  centerLabel: string
  formatValue?: (value: number) => string
  className?: string
}) {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0)

  if (total === 0) {
    return (
      <div className={cn('flex min-h-40 flex-col items-center justify-center text-center', className)}>
        <p className='text-2xl font-semibold tracking-[-0.05em] text-ink'>0</p>
        <p className='mt-1 text-[10px] text-muted'>{centerLabel}</p>
        <p className='mt-3 text-xs text-muted'>Нет данных за период</p>
      </div>
    )
  }

  return (
    <div className={cn('flex min-h-40 flex-col justify-center', className)}>
      <div className='flex items-end justify-between gap-3'>
        <div className='min-w-0'>
          <p className='text-2xl font-semibold tracking-[-0.05em] text-ink'>{formatValue(total)}</p>
          <p className='mt-1 truncate text-[10px] text-muted'>{centerLabel}</p>
        </div>
        <p className='shrink-0 text-[10px] text-muted'>100%</p>
      </div>
      <div className='mt-4 flex h-2 overflow-hidden rounded-full bg-paper-deep/60'>
        {slices.map((slice) => (
          <span
            key={slice.label}
            className='h-full first:rounded-l-full last:rounded-r-full'
            style={{ width: `${(slice.value / total) * 100}%`, backgroundColor: slice.color }}
          />
        ))}
      </div>
      <div className='mt-4 space-y-2.5'>
        {slices.map((slice) => (
          <div key={slice.label} className='flex min-w-0 items-center gap-2 text-[11px]'>
            <span className='size-2 shrink-0 rounded-sm' style={{ backgroundColor: slice.color }} />
            <span className='min-w-0 flex-1 truncate text-muted'>{slice.label}</span>
            <span className='shrink-0 font-medium tabular-nums text-ink'>{formatValue(slice.value)}</span>
            <span className='w-9 shrink-0 text-right text-[9px] text-muted'>{Math.round((slice.value / total) * 100)}%</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function RankBars({
  items,
  formatValue = compact,
  className
}: {
  items: RankItem[]
  formatValue?: (value: number) => string
  className?: string
}) {
  const max = Math.max(...items.map((item) => item.value), 1)

  if (items.length === 0) {
    return <p className='py-8 text-center text-xs text-muted'>Нет данных за период</p>
  }

  return (
    <div className={cn('space-y-4', className)}>
      {items.map((item) => (
        <div key={item.label} className='min-w-0'>
          <div className='flex items-start justify-between gap-3'>
            <p className='line-clamp-2 min-w-0 text-[11px] font-medium leading-4 text-ink' title={item.label}>{item.label}</p>
            <p className='shrink-0 text-[11px] font-semibold tabular-nums text-ink'>{formatValue(item.value)}</p>
          </div>
          <div className='mt-1.5 flex min-w-0 items-center gap-2'>
            <div className='h-1.5 min-w-0 flex-1 overflow-hidden rounded-sm bg-paper-deep/60'>
              <div className='h-full rounded-sm bg-accent' style={{ width: `${Math.max(4, (item.value / max) * 100)}%` }} />
            </div>
            {item.meta && <span className='max-w-[48%] truncate text-right text-[9px] text-muted' title={item.meta}>{item.meta}</span>}
          </div>
        </div>
      ))}
    </div>
  )
}
