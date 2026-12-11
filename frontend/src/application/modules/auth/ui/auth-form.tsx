import { useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { Eye, EyeOff, LockKeyhole, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'

import { routes } from '@/application/core/config'
import { Button } from '@/library/ui'
import { cn } from '@/library/utils'

import { getAccountName } from '../api'

type AuthTab = 'login' | 'register'

const tabs: Array<{ id: AuthTab; label: string; to: string }> = [
  { id: 'login', label: 'Войти', to: routes.login.root },
  { id: 'register', label: 'Регистрация', to: routes.register.root }
]

export function AuthTabs({ active }: { active: AuthTab }) {
  return (
    <div className='grid grid-cols-2 rounded-lg border border-line bg-paper p-1'>
      {tabs.map((tab) => (
        <Link
          key={tab.id}
          to={tab.to}
          aria-current={active === tab.id ? 'page' : undefined}
          className={cn(
            'flex h-9 items-center justify-center rounded-md text-sm font-medium transition-colors',
            active === tab.id ? 'bg-card text-ink shadow-sm' : 'text-muted hover:text-ink'
          )}
        >
          {tab.label}
        </Link>
      ))}
    </div>
  )
}

export function AuthHeader({
  title,
  subtitle,
  subtitleClassName
}: {
  title: string
  subtitle: string
  subtitleClassName?: string
}) {
  return (
    <header>
      <h1 className='text-[1.8rem] font-medium leading-[1.02] tracking-[-0.055em] sm:text-[2.35rem]'>{title}</h1>
      <p className={cn('mt-3 text-sm leading-6 text-muted', subtitleClassName)}>{subtitle}</p>
    </header>
  )
}

type AuthFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  icon?: LucideIcon
}

export function AuthField({ label, icon: Icon, className, id, ...props }: AuthFieldProps) {
  const inputId = id ?? props.name

  return (
    <div className='min-w-0'>
      <label className='field-label' htmlFor={inputId}>
        {label}
      </label>
      <div className='relative'>
        {Icon ? (
          <Icon
            aria-hidden='true'
            className='pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted/70'
            strokeWidth={1.8}
          />
        ) : null}
        <input id={inputId} className={cn('field', Icon && 'pl-10', className)} {...props} />
      </div>
    </div>
  )
}

type PasswordFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string
}

export function PasswordField({ label, className, id, ...props }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false)
  const inputId = id ?? props.name

  return (
    <div>
      <label className='field-label' htmlFor={inputId}>
        {label}
      </label>
      <div className='relative'>
        <LockKeyhole
          aria-hidden='true'
          className='pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted/70'
          strokeWidth={1.8}
        />
        <input
          id={inputId}
          type={visible ? 'text' : 'password'}
          className={cn('field pl-10 pr-11', className)}
          {...props}
        />
        <button
          type='button'
          className='absolute right-1.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted transition-colors hover:bg-ink/5 hover:text-ink'
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? 'Скрыть пароль' : 'Показать пароль'}
        >
          {visible ? <EyeOff aria-hidden='true' className='size-4' /> : <Eye aria-hidden='true' className='size-4' />}
        </button>
      </div>
    </div>
  )
}

function phoneDigits(value: string) {
  let digits = value.replace(/\D/g, '')

  if (digits.startsWith('8')) {
    digits = `7${digits.slice(1)}`
  }

  if (digits.startsWith('7')) {
    digits = digits.slice(1)
  }

  return digits.slice(0, 10)
}

function formatPhoneDigits(digits: string) {
  let result = digits.slice(0, 3)

  if (digits.length > 3) {
    result += ` ${digits.slice(3, 6)}`
  }

  if (digits.length > 6) {
    result += `-${digits.slice(6, 8)}`
  }

  if (digits.length > 8) {
    result += `-${digits.slice(8, 10)}`
  }

  return result
}

type PhoneFieldProps = {
  label: string
  name: string
  defaultValue?: string
  required?: boolean
  disabled?: boolean
}

export function PhoneField({ label, name, defaultValue = '', required = false, disabled = false }: PhoneFieldProps) {
  const [digits, setDigits] = useState(() => phoneDigits(defaultValue))
  const fullPhone = digits ? `+7 ${formatPhoneDigits(digits)}` : ''

  return (
    <div className='min-w-0'>
      <label className='field-label' htmlFor={`${name}-visible`}>
        {label}
      </label>
      <div className='field flex h-12 items-center gap-2.5 px-3 py-0 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/10'>
        <span
          className='relative block h-5 w-7 shrink-0 overflow-hidden rounded-[3px] ring-1 ring-line'
          role='img'
          aria-label='Флаг России'
          title='Россия'
        >
          <span className='absolute inset-x-0 top-0 h-1/3 bg-white' />
          <span className='absolute inset-x-0 top-1/3 h-1/3 bg-[#0039a6]' />
          <span className='absolute inset-x-0 bottom-0 h-1/3 bg-[#d52b1e]' />
        </span>
        <span className='shrink-0 text-sm font-semibold text-ink'>+7</span>
        <span className='h-5 w-px shrink-0 bg-line' />
        <input
          id={`${name}-visible`}
          value={formatPhoneDigits(digits)}
          onChange={(event) => setDigits(phoneDigits(event.target.value))}
          placeholder='900 000-00-00'
          type='tel'
          inputMode='tel'
          autoComplete='tel-national'
          className='h-full min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted/60'
          required={required}
          disabled={disabled}
        />
        <input type='hidden' name={name} value={fullPhone} />
      </div>
    </div>
  )
}

export function AuthError({ children }: { children: ReactNode }) {
  return (
    <p
      role='alert'
      className='rounded-lg border border-accent/20 bg-accent-soft px-3.5 py-3 text-xs leading-5 text-accent-deep'
    >
      {children}
    </p>
  )
}

export function AuthSuccess({ title, account }: { title: string; account: Parameters<typeof getAccountName>[0] }) {
  const name = getAccountName(account)

  return (
    <div role='status' aria-live='polite'>
      <span className='flex size-12 items-center justify-center rounded-lg bg-accent text-white'>
        <svg viewBox='0 0 24 24' fill='none' className='size-6' aria-hidden='true'>
          <path
            d='M5 12.5 9.2 16.7 19 7'
            stroke='currentColor'
            strokeWidth='2'
            strokeLinecap='round'
            strokeLinejoin='round'
          />
        </svg>
      </span>
      <h1 className='mt-6 text-[2rem] font-medium leading-[1.02] tracking-[-0.055em]'>{title}</h1>
      <p className='mt-3 text-sm leading-6 text-muted'>
        {name ? `${name}, всё готово.` : 'Всё готово.'} Теперь можно вернуться на главную.
      </p>

      <div className='mt-7 divide-y divide-line rounded-lg border border-line bg-paper px-4'>
        <div className='flex items-center justify-between gap-4 py-3 text-sm'>
          <span className='text-muted'>Логин</span>
          <span className='font-medium text-ink'>@{account.username}</span>
        </div>
        {name ? (
          <div className='flex items-center justify-between gap-4 py-3 text-sm'>
            <span className='text-muted'>Имя</span>
            <span className='font-medium text-ink'>{name}</span>
          </div>
        ) : null}
        {account.profile?.phone ? (
          <div className='flex items-center justify-between gap-4 py-3 text-sm'>
            <span className='text-muted'>Телефон</span>
            <span className='font-medium text-ink'>{account.profile.phone}</span>
          </div>
        ) : null}
      </div>

      <Button asChild variant='primary' className='mt-6 w-full'>
        <Link to={routes.main.root}>На главную</Link>
      </Button>
    </div>
  )
}
