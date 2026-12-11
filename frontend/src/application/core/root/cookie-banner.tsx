import { useEffect, useRef, useState } from 'react'
import { Cookie, X } from 'lucide-react'

import { Button } from '@/library/ui'

const storageKey = 'innstack-cookie-consent'

type Preferences = {
  necessary: true
  analytics: boolean
  marketing: boolean
}

const defaultPreferences: Preferences = {
  necessary: true,
  analytics: false,
  marketing: false
}

function readPreferences(): Preferences | null {
  try {
    const raw = localStorage.getItem(storageKey)

    if (!raw) {
      return null
    }

    if (raw === 'accepted') {
      return { necessary: true, analytics: true, marketing: true }
    }

    const parsed = JSON.parse(raw) as Partial<Preferences>

    if (parsed?.necessary) {
      return {
        necessary: true,
        analytics: Boolean(parsed.analytics),
        marketing: Boolean(parsed.marketing)
      }
    }

    return null
  } catch {
    return null
  }
}

function Switch({
  checked,
  disabled = false,
  label,
  onChange
}: {
  checked: boolean
  disabled?: boolean
  label: string
  onChange?: (checked: boolean) => void
}) {
  return (
    <label className='relative inline-flex cursor-pointer items-center'>
      <input
        type='checkbox'
        className='peer sr-only'
        checked={checked}
        disabled={disabled}
        aria-label={label}
        onChange={(event) => onChange?.(event.target.checked)}
      />
      <span className="relative h-6 w-11 rounded-full bg-line transition-colors after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow-sm after:transition-transform after:content-[''] peer-checked:bg-accent peer-checked:after:translate-x-5 peer-disabled:cursor-not-allowed peer-disabled:opacity-70 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent" />
    </label>
  )
}

export default function CookieBanner() {
  const [visible, setVisible] = useState(() => readPreferences() === null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [preferences, setPreferences] = useState<Preferences>(() => readPreferences() ?? defaultPreferences)
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    function openSettings() {
      setPreferences(readPreferences() ?? defaultPreferences)
      setSettingsOpen(true)
    }

    window.addEventListener('innstack:cookie-settings', openSettings)

    return () => window.removeEventListener('innstack:cookie-settings', openSettings)
  }, [])

  useEffect(() => {
    const dialog = dialogRef.current

    if (!dialog) {
      return
    }

    if (settingsOpen && !dialog.open) {
      dialog.showModal()
    }

    if (!settingsOpen && dialog.open) {
      dialog.close()
    }
  }, [settingsOpen])

  function save(nextPreferences: Preferences) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(nextPreferences))
    } catch {
      // Storage can be unavailable in private mode.
    }

    setPreferences(nextPreferences)
    setVisible(false)
    setSettingsOpen(false)
  }

  function acceptAll() {
    save({ necessary: true, analytics: true, marketing: true })
  }

  return (
    <>
      {visible && (
        <div className='fixed bottom-3 left-3 right-3 z-50 sm:right-auto sm:max-w-[32rem]'>
          <div className='rounded-2xl border border-line bg-card p-4 shadow-[0_18px_50px_rgb(25_21_36_/_0.16)]'>
            <div className='flex items-start gap-3'>
              <span className='flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-deep'>
                <Cookie aria-hidden='true' className='size-4' />
              </span>
              <div className='min-w-0 flex-1'>
                <p className='text-sm font-semibold text-ink'>Cookie и настройки</p>
                <p className='mt-1 text-xs leading-5 text-muted'>
                  Только необходимое для входа и работы сайта. Без сторонних трекеров.
                </p>
              </div>
              <button
                type='button'
                onClick={() => save({ necessary: true, analytics: false, marketing: false })}
                className='flex size-8 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-paper hover:text-ink'
                aria-label='Оставить только необходимые cookie'
              >
                <X aria-hidden='true' className='size-4' />
              </button>
            </div>
            <div className='mt-3 grid grid-cols-2 gap-2'>
              <Button variant='secondary' size='sm' onClick={() => setSettingsOpen(true)}>
                Настроить
              </Button>
              <Button variant='primary' size='sm' onClick={acceptAll}>
                Принять
              </Button>
            </div>
          </div>
        </div>
      )}

      <dialog
        ref={dialogRef}
        aria-labelledby='cookie-settings-title'
        onClose={() => setSettingsOpen(false)}
        onClick={(event) => {
          if (event.target === dialogRef.current) {
            setSettingsOpen(false)
          }
        }}
      >
        <div className='border-t-4 border-accent p-6 sm:p-8'>
          <div className='flex items-start justify-between gap-6'>
            <div>
              <h2 id='cookie-settings-title' className='text-[1.75rem] font-medium tracking-[-0.045em]'>
                Настройки cookie
              </h2>
              <p className='mt-2 text-sm leading-6 text-muted'>
                Выберите, какие данные можно использовать. Необходимые cookie нужны для входа и работы сайта.
              </p>
            </div>
            <button
              type='button'
              onClick={() => setSettingsOpen(false)}
              className='flex size-10 shrink-0 items-center justify-center rounded-md border border-line text-muted transition-colors hover:border-ink hover:text-ink'
              aria-label='Закрыть настройки cookie'
            >
              <X aria-hidden='true' className='size-4' />
            </button>
          </div>

          <div className='mt-7 divide-y divide-line border-y border-line'>
            <div className='flex items-start justify-between gap-6 py-5'>
              <div>
                <p className='text-sm font-semibold text-ink'>Необходимые</p>
                <p className='mt-1 text-xs leading-5 text-muted'>
                  Вход, сессия и сохранение выбранных настроек. Всегда включены.
                </p>
              </div>
              <Switch checked disabled label='Необходимые cookie' />
            </div>

            <div className='flex items-start justify-between gap-6 py-5'>
              <div>
                <p className='text-sm font-semibold text-ink'>Аналитика</p>
                <p className='mt-1 text-xs leading-5 text-muted'>Помогает понять, какими разделами пользуются чаще.</p>
              </div>
              <Switch
                checked={preferences.analytics}
                label='Аналитические cookie'
                onChange={(analytics) => setPreferences((current) => ({ ...current, analytics }))}
              />
            </div>

            <div className='flex items-start justify-between gap-6 py-5'>
              <div>
                <p className='text-sm font-semibold text-ink'>Маркетинг</p>
                <p className='mt-1 text-xs leading-5 text-muted'>Нужен, чтобы показывать актуальные предложения.</p>
              </div>
              <Switch
                checked={preferences.marketing}
                label='Маркетинговые cookie'
                onChange={(marketing) => setPreferences((current) => ({ ...current, marketing }))}
              />
            </div>
          </div>

          <div className='mt-6 grid gap-2 sm:grid-cols-2'>
            <Button
              variant='secondary'
              size='sm'
              className='h-11 min-h-11'
              onClick={() => save({ necessary: true, analytics: false, marketing: false })}
            >
              Только необходимые
            </Button>
            <Button variant='primary' size='sm' className='h-11 min-h-11' onClick={() => save(preferences)}>
              Сохранить настройки
            </Button>
          </div>

          <button
            type='button'
            onClick={acceptAll}
            className='mt-3 w-full text-center text-xs text-muted underline decoration-line underline-offset-4 transition-colors hover:text-ink'
          >
            Принять все cookie
          </button>
        </div>
      </dialog>
    </>
  )
}
