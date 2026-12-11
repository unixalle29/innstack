import { useEffect, useState, type ReactNode } from 'react'
import { ArrowUpRight, Building2, CalendarCheck, ChartNoAxesCombined, LogOut, ShieldCheck, UsersRound } from 'lucide-react'
import { Link, NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom'

import { routes } from '@/application/core/config'
import {
  clearAuthSession,
  getAccountName,
  getAuthSession,
  getSessionRole
} from '@/application/modules/auth/api'
import { SiteFooter } from '@/application/core/root'
import { Brand } from '@/library/ui'
import { cn } from '@/library/utils'

export function AdminGate({ children }: { children: ReactNode }) {
  const [role, setRole] = useState(getSessionRole)
  const session = getAuthSession()

  useEffect(() => {
    const update = () => setRole(getSessionRole())
    window.addEventListener('innstack:auth-changed', update)
    window.addEventListener('storage', update)
    return () => {
      window.removeEventListener('innstack:auth-changed', update)
      window.removeEventListener('storage', update)
    }
  }, [])

  if (!session) {
    return <Navigate to={routes.login.root} replace />
  }

  if (role !== 'admin') {
    return <AdminDenied username={session.account.username} />
  }

  return <>{children}</>
}

function AdminDenied({ username }: { username: string }) {
  const navigate = useNavigate()

  function switchAccount() {
    clearAuthSession()
    navigate(routes.login.root, { replace: true })
  }

  return (
    <div className='min-h-svh bg-paper px-4 py-5 sm:px-6'>
      <div className='mx-auto flex w-full max-w-[1320px] items-center justify-between'>
        <Brand />
        <Link to={routes.rooms.root} className='text-xs font-medium text-muted transition-colors hover:text-ink'>Вернуться в кабинет</Link>
      </div>
      <div className='mx-auto mt-16 w-full max-w-md rounded-[1.5rem] border border-line bg-card p-6 text-center shadow-[0_20px_60px_rgb(25_21_36_/_0.06)] sm:mt-24 sm:p-8'>
        <span className='mx-auto flex size-12 items-center justify-center rounded-2xl bg-accent-soft text-accent-deep'><ShieldCheck aria-hidden='true' className='size-6' /></span>
        <h1 className='mt-5 text-2xl font-medium tracking-[-0.05em] text-ink'>Нет доступа</h1>
        <p className='mt-2 text-sm leading-6 text-muted'>Аккаунт <span className='font-medium text-ink'>{username}</span> не является администратором. Если права только что выданы, войдите заново.</p>
        <div className='mt-6 flex flex-col gap-2 sm:flex-row'>
          <Link to={routes.rooms.root} className='btn btn-light h-11 flex-1 text-sm'>В кабинет</Link>
          <button type='button' onClick={switchAccount} className='btn btn-dark h-11 flex-1 text-sm'>Сменить аккаунт</button>
        </div>
      </div>
    </div>
  )
}

function AdminNavItem({ to, icon: Icon, label, compact = false }: { to: string; icon: typeof Building2; label: string; compact?: boolean }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cn(
          compact
            ? 'flex w-full min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-0.5 py-1.5 text-[9px] font-medium leading-3 transition-colors'
            : 'flex shrink-0 items-center gap-1.5 rounded-xl px-2 py-2 text-[13px] font-medium transition-colors sm:gap-2 sm:px-3 sm:text-sm',
          isActive ? 'bg-accent-soft text-accent-deep' : 'text-muted hover:bg-ink/5 hover:text-ink'
        )
      }
    >
      <Icon aria-hidden='true' className='size-4' strokeWidth={1.8} />
      <span className={compact ? 'w-full truncate text-center' : undefined}>{label}</span>
    </NavLink>
  )
}

export function AdminLayout() {
  const navigate = useNavigate()
  const session = getAuthSession()
  const accountName = session ? getAccountName(session.account) : 'Администратор'

  useEffect(() => {
    document.title = 'Админ-панель — InnStack'
  }, [])

  function logout() {
    clearAuthSession()
    navigate(routes.login.root)
  }

  return (
    <div className='flex min-h-svh flex-col bg-paper text-ink'>
      <header className='sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur-md'>
        <div className='mx-auto w-full max-w-[1320px] px-4 sm:px-6'>
          <div className='flex h-16 items-center justify-between gap-4'>
            <Brand href={routes.admin.root} />

            <div className='flex shrink-0 items-center gap-2'>
              <nav className='hidden items-center gap-1 lg:flex' aria-label='Разделы админ-панели'>
                <AdminNavItem to={routes.admin_hotels.root} icon={Building2} label='Отели' />
                <AdminNavItem to={routes.admin_bookings.root} icon={CalendarCheck} label='Бронирования' />
                <AdminNavItem to={routes.admin_analytics.root} icon={ChartNoAxesCombined} label='Статистика' />
                <AdminNavItem to={routes.admin_users.root} icon={UsersRound} label='Пользователи' />
              </nav>
              <span className='hidden h-4 w-px bg-line lg:block' />
              <Link to={routes.rooms.root} className='flex items-center gap-1 text-[11px] font-medium text-muted transition-colors hover:text-ink sm:text-xs'>
                На сайт <ArrowUpRight aria-hidden='true' className='size-3.5' />
              </Link>
              <span className='hidden h-4 w-px bg-line sm:block' />
              <span className='flex size-8 items-center justify-center rounded-lg bg-ink text-xs font-semibold text-white'>{accountName.slice(0, 1).toUpperCase()}</span>
              <span className='hidden min-w-0 leading-tight sm:block'>
                <span className='block max-w-32 truncate text-[13px] font-medium text-ink'>{accountName}</span>
                <span className='block text-[10px] text-muted'>@{session?.account.username}</span>
              </span>
              <button type='button' onClick={logout} className='flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-ink/5 hover:text-ink' aria-label='Выйти' title='Выйти'>
                <LogOut aria-hidden='true' className='size-4' />
              </button>
            </div>
          </div>

          <nav className='grid grid-cols-4 gap-0.5 pb-2 pt-0.5 lg:hidden' aria-label='Разделы админ-панели'>
            <AdminNavItem to={routes.admin_hotels.root} icon={Building2} label='Отели' compact />
            <AdminNavItem to={routes.admin_bookings.root} icon={CalendarCheck} label='Бронирования' compact />
            <AdminNavItem to={routes.admin_analytics.root} icon={ChartNoAxesCombined} label='Статистика' compact />
            <AdminNavItem to={routes.admin_users.root} icon={UsersRound} label='Пользователи' compact />
          </nav>
        </div>
      </header>

      <main className='mx-auto w-full max-w-[1320px] flex-1 px-4 py-6 sm:px-6 sm:py-8'>
        <Outlet />
      </main>

      <SiteFooter />
    </div>
  )
}
