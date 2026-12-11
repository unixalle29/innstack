import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, Loader2, RefreshCw, RotateCcw, UsersRound } from 'lucide-react'

import {
  loadAdminAccounts,
  loadAdminBookings,
  updateAdminAccountRole,
  type AccountRole,
  type AdminAccount,
  type AdminBooking
} from '@/application/modules/admin/api/admin.api'
import { EmptyState, InlineNotice, SkeletonRows } from '@/application/modules/admin/ui/admin-ui'
import { AdminPagination } from '@/application/modules/admin/ui/admin-pagination'
import { getAuthSession } from '@/application/modules/auth/api'
import { useNavigate } from 'react-router-dom'
import { cn } from '@/library/utils'

type RoleFilter = 'all' | AccountRole

const PAGE_SIZE = 20

const roleOptions: Array<{ value: AccountRole; label: string }> = [
  { value: 'guest', label: 'Гость' },
  { value: 'admin', label: 'Администратор' }
]

const roleFilters: Array<{ value: RoleFilter; label: string }> = [
  { value: 'all', label: 'Все' },
  { value: 'admin', label: 'Админы' },
  { value: 'guest', label: 'Гости' }
]

function fullName(account: AdminAccount) {
  const profile = account.profile
  const name = [profile.firstName ?? profile.first_name, profile.lastName ?? profile.last_name].filter(Boolean).join(' ')
  return name || account.username
}

function initials(value: string) {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'U'
}

function formatDate(value?: string) {
  if (!value) return '—'
  return new Date(value).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' })
}

function money(amount: number) {
  return `${Math.round(amount).toLocaleString('ru-RU')} ₽`
}

function RoleDot({ role }: { role: AccountRole }) {
  return <span className={cn('size-1.5 rounded-full', role === 'admin' ? 'bg-ink' : 'bg-muted/45')} />
}

function RoleMenu({
  account,
  disabled,
  saving,
  onChange
}: {
  account: AdminAccount
  disabled?: boolean
  saving?: boolean
  onChange: (role: AccountRole) => void
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const handleClick = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false)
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

  return (
    <div className='relative' ref={ref}>
      <button
        type='button'
        onClick={() => !disabled && !saving && setOpen((value) => !value)}
        disabled={disabled || saving}
        title={disabled ? 'Нельзя изменить собственную роль' : 'Изменить роль'}
        aria-haspopup='listbox'
        aria-expanded={open}
        aria-label={`Изменить роль ${account.username}`}
        className='flex h-9 items-center gap-1.5 rounded-lg border border-line bg-card px-3 text-[11px] font-medium text-ink transition-colors hover:border-accent/40 disabled:cursor-not-allowed disabled:opacity-55'
      >
        {saving ? <Loader2 aria-hidden='true' className='size-3 animate-spin text-muted' /> : <RoleDot role={account.role} />}
        {roleOptions.find((role) => role.value === account.role)?.label ?? account.role}
        <ChevronDown aria-hidden='true' className={cn('size-3 text-muted transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div role='listbox' aria-label='Роль пользователя' className='admin-rise-in absolute right-0 z-30 mt-1 w-48 rounded-lg border border-line bg-card p-1 shadow-[0_16px_40px_rgb(25_21_36_/_0.14)]'>
          {roleOptions.map((role) => (
            <button
              key={role.value}
              type='button'
              role='option'
              aria-selected={account.role === role.value}
              onClick={() => {
                setOpen(false)
                if (role.value !== account.role) onChange(role.value)
              }}
              className={cn(
                'flex w-full items-center gap-2 rounded-[4px] px-2.5 py-2 text-left text-xs transition-colors',
                account.role === role.value ? 'bg-accent-soft text-accent-deep' : 'text-muted hover:bg-paper hover:text-ink'
              )}
            >
              <RoleDot role={role.value} />
              <span className='flex-1'>{role.label}</span>
              {account.role === role.value && <Check aria-hidden='true' className='size-3.5' />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function AccountIdentity({ account, isSelf }: { account: AdminAccount; isSelf: boolean }) {
  return (
    <div className='flex min-w-0 items-center gap-3'>
      <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-lg text-[11px] font-semibold', account.role === 'admin' ? 'bg-ink text-white' : 'bg-accent-soft text-accent-deep')}>
        {initials(fullName(account))}
      </span>
      <div className='min-w-0'>
        <div className='flex items-center gap-1.5'>
          <p className='text-sm font-medium leading-snug tracking-[-0.02em] text-ink lg:truncate'>{fullName(account)}</p>
          {isSelf && <span className='rounded-[3px] bg-accent-soft px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-accent-deep'>вы</span>}
        </div>
        <p className='truncate text-[11px] text-muted'>@{account.username}</p>
      </div>
    </div>
  )
}

export function AdminUsers() {
  const navigate = useNavigate()
  const [accounts, setAccounts] = useState<AdminAccount[]>([])
  const [bookings, setBookings] = useState<AdminBooking[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all')
  const [page, setPage] = useState(1)
  const [savingId, setSavingId] = useState<string | null>(null)
  const currentAccountId = getAuthSession()?.account.id

  async function load() {
    setLoading(true)
    setError('')
    try {
      const [accountPage, bookingPage] = await Promise.all([loadAdminAccounts(), loadAdminBookings()])
      setAccounts(accountPage.items)
      setBookings(bookingPage.items)
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Не удалось загрузить пользователей.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const statsByAccount = useMemo(() => {
    const map = new Map<string, { bookings: number; revenue: number }>()
    bookings.forEach((booking) => {
      const current = map.get(booking.accountId) ?? { bookings: 0, revenue: 0 }
      current.bookings += 1
      if (booking.status === 'completed') current.revenue += booking.total.amount
      map.set(booking.accountId, current)
    })
    return map
  }, [bookings])

  const counts = useMemo(
    () => ({
      all: accounts.length,
      admin: accounts.filter((account) => account.role === 'admin').length,
      guest: accounts.filter((account) => account.role === 'guest').length
    }),
    [accounts]
  )

  const filtered = useMemo(
    () => (roleFilter === 'all' ? accounts : accounts.filter((account) => account.role === roleFilter)),
    [accounts, roleFilter]
  )
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const pageStart = (currentPage - 1) * PAGE_SIZE
  const pageItems = filtered.slice(pageStart, pageStart + PAGE_SIZE)
  const pageEnd = Math.min(pageStart + PAGE_SIZE, filtered.length)

  useEffect(() => {
    if (page > pageCount) setPage(pageCount)
  }, [page, pageCount])

  async function handleRoleChange(account: AdminAccount, role: AccountRole) {
    if (account.id === currentAccountId) return
    setSavingId(account.id)
    setError('')
    setNotice('')
    try {
      const updated = await updateAdminAccountRole(account.id, role)
      setAccounts((current) => current.map((item) => (item.id === updated.id ? updated : item)))
      const updatedRole = roleOptions.find((role) => role.value === updated.role)?.label.toLowerCase() ?? updated.role
      setNotice(`Готово: @${updated.username} теперь ${updatedRole}. Права обновятся после повторного входа.`)
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Не удалось изменить роль.')
    } finally {
      setSavingId(null)
    }
  }


  return (
    <div className='space-y-4'>
      <h1 className='sr-only'>Пользователи</h1>
      {error && <InlineNotice tone='error' onClose={() => setError('')}>{error}</InlineNotice>}
      {notice && <InlineNotice tone='success' onClose={() => setNotice('')}>{notice}</InlineNotice>}

      <section className='rounded-xl border border-line bg-card'>
        <div className='flex flex-col gap-3 border-b border-line px-4 py-3 lg:flex-row lg:items-center lg:justify-between'>
          <div className='flex items-center justify-between gap-3'>
            <div className='flex flex-wrap items-baseline gap-x-2.5 gap-y-1'>
              <p className='text-2xl font-semibold leading-none tracking-[-0.04em] text-ink'>{counts.all}</p>
              <p className='text-xs text-muted'>аккаунтов</p>
              <span className='mx-1 hidden h-3 w-px bg-line sm:block' />
              <p className='text-[11px] text-muted'>
                {counts.admin} админов <span className='mx-1 text-line'>/</span>
                {counts.guest} гостей
              </p>
            </div>
            <button
              type='button'
              onClick={() => void load()}
              disabled={loading}
              title='Обновить'
              aria-label='Обновить'
              className='flex size-9 shrink-0 items-center justify-center rounded-lg border border-line bg-card text-ink transition-colors hover:border-ink/25 disabled:opacity-50 lg:hidden'
            >
              <RefreshCw aria-hidden='true' className={cn('size-4 text-muted', loading && 'animate-spin')} />
            </button>
          </div>

          <div className='flex flex-wrap items-center gap-2'>
            <div className='grid w-full grid-cols-3 gap-1 lg:flex lg:w-auto lg:flex-wrap' role='group' aria-label='Фильтр по роли'>
              {roleFilters.map((filter) => (
                <button
                  key={filter.value}
                  type='button'
                  onClick={() => { setRoleFilter(filter.value); setPage(1) }}
                  aria-pressed={roleFilter === filter.value}
                  className={cn(
                    'flex h-9 items-center justify-center rounded-lg px-1.5 text-xs font-medium transition-colors lg:px-3',
                    roleFilter === filter.value ? 'bg-ink text-white' : 'text-muted hover:bg-paper hover:text-ink'
                  )}
                >
                  {filter.label}
                </button>
              ))}
            </div>
            <button
              type='button'
              onClick={() => void load()}
              disabled={loading}
              title='Обновить'
              aria-label='Обновить'
              className='hidden h-9 items-center gap-1.5 rounded-lg border border-line bg-card px-3 text-xs font-medium text-ink transition-colors hover:border-ink/25 disabled:opacity-50 lg:flex'
            >
              <RefreshCw aria-hidden='true' className={cn('size-4 text-muted', loading && 'animate-spin')} />
              Обновить
            </button>
          </div>
        </div>

        {loading ? (
          <div className='p-4'><SkeletonRows rows={6} /></div>
        ) : filtered.length === 0 ? (
          <div className='p-4'>
            <EmptyState
              icon={<UsersRound aria-hidden='true' className='size-5' />}
              title='Пользователей нет'
              description={roleFilter === 'all' ? 'В системе пока нет аккаунтов.' : 'В этой роли пока нет аккаунтов.'}
              action={roleFilter !== 'all' ? (
                <button
                  type='button'
                  onClick={() => { setRoleFilter('all'); setPage(1) }}
                  className='inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-card px-3 text-xs font-medium text-ink transition-colors hover:border-ink/30 hover:bg-paper'
                >
                  <RotateCcw aria-hidden='true' className='size-3.5 text-muted' />
                  Показать всех
                </button>
              ) : undefined}
            />
          </div>
        ) : (
          <>
            <div className='hidden lg:block'>
              <table className='w-full table-fixed text-left'>
                <thead>
                  <tr className='border-b border-line bg-paper/45 text-[10px] uppercase tracking-[0.12em] text-muted'>
                    <th className='w-[27%] px-4 py-3 font-medium'>Пользователь</th>
                    <th className='w-[17%] px-3 py-3 font-medium'>Телефон</th>
                    <th className='w-[17%] px-3 py-3 font-medium'>Роль</th>
                    <th className='w-[9%] px-3 py-2.5 text-right font-medium'>Брони</th>
                    <th className='w-[15%] px-3 py-2.5 text-right font-medium'>Выручка</th>
                    <th className='w-[15%] px-4 py-2.5 text-right font-medium'>В системе</th>
                  </tr>
                </thead>
                <tbody className='divide-y divide-line/70'>
                  {pageItems.map((account) => {
                    const isSelf = account.id === currentAccountId
                    const stats = statsByAccount.get(account.id) ?? { bookings: 0, revenue: 0 }
                    return (
                      <tr key={account.id} tabIndex={0} onClick={() => navigate(`/admin/users/${account.id}`)} onKeyDown={(event) => { if (event.key === 'Enter') navigate(`/admin/users/${account.id}`) }} className='cursor-pointer transition-colors hover:bg-paper/45 focus-visible:bg-paper/50 focus-visible:outline-none'>
                        <td className='px-4 py-3'><AccountIdentity account={account} isSelf={isSelf} /></td>
                        <td className='truncate px-3 py-3 text-xs text-muted'>{account.profile.phone || '—'}</td>
                        <td className='px-3 py-3'><div onClick={(event) => event.stopPropagation()}><RoleMenu account={account} disabled={isSelf} saving={savingId === account.id} onChange={(role) => void handleRoleChange(account, role)} /></div></td>
                        <td className='px-3 py-3 text-right text-xs tabular-nums text-ink'>{stats.bookings}</td>
                        <td className='whitespace-nowrap px-3 py-3 text-right text-xs tabular-nums text-ink'>{money(stats.revenue)}</td>
                        <td className='whitespace-nowrap px-4 py-3 text-right text-[11px] text-muted'>{formatDate(account.createdAt)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div className='divide-y divide-line/70 lg:hidden'>
              {pageItems.map((account) => {
                const isSelf = account.id === currentAccountId
                const stats = statsByAccount.get(account.id) ?? { bookings: 0, revenue: 0 }
                return (
                  <div key={account.id} tabIndex={0} onClick={() => navigate(`/admin/users/${account.id}`)} onKeyDown={(event) => { if (event.key === 'Enter') navigate(`/admin/users/${account.id}`) }} className='cursor-pointer px-4 py-3.5 transition-colors hover:bg-paper/40 focus-visible:bg-paper/50 focus-visible:outline-none'>
                    <div className='flex items-start justify-between gap-3'>
                      <div className='min-w-0 flex-1'>
                        <AccountIdentity account={account} isSelf={isSelf} />
                        <p className='mt-2 pl-[48px] text-[11px] text-muted'>{account.profile.phone || 'Телефон не указан'}</p>
                      </div>
                      <div onClick={(event) => event.stopPropagation()}><RoleMenu account={account} disabled={isSelf} saving={savingId === account.id} onChange={(role) => void handleRoleChange(account, role)} /></div>
                    </div>
                    <div className='mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 pl-[48px] text-[11px] text-muted'>
                      <span>Брони: <b className='font-medium text-ink'>{stats.bookings}</b></span>
                      <span>Выручка: <b className='font-medium text-ink'>{money(stats.revenue)}</b></span>
                      <span>с {formatDate(account.createdAt)}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}

        {!loading && filtered.length > 0 && (
          <AdminPagination
            page={currentPage}
            pageCount={pageCount}
            pageStart={pageStart}
            pageEnd={pageEnd}
            total={filtered.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
            ariaLabel='Пагинация пользователей'
            className='border-t border-line'
          />
        )}
      </section>
    </div>
  )
}
