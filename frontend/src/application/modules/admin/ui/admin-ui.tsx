import {
  useEffect,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes
} from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle, Check, Loader2, X } from 'lucide-react'

import type { AccountRole } from '@/application/modules/admin/api/admin.api'
import type { BookingStatus } from '@/application/modules/bookings/api'
import { Button, type ButtonProps } from '@/library/ui'
import { cn } from '@/library/utils'

export function PageHeader({
  eyebrow,
  title,
  description,
  actions
}: {
  eyebrow: string
  title: ReactNode
  description?: string
  actions?: ReactNode
}) {
  return (
    <header className='flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between'>
      <div className='min-w-0'>
        <p className='text-[10px] font-semibold uppercase tracking-[0.22em] text-muted'>{eyebrow}</p>
        <h1 className='mt-2 text-[clamp(2rem,3.4vw,3.4rem)] font-medium leading-[0.96] tracking-[-0.065em] text-ink'>
          {title}
        </h1>
        {description && <p className='mt-3 max-w-2xl text-sm leading-6 text-muted'>{description}</p>}
      </div>
      {actions && <div className='flex flex-wrap items-center gap-2'>{actions}</div>}
    </header>
  )
}

export function Panel({
  children,
  className,
  padded = true
}: {
  children: ReactNode
  className?: string
  padded?: boolean
}) {
  return (
    <section className={cn('rounded-[1.4rem] border border-line bg-card', padded && 'p-5 sm:p-6', className)}>
      {children}
    </section>
  )
}

export function PanelHeading({
  title,
  hint,
  action
}: {
  title: string
  hint?: string
  action?: ReactNode
}) {
  return (
    <div className='flex flex-wrap items-start justify-between gap-3'>
      <div>
        <h2 className='text-lg font-medium tracking-[-0.04em] text-ink'>{title}</h2>
        {hint && <p className='mt-1 text-xs text-muted'>{hint}</p>}
      </div>
      {action}
    </div>
  )
}

export function InlineNotice({
  tone = 'info',
  children,
  onClose
}: {
  tone?: 'info' | 'success' | 'error'
  children: ReactNode
  onClose?: () => void
}) {
  const toneClass =
    tone === 'error'
      ? 'border-rose-200 bg-rose-50 text-rose-700'
      : tone === 'success'
        ? 'border-accent/20 bg-accent-soft text-accent-deep'
        : 'border-accent/15 bg-accent-soft text-accent-deep'
  const Icon = tone === 'error' ? AlertTriangle : tone === 'success' ? Check : Loader2

  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={cn('flex items-start gap-2 rounded-xl border px-3.5 py-3 text-xs leading-5', toneClass)}>
      <Icon aria-hidden='true' className={cn('mt-0.5 size-4 shrink-0', tone === 'info' && 'animate-spin')} />
      <div className='min-w-0 flex-1'>{children}</div>
      {onClose && (
        <button type='button' onClick={onClose} aria-label='Закрыть сообщение' className='shrink-0 opacity-60 hover:opacity-100'>
          <X aria-hidden='true' className='size-4' />
        </button>
      )}
    </div>
  )
}

export function SkeletonRows({ rows = 5, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn('space-y-2', className)} aria-hidden='true'>
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className='flex animate-pulse items-center gap-3 rounded-xl border border-line/70 bg-card px-4 py-3'>
          <div className='size-9 rounded-lg bg-paper-deep/70' />
          <div className='flex-1 space-y-2'>
            <div className='h-3 w-2/5 rounded bg-paper-deep/70' />
            <div className='h-2.5 w-1/4 rounded bg-paper-deep/45' />
          </div>
          <div className='h-8 w-24 rounded-lg bg-paper-deep/50' />
        </div>
      ))}
    </div>
  )
}

export function EmptyState({
  icon,
  title,
  description,
  action
}: {
  icon?: ReactNode
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className='flex min-h-[14rem] flex-col items-center justify-center rounded-[1.2rem] border border-dashed border-line bg-paper/50 px-6 py-10 text-center'>
      <span className='flex size-12 items-center justify-center rounded-2xl bg-card text-accent-deep shadow-sm'>{icon}</span>
      <h3 className='mt-4 text-lg font-medium tracking-[-0.035em] text-ink'>{title}</h3>
      <p className='mt-2 max-w-sm text-xs leading-5 text-muted'>{description}</p>
      {action && <div className='mt-5'>{action}</div>}
    </div>
  )
}

export function RoleBadge({ role }: { role: AccountRole }) {
  const label = role === 'admin' ? 'Администратор' : 'Гость'
  const className = role === 'admin' ? 'border-ink bg-ink text-white' : 'border-line bg-paper text-muted'
  return <span className={cn('inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-semibold', className)}>{label}</span>
}

export function StatusBadge({ status }: { status: BookingStatus }) {
  const config: Record<BookingStatus, { label: string; className: string }> = {
    confirmed: { label: 'Подтверждено', className: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
    completed: { label: 'Завершено', className: 'border-line bg-paper text-muted' },
    cancelled: { label: 'Отменено', className: 'border-rose-200 bg-rose-50 text-rose-700' },
    pending: { label: 'Ожидает', className: 'border-amber-200 bg-amber-50 text-amber-700' }
  }
  const item = config[status]
  return <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold', item.className)}><span className='size-1.5 rounded-full bg-current' />{item.label}</span>
}

function initials(value: string) {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'IS'
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-xl bg-ink text-[11px] font-semibold tracking-[-0.02em] text-white', className)}>
      {initials(name)}
    </span>
  )
}

export function Field({
  label,
  hint,
  error,
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string }) {
  return (
    <label className='block min-w-0'>
      <span className='field-label'>{label}</span>
      <input className={cn('field h-11', error && 'border-rose-300', className)} {...props} />
      {hint && !error && <span className='mt-1 block text-[10px] text-muted'>{hint}</span>}
      {error && <span className='mt-1 block text-[10px] text-rose-600'>{error}</span>}
    </label>
  )
}

export function TextArea({
  label,
  hint,
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: string }) {
  return (
    <label className='block min-w-0'>
      <span className='field-label'>{label}</span>
      <textarea className={cn('field min-h-28 resize-y leading-6', className)} {...props} />
      {hint && <span className='mt-1 block text-[10px] text-muted'>{hint}</span>}
    </label>
  )
}

export function SelectField({
  label,
  hint,
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label: string; hint?: string }) {
  return (
    <label className='block min-w-0'>
      <span className='field-label'>{label}</span>
      <select className={cn('field h-11 cursor-pointer appearance-none pr-9', className)} {...props}>{children}</select>
      {hint && <span className='mt-1 block text-[10px] text-muted'>{hint}</span>}
    </label>
  )
}

export function AdminDrawer({
  open,
  onClose,
  title,
  description,
  eyebrow = 'Редактор',
  children,
  footer,
  size = 'md'
}: {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  eyebrow?: string
  children: ReactNode
  footer?: ReactNode
  size?: 'md' | 'lg'
}) {
  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handle = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handle)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', handle)
    }
  }, [onClose, open])

  if (!open) return null

  return createPortal(
    <div className='fixed inset-0 z-[100] flex items-end justify-center p-0 sm:items-center sm:p-6'>
      <button type='button' className='admin-fade-in absolute inset-0 bg-ink/55 backdrop-blur-[3px]' aria-label='Закрыть панель' onClick={onClose} />
      <section
        role='dialog'
        aria-modal='true'
        aria-label={title}
        className={cn(
          'admin-editor-in relative flex max-h-[94svh] w-full flex-col overflow-hidden rounded-t-[1.6rem] border border-line bg-paper shadow-[0_30px_100px_rgb(0_0_0_/_0.28)] sm:max-h-[calc(100svh-3rem)] sm:rounded-[1.4rem] sm:border-white/40',
          size === 'lg' ? 'sm:max-w-[64rem]' : 'sm:max-w-[42rem]'
        )}
      >
        <div className='flex items-start justify-between gap-4 border-b border-line bg-card px-5 py-4 sm:px-7 sm:py-5'>
          <div>
            <p className='text-[10px] font-semibold uppercase tracking-[0.2em] text-accent-deep'>{eyebrow}</p>
            <h2 className='mt-1 text-xl font-medium tracking-[-0.04em] text-ink'>{title}</h2>
            {description && <p className='mt-1 text-xs leading-5 text-muted'>{description}</p>}
          </div>
          <button type='button' onClick={onClose} className='flex size-10 shrink-0 items-center justify-center rounded-lg border border-line text-muted transition-colors hover:bg-paper hover:text-ink' aria-label='Закрыть'>
            <X aria-hidden='true' className='size-5' />
          </button>
        </div>
        <div className='min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-7 sm:py-6'>{children}</div>
        {footer && <div className='border-t border-line bg-card px-5 py-4 sm:px-7'>{footer}</div>}
      </section>
    </div>,
    document.body
  )
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Подтвердить',
  tone = 'danger',
  loading = false,
  onConfirm,
  onClose
}: {
  open: boolean
  title: string
  description: string
  confirmLabel?: string
  tone?: 'danger' | 'default'
  loading?: boolean
  onConfirm: () => void
  onClose: () => void
}) {
  if (!open) return null
  return createPortal(
    <div className='fixed inset-0 z-[110] flex items-end justify-center p-4 sm:items-center'>
      <button type='button' className='admin-fade-in absolute inset-0 bg-ink/55' onClick={onClose} aria-label='Отменить' />
      <div role='alertdialog' aria-modal='true' className='admin-confirm-in relative w-full max-w-md rounded-[1.4rem] border border-line bg-card p-5 shadow-[0_30px_100px_rgb(0_0_0_/_0.25)] sm:p-6'>
        <span className={cn('flex size-11 items-center justify-center rounded-xl', tone === 'danger' ? 'bg-rose-50 text-rose-600' : 'bg-accent-soft text-accent-deep')}>
          <AlertTriangle aria-hidden='true' className='size-5' />
        </span>
        <h2 className='mt-4 text-xl font-medium tracking-[-0.04em] text-ink'>{title}</h2>
        <p className='mt-2 text-sm leading-6 text-muted'>{description}</p>
        <div className='mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end'>
          <Button variant='secondary' size='sm' onClick={onClose} disabled={loading}>Отмена</Button>
          <Button variant={tone === 'danger' ? 'dark' : 'primary'} size='sm' onClick={onConfirm} disabled={loading}>
            {loading && <Loader2 aria-hidden='true' className='size-4 animate-spin' />}
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  )
}

type SubmitButtonProps = ButtonProps & { loading?: boolean }

export function SubmitButton({ children, loading, ...props }: SubmitButtonProps) {
  return (
    <Button type='submit' {...props} disabled={loading || props.disabled}>
      {loading && <Loader2 aria-hidden='true' className='size-4 animate-spin' />}
      {children}
    </Button>
  )
}
