import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

import { routes } from '@/application/core/config'
import { CookieBanner, SiteFooter } from '@/application/core/root'
import { Brand, Button } from '@/library/ui'

export function NotFoundScreen() {
  useEffect(() => {
    document.title = 'Страница не найдена — InnStack'
  }, [])

  return (
    <div className='min-h-svh bg-paper'>
      <header className='border-b border-line'>
        <div className='container-page flex h-[4.75rem] items-center justify-between gap-6'>
          <Brand />
          <Button asChild variant='primary' size='lg'>
            <Link to={routes.main.root}>
              <ArrowLeft aria-hidden='true' className='size-4' />
              На главную
            </Link>
          </Button>
        </div>
      </header>

      <main className='container-page grid min-h-[calc(100svh-4.75rem)] items-center gap-14 py-12 lg:grid-cols-[0.92fr_1.08fr] lg:gap-16'>
        <div>
          <p className='text-[clamp(7rem,15vw,13rem)] font-medium leading-[0.72] tracking-[-0.09em] text-accent'>404</p>
          <h1 className='mt-8 max-w-[10ch] text-[clamp(2.35rem,4.8vw,4.3rem)] font-medium leading-[0.94] tracking-[-0.065em]'>
            Такой страницы нет.
          </h1>
          <p className='mt-6 max-w-[28rem] text-base leading-7 text-muted'>
            Проверьте адрес или вернитесь на главную — там можно войти в аккаунт или создать новый.
          </p>
        </div>

        <div className='relative'>
          <div className='absolute -inset-3 rounded-card bg-accent-soft' aria-hidden='true' />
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
            <div className='relative'>
              <img
                src='/images/interface-1.webp'
                alt=''
                width='1448'
                height='1086'
                className='aspect-[4/3] w-full object-cover opacity-45'
              />
              <div className='absolute inset-0 bg-gradient-to-t from-paper via-paper/20 to-transparent' />
              <div className='absolute inset-x-4 bottom-4 rounded-lg border border-line bg-card p-4 shadow-[0_12px_30px_rgb(25_21_36_/_0.1)] sm:inset-x-5 sm:bottom-5'>
                <p className='text-sm font-semibold text-ink'>Такой страницы пока нет</p>
                <p className='mt-1 text-xs leading-5 text-muted'>Но главная уже работает.</p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
      <CookieBanner />
    </div>
  )
}
