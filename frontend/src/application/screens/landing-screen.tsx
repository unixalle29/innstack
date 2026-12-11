import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, BedDouble, CalendarDays, Check, KeyRound, Menu, X } from 'lucide-react'
import { routes } from '@/application/core/config'
import { getAuthSession } from '@/application/modules/auth/api'
import { CookieBanner, SiteFooter } from '@/application/core/root'
import { Brand, Button } from '@/library/ui'

const navItems = [
  { href: '#how', label: 'Как это работает' },
  { href: '#inside', label: 'Что внутри' }
]

const steps = [
  {
    title: 'Войдите в аккаунт',
    text: 'Используйте данные, которые вы указали при регистрации, чтобы перейти к выбору отелей.'
  },
  {
    title: 'Выберите отель и номер',
    text: 'Посмотрите доступные отели, сравните категории номеров и выберите подходящие даты.'
  },
  {
    title: 'Подтвердите поездку',
    text: 'Проверьте детали бронирования и завершите оформление в одном окне.'
  }
]

const capabilities = [
  {
    icon: KeyRound,
    title: 'Отели',
    text: 'Города, расположение и доступные варианты размещения.'
  },
  {
    icon: BedDouble,
    title: 'Номера',
    text: 'Категории, вместимость и условия проживания.'
  },
  {
    icon: CalendarDays,
    title: 'Даты',
    text: 'Свободные даты и стоимость поездки без лишних переходов.'
  }
]

export function LandingScreen() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [isAuthenticated] = useState(() => Boolean(getAuthSession()))

  return (
    <>
      <a
        href='#main'
        className='sr-only z-50 rounded-md bg-ink px-5 py-3 text-sm text-card focus:not-sr-only focus:fixed focus:left-4 focus:top-4'
      >
        К содержанию
      </a>

      <header className='sticky top-0 z-40 border-b border-line/80 bg-paper'>
        <div className='container-page flex h-[4.75rem] items-center justify-between gap-6'>
          <Brand href='#top' />

          <nav className='hidden items-center gap-1 lg:flex' aria-label='Основная навигация'>
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className='rounded-md px-3 py-2 text-sm text-muted transition-colors hover:bg-ink/5 hover:text-ink'
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className='flex items-center gap-2'>
            {isAuthenticated ? (
              <Button asChild variant='primary' className='hidden sm:inline-flex'>
                <Link to={routes.dashboard.root}>
                  В кабинет
                  <ArrowUpRight aria-hidden='true' className='size-4' />
                </Link>
              </Button>
            ) : (
              <div className='hidden items-center gap-2 sm:flex'>
                <Button asChild variant='ghost' size='sm'>
                  <Link to={routes.login.root}>Войти</Link>
                </Button>
                <Button asChild variant='primary'>
                  <Link to={routes.register.root}>
                    Создать аккаунт
                    <ArrowUpRight aria-hidden='true' className='size-4' />
                  </Link>
                </Button>
              </div>
            )}
            <button
              type='button'
              className='flex size-11 items-center justify-center rounded-md border border-line text-ink lg:hidden'
              onClick={() => setMenuOpen((isOpen) => !isOpen)}
              aria-expanded={menuOpen}
              aria-controls='mobile-menu'
              aria-label={menuOpen ? 'Закрыть меню' : 'Открыть меню'}
            >
              {menuOpen ? <X aria-hidden='true' className='size-5' /> : <Menu aria-hidden='true' className='size-5' />}
            </button>
          </div>
        </div>

        <div
          id='mobile-menu'
          aria-hidden={!menuOpen}
          inert={!menuOpen}
          className={`grid overflow-hidden bg-paper transition-[grid-template-rows,opacity] duration-300 ease-out lg:hidden ${
            menuOpen ? 'grid-rows-[1fr] border-t border-line opacity-100' : 'grid-rows-[0fr] border-t-0 opacity-0'
          }`}
        >
          <div className='min-h-0'>
            <nav className='mx-auto flex max-w-[78rem] flex-col px-4 pb-5 pt-2' aria-label='Мобильная навигация'>
              {navItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className='flex items-center justify-between border-b border-line/70 py-4 text-lg font-medium tracking-[-0.03em]'
                >
                  {item.label}
                  <ArrowUpRight aria-hidden='true' className='size-4 text-muted' />
                </a>
              ))}
              <div className='mt-4 grid gap-2'>
                {isAuthenticated ? (
                  <Button asChild variant='primary' className='w-full'>
                    <Link to={routes.dashboard.root} onClick={() => setMenuOpen(false)}>
                      В кабинет
                      <ArrowUpRight aria-hidden='true' className='size-4' />
                    </Link>
                  </Button>
                ) : (
                  <>
                    <Button asChild variant='secondary' className='w-full'>
                      <Link to={routes.login.root} onClick={() => setMenuOpen(false)}>
                        Войти
                      </Link>
                    </Button>
                    <Button asChild variant='primary' className='w-full'>
                      <Link to={routes.register.root} onClick={() => setMenuOpen(false)}>
                        Создать аккаунт
                        <ArrowUpRight aria-hidden='true' className='size-4' />
                      </Link>
                    </Button>
                  </>
                )}
              </div>
            </nav>
          </div>
        </div>
      </header>

      <main id='main'>
        <section id='top' className='relative overflow-hidden border-b border-line/70'>
          <div className='hero-grid pointer-events-none absolute inset-0 opacity-50' />
          <div className='container-page relative grid gap-14 pb-14 pt-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-10 xl:pb-24 xl:pt-16'>
            <div>
              <h1 className='enter enter-delay-1 mt-6 text-[clamp(2.6rem,5.4vw,4.7rem)] font-medium leading-[0.94] tracking-[-0.06em]'>
                <span className='block'>Отели и номера</span>
                <span className='block'>для вашей</span>
                <span className='block text-accent'>поездки.</span>
              </h1>
              <p className='enter enter-delay-2 mt-7 max-w-[32rem] text-[1.05rem] leading-7 text-muted sm:text-lg'>
                InnStack помогает выбрать город, отель, номер и даты.{' '}
                {isAuthenticated
                  ? 'Продолжите поиск и управляйте поездками в личном кабинете.'
                  : 'Создайте аккаунт, чтобы посмотреть доступные варианты и оформить бронирование.'}
              </p>
              <div className='enter enter-delay-2 mt-9 grid max-w-[28rem] grid-cols-1 gap-3 sm:grid-cols-2'>
                <Button asChild variant='primary' className='w-full'>
                  <Link to={isAuthenticated ? routes.dashboard.root : routes.register.root}>
                    {isAuthenticated ? 'Открыть кабинет' : 'Создать аккаунт'}
                    <ArrowRight aria-hidden='true' className='size-4' />
                  </Link>
                </Button>
                <Button asChild variant='secondary' className='w-full'>
                  {isAuthenticated ? <a href='#how'>Как это работает</a> : <Link to={routes.login.root}>Войти</Link>}
                </Button>
              </div>
            </div>

            <div className='enter enter-delay-2 relative w-full xl:-mr-4 xl:justify-self-end'>
              <div
                className='absolute -right-3 -bottom-3 h-full w-full rounded-card bg-accent-soft'
                aria-hidden='true'
              />
              <div className='relative overflow-hidden rounded-card border border-line bg-card shadow-[0_30px_80px_rgb(25_21_36_/_0.12)]'>
                <div className='flex items-center gap-2 border-b border-line bg-paper px-3 py-2.5'>
                  <div className='flex gap-1.5' aria-hidden='true'>
                    <span className='size-1.5 rounded-full bg-ink/15' />
                    <span className='size-1.5 rounded-full bg-ink/15' />
                    <span className='size-1.5 rounded-full bg-ink/15' />
                  </div>
                  <span className='mx-auto rounded bg-white px-4 py-1 text-[0.58rem] font-medium tracking-[0.04em] text-muted'>
                    innstack
                  </span>
                  <span className='w-4' aria-hidden='true' />
                </div>
                <img
                  src='/images/interface-1.webp'
                  alt='Страница номера с бронированием InnStack'
                  width='1440'
                  height='1080'
                  className='aspect-[4/3] w-full object-cover'
                />
              </div>
            </div>
          </div>
        </section>

        <section id='how' className='border-b border-line py-14 sm:py-20'>
          <div className='container-page'>
            <div className='grid gap-7 lg:grid-cols-[0.8fr_1.2fr] lg:items-end'>
              <h2 className='max-w-[11ch] text-[clamp(2.25rem,4.4vw,4rem)] font-medium leading-[0.94] tracking-[-0.065em]'>
                Три шага до поездки.
              </h2>
              <p className='max-w-[32rem] text-base leading-7 text-muted lg:justify-self-end lg:pb-1'>
                В личном кабинете собраны отели, номера и даты. Выберите подходящий вариант и оформите бронирование без
                переключения между сервисами.
              </p>
            </div>

            <div className='mt-12 grid border-t border-line lg:grid-cols-3'>
              {steps.map((step, index) => (
                <article
                  key={step.title}
                  className={`py-8 lg:px-8 lg:py-8 ${
                    index !== steps.length - 1 ? 'border-b border-line lg:border-b-0 lg:border-r' : ''
                  } ${index === 0 ? 'lg:pl-0' : ''} ${index === steps.length - 1 ? 'lg:pr-0' : ''}`}
                >
                  <h3 className='text-[1.65rem] font-medium tracking-[-0.045em]'>{step.title}</h3>
                  <p className='mt-3 max-w-[20rem] text-sm leading-6 text-muted'>{step.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id='space' className='border-b border-line'>
          <div className='container-page py-14 sm:py-20'>
            <div className='grid overflow-hidden rounded-card border border-line bg-card lg:grid-cols-[1.06fr_0.94fr]'>
              <img
                src='/images/interface-2.webp'
                alt='Каталог номеров InnStack'
                width='1440'
                height='1080'
                loading='lazy'
                className='w-full object-contain'
              />
              <div className='flex flex-col justify-center p-6 sm:p-10 lg:p-14'>
                <h2 className='max-w-[12ch] text-[clamp(2.25rem,4.4vw,4rem)] font-medium leading-[0.94] tracking-[-0.065em]'>
                  Выбор отеля, номера и дат.
                </h2>
                <p className='mt-6 max-w-[28rem] text-base leading-7 text-muted'>
                  После входа открываются доступные отели, категории номеров и свободные даты. Сравните варианты и
                  оформите поездку без переключения между сайтами.
                </p>
                <ul className='mt-8 space-y-3 text-sm text-ink'>
                  {[
                    'Города и расположение отелей',
                    'Категории номеров и вместимость',
                    'Свободные даты и стоимость поездки'
                  ].map((item) => (
                    <li key={item} className='flex items-start gap-2.5'>
                      <span className='mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-sm bg-accent text-white'>
                        <Check aria-hidden='true' className='size-2.5' strokeWidth={3} />
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section id='inside' className='rounded-[2rem] bg-accent py-14 text-white sm:py-20'>
          <div className='container-page'>
            <div className='grid gap-12 lg:grid-cols-[0.78fr_1.22fr] lg:gap-16'>
              <div>
                <h2 className='max-w-[11ch] text-[clamp(2.25rem,4.4vw,4rem)] font-medium leading-[0.94] tracking-[-0.065em]'>
                  Всё для выбора поездки.
                </h2>
                <p className='mt-6 max-w-[24rem] text-base leading-7 text-white/70'>
                  Без каталогов в нескольких вкладках и поиска условий в переписке. Только то, что нужно для решения.
                </p>
                <Button asChild variant='secondary' className='mt-9 w-full sm:w-auto'>
                  <Link to={isAuthenticated ? routes.dashboard.root : routes.register.root}>
                    {isAuthenticated ? 'Перейти в кабинет' : 'Создать аккаунт'}
                    <ArrowRight aria-hidden='true' className='size-4' />
                  </Link>
                </Button>
              </div>

              <div>
                {capabilities.map((item) => {
                  const Icon = item.icon

                  return (
                    <div
                      key={item.title}
                      className='grid gap-4 border-t border-white/20 py-7 last:border-b sm:grid-cols-[2rem_1fr_1fr] sm:items-start sm:gap-6'
                    >
                      <span className='flex size-8 items-center justify-center rounded-md bg-white/10 text-white'>
                        <Icon aria-hidden='true' className='size-4' strokeWidth={1.8} />
                      </span>
                      <h3 className='text-[1.25rem] font-medium tracking-[-0.03em] text-white'>{item.title}</h3>
                      <p className='max-w-[22rem] text-sm leading-6 text-white/65'>{item.text}</p>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className='mt-12 grid gap-3 sm:grid-cols-2'>
              <img
                src='/images/interface-3.webp'
                alt='Оформление бронирования InnStack'
                width='1440'
                height='1080'
                loading='lazy'
                className='aspect-[4/3] w-full rounded-card border border-white/15 object-cover'
              />
              <img
                src='/images/interface-4.webp'
                alt='Страница отеля и список номеров InnStack'
                width='1440'
                height='1080'
                loading='lazy'
                className='aspect-[4/3] w-full rounded-card border border-white/15 object-cover'
              />
            </div>
          </div>
        </section>

        <section className='border-t border-line bg-paper-deep/35 py-14 sm:py-20'>
          <div className='container-page'>
            <div className='grid overflow-hidden rounded-card border border-line bg-card lg:grid-cols-[0.95fr_1.05fr]'>
              <div className='flex flex-col justify-center bg-accent p-8 text-white sm:p-12 lg:p-14'>
                <h2 className='max-w-[14ch] text-[clamp(2.3rem,4.4vw,3.9rem)] font-medium leading-[0.95] tracking-[-0.06em]'>
                  {isAuthenticated
                    ? 'Продолжите выбор отеля и номера.'
                    : 'Создайте аккаунт, чтобы выбрать отель и номер.'}
                </h2>
                <p className='mt-6 max-w-[24rem] text-base leading-7 text-white/70'>
                  {isAuthenticated
                    ? 'Ваш кабинет уже готов: отели, категории номеров и свободные даты — внутри.'
                    : 'После регистрации доступны отели, категории номеров и свободные даты для вашей поездки.'}
                </p>
                <Button asChild variant='secondary' className='mt-8 w-full sm:w-auto sm:min-w-[12rem]'>
                  <Link to={isAuthenticated ? routes.dashboard.root : routes.register.root}>
                    {isAuthenticated ? 'Открыть кабинет' : 'Создать аккаунт'}
                    <ArrowUpRight aria-hidden='true' className='size-4' />
                  </Link>
                </Button>
                {!isAuthenticated && (
                  <Link
                    to={routes.login.root}
                    className='mt-4 text-sm font-medium text-white/70 underline decoration-white/25 underline-offset-4 transition-colors hover:text-white'
                  >
                    Уже есть аккаунт? Войти
                  </Link>
                )}
              </div>
              <div className='border-t border-line lg:border-l lg:border-t-0'>
                <img
                  src='/images/interface-5.webp'
                  alt='Мои бронирования InnStack'
                  width='1440'
                  height='1080'
                  loading='lazy'
                  className='h-full w-full object-cover object-top'
                />
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
      <CookieBanner />
    </>
  )
}
