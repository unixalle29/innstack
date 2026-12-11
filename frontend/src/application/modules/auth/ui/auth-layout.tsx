import type { ReactNode } from 'react'
import { ArrowLeft, Check } from 'lucide-react'
import { Link } from 'react-router-dom'

import { routes } from '@/application/core/config'
import { CookieBanner, SiteFooter } from '@/application/core/root'
import { Brand, Button } from '@/library/ui'

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className='min-h-svh bg-paper'>
      <header className='border-b border-line'>
        <div className='container-page flex h-[4.75rem] items-center justify-between gap-6'>
          <Brand />
          <Button asChild variant='primary' size='sm'>
            <Link to={routes.main.root}>
              <ArrowLeft aria-hidden='true' className='size-4' />
              На главную
            </Link>
          </Button>
        </div>
      </header>

      <main className='container-page py-3 sm:py-6 lg:py-8'>
        <div className='grid overflow-hidden rounded-[2rem] border border-line bg-card lg:min-h-[calc(100svh-4.75rem-4rem)] lg:grid-cols-[1.06fr_0.94fr]'>
          <section className='relative hidden flex-col justify-between overflow-hidden bg-accent p-10 text-white lg:flex xl:p-12'>
            <div>
              <h1 className='max-w-[11ch] text-[clamp(2.7rem,4.3vw,4.3rem)] font-medium leading-[0.93] tracking-[-0.07em]'>
                Поездка начинается здесь.
              </h1>
              <p className='mt-6 max-w-[27rem] text-base leading-7 text-white/70'>
                Выберите отель, номер и даты в одном месте. InnStack сохранит детали поездки в личном кабинете.
              </p>
            </div>

            <div className='relative z-10 mt-10'>
              <ul className='grid gap-3 text-sm text-white/75'>
                {['Отели и расположение', 'Номера и вместимость', 'Свободные даты и стоимость'].map((item) => (
                  <li key={item} className='flex items-center gap-2.5'>
                    <span className='flex size-4 items-center justify-center rounded-sm bg-white/15 text-white'>
                      <Check aria-hidden='true' className='size-2.5' strokeWidth={3} />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
              <div className='mt-8 overflow-hidden rounded-card border border-white/15 bg-white/10 p-2'>
                <img
                  src='/images/interface-1.webp'
                  alt='Страница номера в InnStack'
                  width='1448'
                  height='1086'
                  className='h-44 w-full rounded-lg object-cover object-top'
                />
              </div>
            </div>

            <div
              className='pointer-events-none absolute -left-28 -top-28 size-80 rounded-full border border-white/10'
              aria-hidden='true'
            />
            <div
              className='pointer-events-none absolute -bottom-36 -right-20 size-96 rounded-full border border-white/10'
              aria-hidden='true'
            />
          </section>

          <section className='flex items-center justify-center p-3 sm:p-8 lg:p-9 xl:p-10'>
            <div className='w-full max-w-[30rem]'>{children}</div>
          </section>
        </div>
      </main>

      <SiteFooter />
      <CookieBanner />
    </div>
  )
}
