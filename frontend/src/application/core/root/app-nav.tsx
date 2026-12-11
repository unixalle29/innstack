import { useEffect, useLayoutEffect, useRef, useState } from 'react'

import { BedDouble, CalendarCheck, Heart, ShieldCheck, UserRound, type LucideIcon } from 'lucide-react'
import { NavLink } from 'react-router-dom'

import { routes } from '@/application/core/config'
import { getSessionRole } from '@/application/modules/auth/api'
import { cn } from '@/library/utils'

const navItems: Array<{ label: string; icon: LucideIcon; to?: string }> = [
  { label: 'Номера', icon: BedDouble, to: routes.rooms.root },
  { label: 'Бронирования', icon: CalendarCheck, to: routes.bookings.root },
  { label: 'Избранное', icon: Heart, to: routes.favorites.root },
  { label: 'Профиль', icon: UserRound, to: routes.profile.root }
]

const mobileNavScrollKey = 'innstack.mobileNavScroll'

export function AppNav({ mobile = false }: { mobile?: boolean }) {
  const navRef = useRef<HTMLElement>(null)
  const [role, setRole] = useState(getSessionRole)

  useEffect(() => {
    const update = () => setRole(getSessionRole())
    window.addEventListener('innstack:auth-changed', update)
    window.addEventListener('storage', update)
    return () => {
      window.removeEventListener('innstack:auth-changed', update)
      window.removeEventListener('storage', update)
    }
  }, [])

  useLayoutEffect(() => {
    if (!mobile || !navRef.current) {
      return
    }

    const scrollLeft = Number(sessionStorage.getItem(mobileNavScrollKey) ?? 0)
    navRef.current.scrollLeft = Number.isFinite(scrollLeft) ? scrollLeft : 0
  }, [mobile])

  function handleScroll(event: React.UIEvent<HTMLElement>) {
    if (mobile) {
      sessionStorage.setItem(mobileNavScrollKey, String(event.currentTarget.scrollLeft))
    }
  }

  const items = role === 'admin' ? [...navItems, { label: 'Админка', icon: ShieldCheck, to: routes.admin.root }] : navItems

  return (
    <nav
      ref={navRef}
      onScroll={handleScroll}
      className={cn('items-center gap-1', mobile ? 'flex overflow-x-auto pb-1 lg:hidden' : 'hidden lg:flex')}
      aria-label='Разделы кабинета'
    >
      {items.map((item) => {
        const Icon = item.icon
        const className = ({ isActive }: { isActive: boolean }) =>
          cn(
            'flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
            isActive ? 'bg-accent-soft text-accent-deep' : 'text-muted hover:bg-ink/5 hover:text-ink'
          )

        if (item.to) {
          return (
            <NavLink key={item.label} to={item.to} className={className}>
              <Icon aria-hidden='true' className='size-4' strokeWidth={1.8} />
              {item.label}
            </NavLink>
          )
        }

        return (
          <button
            key={item.label}
            type='button'
            className='flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-ink/5 hover:text-ink'
          >
            <Icon aria-hidden='true' className='size-4' strokeWidth={1.8} />
            {item.label}
          </button>
        )
      })}
    </nav>
  )
}
