import type { ReactNode } from 'react'
import { AlertTriangle, Inbox, Loader2, type LucideIcon } from 'lucide-react'

import { cn } from '@/library/utils'

type StateVariant = 'empty' | 'error' | 'loading'

export function StatePanel({
  icon,
  title,
  description,
  action,
  variant = 'empty',
  compact = false,
  className
}: {
  icon?: LucideIcon
  title: string
  description?: string
  action?: ReactNode
  variant?: StateVariant
  compact?: boolean
  className?: string
}) {
  const Icon = icon ?? (variant === 'error' ? AlertTriangle : variant === 'loading' ? Loader2 : Inbox)
  const iconClassName =
    variant === 'error'
      ? 'bg-rose-50 text-rose-600'
      : variant === 'loading'
        ? 'bg-accent-soft text-accent-deep'
        : 'bg-accent-soft text-accent-deep'

  return (
    <section
      role={variant === 'error' ? 'alert' : 'status'}
      className={cn(
        'rounded-card border bg-card',
        variant === 'empty' ? 'border-dashed border-line bg-card/60' : 'border-line',
        compact ? 'p-5' : 'p-6 sm:p-10',
        className
      )}
    >
      <div
        className={cn(
          'flex flex-col items-center justify-center text-center',
          compact ? 'min-h-[9rem]' : 'min-h-[15rem]'
        )}
      >
        <span className={cn('flex size-14 items-center justify-center rounded-2xl', iconClassName)}>
          <Icon aria-hidden='true' className={cn('size-6', variant === 'loading' && 'animate-spin')} />
        </span>
        <h2 className={cn('font-medium tracking-[-0.04em] text-ink', compact ? 'mt-4 text-lg' : 'mt-5 text-2xl')}>
          {title}
        </h2>
        {description && (
          <p
            className={cn(
              'mx-auto mt-2 max-w-[28rem] text-sm leading-6 text-muted',
              compact && 'max-w-[24rem] text-xs leading-5'
            )}
          >
            {description}
          </p>
        )}
        {action && <div className='mt-6 flex flex-wrap justify-center gap-2'>{action}</div>}
      </div>
    </section>
  )
}
