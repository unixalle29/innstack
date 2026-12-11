import type { ReactNode } from 'react'

import { Brand } from '@/library/ui'

import { AppNav } from './app-nav'
import { SiteFooter } from './site-footer'
import CookieBanner from './cookie-banner'

export function AppLayout({ children, fullBleed = false }: { children: ReactNode; fullBleed?: boolean }) {
  return (
    <div className='flex min-h-svh flex-col bg-paper'>
      <header className='sticky top-0 z-40 border-b border-line bg-paper'>
        <div className='mx-auto w-full max-w-[1280px] px-3 sm:px-5'>
          <div className='flex h-16 items-center justify-between gap-4'>
            <Brand />
            <AppNav />
          </div>
          <AppNav mobile />
        </div>
      </header>
      <main className={fullBleed ? 'w-full flex-1' : 'mx-auto w-full max-w-[1280px] flex-1 px-3 py-4 sm:px-5 sm:py-6'}>
        {children}
      </main>
      <SiteFooter />
      <CookieBanner />
    </div>
  )
}
