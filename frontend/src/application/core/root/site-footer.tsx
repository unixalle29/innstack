import { useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'

import { routes } from '@/application/core/config'
import { getAuthSession } from '@/application/modules/auth/api'
import { Brand } from '@/library/ui'

import LegalDialog, { type LegalKind } from './legal-dialog'

const navItems = [
  { href: '/#how', label: 'Как это работает' },
  { href: '/#inside', label: 'Что внутри' }
]

export function SiteFooter() {
  const [legal, setLegal] = useState<LegalKind | null>(null)
  const [isAuthenticated] = useState(() => Boolean(getAuthSession()))

  return (
    <>
      <footer className='rounded-t-[2rem] bg-[#0d0b11] text-white'>
        <div className='container-page py-12 sm:py-16'>
          <div className='grid gap-10 lg:grid-cols-[1.2fr_0.6fr_0.6fr] lg:gap-16'>
            <div>
              <Brand href='/' inverse />
              <p className='mt-5 max-w-[22rem] text-sm font-medium leading-6 text-white/75'>
                Сервис выбора отелей и номеров для поездок.
              </p>
            </div>

            <div>
              <p className='text-[0.68rem] font-semibold tracking-[0.14em] text-white/50 uppercase'>Навигация</p>
              <nav className='mt-4 flex flex-col items-start gap-2.5 text-sm' aria-label='Навигация в подвале'>
                {navItems.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    className='font-medium text-white/80 transition-colors hover:text-white'
                  >
                    {item.label}
                  </a>
                ))}
              </nav>
            </div>

            <div>
              <p className='text-[0.68rem] font-semibold tracking-[0.14em] text-white/50 uppercase'>Аккаунт</p>
              <div className='mt-4 flex flex-col items-start gap-2.5 text-sm'>
                {isAuthenticated ? (
                  <Link
                    to={routes.dashboard.root}
                    className='flex items-center gap-1.5 font-medium text-white/80 transition-colors hover:text-white'
                  >
                    Личный кабинет
                    <ArrowUpRight aria-hidden='true' className='size-3.5' />
                  </Link>
                ) : (
                  <>
                    <Link
                      to={routes.login.root}
                      className='font-medium text-white/80 transition-colors hover:text-white'
                    >
                      Войти
                    </Link>
                    <Link
                      to={routes.register.root}
                      className='flex items-center gap-1.5 font-medium text-white/80 transition-colors hover:text-white'
                    >
                      Регистрация
                      <ArrowUpRight aria-hidden='true' className='size-3.5' />
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className='mt-12 flex flex-col gap-5 border-t border-white/15 pt-6 text-[0.7rem] leading-5 lg:flex-row lg:items-start lg:justify-between'>
            <div className='max-w-[45rem]'>
              <p className='font-semibold text-white'>© 2026 InnStack. Все права защищены.</p>
              <p className='mt-1 font-medium text-white/65'>
                Информация на сайте не является публичной офертой. Условия бронирования согласуются при оформлении.
              </p>
            </div>
            <div className='flex flex-wrap gap-x-5 gap-y-2'>
              <button
                type='button'
                className='text-left text-white/65 underline decoration-white/25 underline-offset-4 transition-colors hover:text-white'
                onClick={() => setLegal('privacy')}
              >
                Политика обработки данных
              </button>
              <button
                type='button'
                className='text-left text-white/65 underline decoration-white/25 underline-offset-4 transition-colors hover:text-white'
                onClick={() => window.dispatchEvent(new Event('innstack:cookie-settings'))}
              >
                Настройки cookie
              </button>
            </div>
          </div>
        </div>
      </footer>

      <LegalDialog kind={legal} onDismiss={() => setLegal(null)} />
    </>
  )
}
