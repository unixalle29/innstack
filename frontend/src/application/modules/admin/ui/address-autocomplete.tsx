import { useEffect, useRef, useState } from 'react'
import { Loader2, MapPin, Search } from 'lucide-react'

import {
  loadAdminAddressSuggestions,
  type AdminAddressSuggestion
} from '@/application/modules/admin/api/admin.api'
import { cn } from '@/library/utils'

export function AddressAutocomplete({ onSelect }: { onSelect: (suggestion: AdminAddressSuggestion) => void }) {
  const [query, setQuery] = useState('')
  const [suggestions, setSuggestions] = useState<AdminAddressSuggestion[]>([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [active, setActive] = useState(-1)
  const boxRef = useRef<HTMLDivElement>(null)
  const skipSearch = useRef(false)

  useEffect(() => {
    if (skipSearch.current) {
      skipSearch.current = false
      return
    }
    const value = query.trim()
    if (value.length < 2) {
      setSuggestions([])
      setOpen(false)
      setError('')
      setLoading(false)
      return
    }

    let current = true
    const timer = window.setTimeout(() => {
      setLoading(true)
      setError('')
      void loadAdminAddressSuggestions(value)
        .then((page) => {
          if (!current) return
          setSuggestions(page.items)
          setActive(page.items.length > 0 ? 0 : -1)
          setOpen(true)
        })
        .catch((requestError) => {
          if (!current) return
          setSuggestions([])
          setOpen(true)
          setError(requestError instanceof Error ? requestError.message : 'Не удалось найти адрес.')
        })
        .finally(() => {
          if (current) setLoading(false)
        })
    }, 250)

    return () => {
      current = false
      window.clearTimeout(timer)
    }
  }, [query])

  useEffect(() => {
    if (!open) return
    const handleClick = (event: MouseEvent) => {
      if (!boxRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [open])

  function select(suggestion: AdminAddressSuggestion) {
    skipSearch.current = true
    onSelect(suggestion)
    setQuery(suggestion.value)
    setSuggestions([])
    setOpen(false)
    setActive(-1)
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (!open) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive((value) => Math.min(value + 1, suggestions.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((value) => Math.max(value - 1, 0))
    } else if (event.key === 'Enter' && active >= 0) {
      const suggestion = suggestions[active]
      if (suggestion) {
        event.preventDefault()
        select(suggestion)
      }
    } else if (event.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div className='relative' ref={boxRef}>
      <label className='block min-w-0'>
        <span className='field-label'>Найти адрес</span>
        <div className='relative'>
          <Search aria-hidden='true' className='pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted/70' />
          <input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setOpen(true)
            }}
            onFocus={() => {
              if (suggestions.length > 0) setOpen(true)
            }}
            onKeyDown={handleKeyDown}
            placeholder='Начните вводить город, улицу или дом'
            autoComplete='off'
            role='combobox'
            aria-autocomplete='list'
            aria-expanded={open}
            aria-controls='hotel-address-suggestions'
            aria-activedescendant={active >= 0 ? `hotel-address-${active}` : undefined}
            className='field h-11 pl-9 pr-9'
          />
          {loading && <Loader2 aria-hidden='true' className='absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted' />}
        </div>
      </label>

      {open && query.trim().length >= 2 && (
        <div id='hotel-address-suggestions' role='listbox' className='admin-rise-in absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-lg border border-line bg-card shadow-[0_16px_40px_rgb(25_21_36_/_0.14)]'>
          {error ? (
            <p className='px-3 py-3 text-[11px] text-rose-600'>{error}</p>
          ) : loading && suggestions.length === 0 ? (
            <p className='flex items-center gap-2 px-3 py-3 text-[11px] text-muted'><Loader2 aria-hidden='true' className='size-3.5 animate-spin' /> Ищем адрес…</p>
          ) : suggestions.length === 0 ? (
            <p className='px-3 py-3 text-[11px] text-muted'>Ничего не найдено</p>
          ) : (
            suggestions.map((suggestion, index) => (
              <button
                key={`${suggestion.value}-${index}`}
                id={`hotel-address-${index}`}
                type='button'
                role='option'
                aria-selected={active === index}
                onMouseEnter={() => setActive(index)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => select(suggestion)}
                className={cn(
                  'flex w-full items-start gap-2 px-3 py-2.5 text-left transition-colors',
                  active === index ? 'bg-paper text-ink' : 'text-muted hover:bg-paper hover:text-ink'
                )}
              >
                <MapPin aria-hidden='true' className='mt-0.5 size-3.5 shrink-0 text-accent' />
                <span className='min-w-0 truncate text-xs'>{suggestion.value}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  )
}
