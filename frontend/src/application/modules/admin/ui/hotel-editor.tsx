import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Loader2, MapPin, Search, Star } from 'lucide-react'

import {
  createAdminHotel,
  createAdminRoom,
  loadAdminAddressSuggestions,
  updateAdminHotel,
  updateAdminRoom,
  type AdminAddressSuggestion,
  type AdminHotel,
  type AdminHotelInput,
  type AdminRoom,
  type AdminRoomInput,
  type PropertyType,
  type RoomCategory
} from '@/application/modules/admin/api/admin.api'
import { AdminDrawer, Field, InlineNotice, SubmitButton, TextArea } from '@/application/modules/admin/ui/admin-ui'
import { MediaManager } from '@/application/modules/admin/ui/media-manager'
import { Button } from '@/library/ui'
import { cn } from '@/library/utils'

export const propertyTypeLabels: Record<string, string> = {
  hotel: 'Отель',
  apartment: 'Апартаменты',
  guest_house: 'Гостевой дом'
}

export const roomCategoryLabels: Record<string, string> = {
  standard: 'Стандарт',
  comfort: 'Комфорт',
  suite: 'Люкс',
  family: 'Семейный'
}

const propertyTypeOptions: Array<{ value: PropertyType; label: string }> = [
  { value: 'hotel', label: 'Отель' },
  { value: 'apartment', label: 'Апартаменты' },
  { value: 'guest_house', label: 'Гостевой дом' }
]

type HotelForm = {
  name: string
  description: string
  city: string
  street: string
  building: string
  latitude: string
  longitude: string
  propertyType: PropertyType
  stars: string
}

const emptyHotelForm: HotelForm = {
  name: '',
  description: '',
  city: '',
  street: '',
  building: '',
  latitude: '',
  longitude: '',
  propertyType: 'hotel',
  stars: '5'
}

function hotelToForm(hotel: AdminHotel): HotelForm {
  return {
    name: hotel.details.name,
    description: hotel.details.description,
    city: hotel.address.city,
    street: hotel.address.street,
    building: hotel.address.building,
    latitude: String(hotel.address.latitude),
    longitude: String(hotel.address.longitude),
    propertyType: hotel.classification.propertyType as PropertyType,
    stars: String(hotel.classification.stars)
  }
}

function hotelToInput(form: HotelForm): AdminHotelInput {
  return {
    details: { name: form.name.trim(), description: form.description.trim() },
    address: {
      city: form.city.trim(),
      street: form.street.trim(),
      building: form.building.trim(),
      latitude: Number(form.latitude),
      longitude: Number(form.longitude)
    },
    classification: { property_type: form.propertyType, stars: Number(form.stars) }
  }
}

export function HotelEditor({
  open,
  hotel,
  onClose,
  onSaved,
  onMediaChange
}: {
  open: boolean
  hotel: AdminHotel | null
  onClose: () => void
  onSaved: (hotel: AdminHotel) => void
  onMediaChange?: () => void
}) {
  const [form, setForm] = useState<HotelForm>(emptyHotelForm)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [addressQuery, setAddressQuery] = useState('')
  const [addressSuggestions, setAddressSuggestions] = useState<AdminAddressSuggestion[]>([])
  const [addressOpen, setAddressOpen] = useState(false)
  const [addressLoading, setAddressLoading] = useState(false)
  const [addressError, setAddressError] = useState('')
  const [activeAddress, setActiveAddress] = useState(-1)
  const addressBoxRef = useRef<HTMLDivElement>(null)
  const skipAddressSearch = useRef(false)

  useEffect(() => {
    if (!open) return
    setForm(hotel ? hotelToForm(hotel) : emptyHotelForm)
    setError('')
    setNotice('')
    setAddressQuery('')
    setAddressSuggestions([])
    setAddressOpen(false)
    setAddressError('')
    setActiveAddress(-1)
    skipAddressSearch.current = false
  }, [open])

  useEffect(() => {
    if (!open) return
    if (skipAddressSearch.current) {
      skipAddressSearch.current = false
      return
    }

    const value = addressQuery.trim()
    if (value.length < 2) {
      setAddressSuggestions([])
      setAddressOpen(false)
      setAddressError('')
      setAddressLoading(false)
      return
    }

    let active = true
    const timer = window.setTimeout(() => {
      setAddressLoading(true)
      setAddressError('')
      void loadAdminAddressSuggestions(value)
        .then((page) => {
          if (!active) return
          setAddressSuggestions(page.items)
          setActiveAddress(page.items.length > 0 ? 0 : -1)
          setAddressOpen(true)
        })
        .catch((requestError) => {
          if (!active) return
          setAddressSuggestions([])
          setAddressOpen(true)
          setAddressError(requestError instanceof Error ? requestError.message : 'Не удалось найти адрес.')
        })
        .finally(() => {
          if (active) setAddressLoading(false)
        })
    }, 250)

    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [addressQuery, open])

  useEffect(() => {
    if (!addressOpen) return
    const handleClick = (event: MouseEvent) => {
      if (!addressBoxRef.current?.contains(event.target as Node)) setAddressOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [addressOpen])

  function applyAddressSuggestion(suggestion: AdminAddressSuggestion) {
    skipAddressSearch.current = true
    setForm((current) => ({
      ...current,
      city: suggestion.city ?? current.city,
      street: suggestion.street ?? '',
      building: suggestion.house ?? '',
      latitude: suggestion.latitude !== null ? String(suggestion.latitude) : current.latitude,
      longitude: suggestion.longitude !== null ? String(suggestion.longitude) : current.longitude
    }))
    setAddressQuery(suggestion.value)
    setAddressSuggestions([])
    setAddressOpen(false)
    setActiveAddress(-1)
  }

  function handleAddressKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (!addressOpen) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveAddress((current) => Math.min(current + 1, addressSuggestions.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveAddress((current) => Math.max(current - 1, 0))
    } else if (event.key === 'Enter' && activeAddress >= 0) {
      const suggestion = addressSuggestions[activeAddress]
      if (suggestion) {
        event.preventDefault()
        applyAddressSuggestion(suggestion)
      }
    } else if (event.key === 'Escape') {
      setAddressOpen(false)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!form.city.trim() || !form.street.trim() || !form.latitude.trim() || !form.longitude.trim()) {
      setError('Выберите адрес из подсказок — город, улица, дом и координаты заполнятся автоматически.')
      return
    }
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const input = hotelToInput(form)
      const saved = hotel ? await updateAdminHotel(hotel.id, input) : await createAdminHotel(input)
      onSaved(saved)
      setNotice(hotel ? 'Изменения сохранены.' : 'Отель создан.')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Не удалось сохранить отель.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AdminDrawer
      open={open}
      onClose={onClose}
      eyebrow='Отель'
      title={hotel ? hotel.details.name : 'Новый отель'}
      description={hotel ? 'Данные и фотографии отеля.' : 'Основные данные и адрес.'}
      size='lg'
      footer={
        <div className='flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between'>
          {hotel ? <p className='hidden text-[11px] text-muted sm:block'>Изменения сразу появятся на сайте.</p> : <span className='hidden sm:block' />}
          <div className='flex flex-col gap-2 sm:flex-row'>
            <Button type='button' variant='secondary' size='sm' className='rounded-md' onClick={onClose} disabled={saving}>Закрыть</Button>
            <SubmitButton form='hotel-editor-form' size='sm' className='rounded-md' loading={saving}>{hotel ? 'Сохранить' : 'Создать отель'}</SubmitButton>
          </div>
        </div>
      }
    >
      <div className='space-y-6'>
        {error && <InlineNotice tone='error' onClose={() => setError('')}>{error}</InlineNotice>}
        {notice && <InlineNotice tone='success' onClose={() => setNotice('')}>{notice}</InlineNotice>}

        <form id='hotel-editor-form' className='space-y-6' onSubmit={handleSubmit}>
          <section className='rounded-xl border border-line bg-card p-4 sm:p-5'>
            <div className='grid gap-6 lg:grid-cols-2'>
              <div className='space-y-4'>
                <SectionTitle title='Основное' hint='Название, описание и классификация' />
                <Field label='Название' value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder='Например, The St. Regis Moscow Nikolskaya' required />
                <TextArea label='Описание' value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder='Коротко о концепции, расположении и атмосфере отеля.' required />
                <div>
                  <span className='field-label'>Тип размещения</span>
                  <div className='grid grid-cols-3 rounded-lg border border-line bg-paper p-1'>
                    {propertyTypeOptions.map(({ value, label }) => (
                      <button
                        key={value}
                        type='button'
                        onClick={() => setForm({ ...form, propertyType: value })}
                        className={cn(
                          'h-9 rounded-md px-2 text-[11px] font-medium transition-colors',
                          form.propertyType === value ? 'bg-ink text-white shadow-sm' : 'text-muted hover:text-ink'
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className='field-label'>Звёздность</span>
                  <div className='flex h-11 items-center gap-1 rounded-lg border border-line bg-card px-2'>
                    {[1, 2, 3, 4, 5].map((value) => (
                      <button
                        key={value}
                        type='button'
                        onClick={() => setForm({ ...form, stars: String(value) })}
                        aria-label={`${value} звёзд`}
                        className='flex size-7 items-center justify-center rounded-md transition-colors hover:bg-paper'
                      >
                        <Star aria-hidden='true' className={cn('size-4', Number(form.stars) >= value ? 'fill-accent text-accent' : 'text-muted/35')} />
                      </button>
                    ))}
                    <span className='ml-auto pr-1 text-[11px] tabular-nums text-muted'>{form.stars} / 5</span>
                  </div>
                </div>
              </div>

              <div className='space-y-4'>
                <SectionTitle title='Адрес' hint='Где находится отель' />
                <div className='relative' ref={addressBoxRef}>
                  <label className='block min-w-0'>
                    <span className='field-label'>Найти адрес</span>
                    <div className='relative'>
                      <Search aria-hidden='true' className='pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted/70' />
                      <input
                        value={addressQuery}
                        onChange={(event) => {
                          setAddressQuery(event.target.value)
                          setAddressOpen(true)
                        }}
                        onFocus={() => {
                          if (addressSuggestions.length > 0) setAddressOpen(true)
                        }}
                        onKeyDown={handleAddressKeyDown}
                        placeholder='Начните вводить город, улицу или дом'
                        autoComplete='off'
                        role='combobox'
                        aria-autocomplete='list'
                        aria-expanded={addressOpen}
                        aria-controls='hotel-address-suggestions'
                        aria-activedescendant={activeAddress >= 0 ? `hotel-address-${activeAddress}` : undefined}
                        className='field h-11 pl-9 pr-9'
                      />
                      {addressLoading && <Loader2 aria-hidden='true' className='absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted' />}
                    </div>
                  </label>

                  {addressOpen && addressQuery.trim().length >= 2 && (
                    <div id='hotel-address-suggestions' role='listbox' className='admin-rise-in absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-lg border border-line bg-card shadow-[0_16px_40px_rgb(25_21_36_/_0.14)]'>
                      {addressError ? (
                        <p className='px-3 py-3 text-[11px] text-rose-600'>{addressError}</p>
                      ) : addressLoading && addressSuggestions.length === 0 ? (
                        <p className='flex items-center gap-2 px-3 py-3 text-[11px] text-muted'><Loader2 aria-hidden='true' className='size-3.5 animate-spin' /> Ищем адрес…</p>
                      ) : addressSuggestions.length === 0 ? (
                        <p className='px-3 py-3 text-[11px] text-muted'>Ничего не найдено</p>
                      ) : (
                        addressSuggestions.map((suggestion, index) => (
                          <button
                            key={`${suggestion.value}-${index}`}
                            id={`hotel-address-${index}`}
                            type='button'
                            role='option'
                            aria-selected={activeAddress === index}
                            onMouseEnter={() => setActiveAddress(index)}
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => applyAddressSuggestion(suggestion)}
                            className={cn(
                              'flex w-full items-start gap-2 px-3 py-2.5 text-left transition-colors',
                              activeAddress === index ? 'bg-paper text-ink' : 'text-muted hover:bg-paper hover:text-ink'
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
                <Field label='Город' value={form.city} placeholder='Заполнится из подсказок' disabled className='cursor-default bg-paper/60 text-muted' />
                <div className='grid grid-cols-[minmax(0,1fr)_90px] gap-3'>
                  <Field label='Улица' value={form.street} placeholder='Заполнится из подсказок' disabled className='cursor-default bg-paper/60 text-muted' />
                  <Field label='Дом' value={form.building} placeholder='—' disabled className='cursor-default bg-paper/60 text-muted' />
                </div>
                <div className='grid grid-cols-2 gap-3'>
                  <Field label='Широта' type='number' step='any' value={form.latitude} placeholder='—' disabled className='cursor-default bg-paper/60 text-muted' />
                  <Field label='Долгота' type='number' step='any' value={form.longitude} placeholder='—' disabled className='cursor-default bg-paper/60 text-muted' />
                </div>
                <p className='text-[10px] leading-5 text-muted'>Город, улица, дом и координаты заполняются только из выбранного адреса.</p>
              </div>
            </div>
          </section>

        </form>

        {hotel && (
          <section className='admin-rise-in rounded-xl border border-line bg-card p-4 sm:p-5'>
            <h3 className='mb-4 text-sm font-medium tracking-[-0.02em] text-ink'>Фотографии</h3>
            <MediaManager targetType='hotel' targetId={hotel.id} onChange={onMediaChange} />
          </section>
        )}
      </div>
    </AdminDrawer>
  )
}

type RoomForm = {
  name: string
  description: string
  category: RoomCategory
  capacity: string
  area: string
  price: string
}

const emptyRoomForm: RoomForm = {
  name: '',
  description: '',
  category: 'standard',
  capacity: '2',
  area: '24',
  price: '5000'
}

function roomToForm(room: AdminRoom): RoomForm {
  return {
    name: room.details.name,
    description: room.details.description,
    category: room.specification.category as RoomCategory,
    capacity: String(room.specification.capacity),
    area: String(room.specification.area),
    price: String(room.price.amount)
  }
}

function roomToInput(hotelId: string, form: RoomForm): AdminRoomInput {
  return {
    hotel_id: hotelId,
    details: { name: form.name.trim(), description: form.description.trim() },
    specification: {
      category: form.category,
      capacity: Number(form.capacity),
      area: Number(form.area)
    },
    price: { amount: Number(form.price) }
  }
}

export function RoomEditor({
  open,
  hotelId,
  hotelName,
  room,
  onClose,
  onSaved,
  onMediaChange
}: {
  open: boolean
  hotelId: string
  hotelName: string
  room: AdminRoom | null
  onClose: () => void
  onSaved: (room: AdminRoom) => void
  onMediaChange?: () => void
}) {
  const [form, setForm] = useState<RoomForm>(emptyRoomForm)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (!open) return
    setForm(room ? roomToForm(room) : emptyRoomForm)
    setError('')
    setNotice('')
  }, [open])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const input = roomToInput(hotelId, form)
      const saved = room ? await updateAdminRoom(room.id, input) : await createAdminRoom(input)
      onSaved(saved)
      setNotice(room ? 'Изменения сохранены.' : 'Номер создан.')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Не удалось сохранить номер.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AdminDrawer
      open={open}
      onClose={onClose}
      eyebrow={hotelName}
      title={room ? room.details.name : 'Новый номер'}
      description='Параметры и стоимость.'
      size='lg'
      footer={
        <div className='flex flex-col gap-2 sm:flex-row sm:justify-end'>
          <Button type='button' variant='secondary' size='sm' className='rounded-md' onClick={onClose} disabled={saving}>Закрыть</Button>
          <SubmitButton form='room-editor-form' size='sm' className='rounded-md' loading={saving}>{room ? 'Сохранить' : 'Создать номер'}</SubmitButton>
        </div>
      }
    >
      <div className='space-y-6'>
        {error && <InlineNotice tone='error' onClose={() => setError('')}>{error}</InlineNotice>}
        {notice && <InlineNotice tone='success' onClose={() => setNotice('')}>{notice}</InlineNotice>}

        <form id='room-editor-form' className='space-y-6' onSubmit={handleSubmit}>
          <section className='rounded-xl border border-line bg-card p-4 sm:p-5'>
            <div className='grid gap-6 lg:grid-cols-2'>
              <div className='space-y-4'>
                <SectionTitle title='Номер' hint='Название и описание для гостей' />
                <Field label='Название' value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder='Например, Делюкс с видом на город' required />
                <TextArea label='Описание' value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder='Что важно знать о номере: вид, мебель, особенности.' required />
              </div>

              <div className='space-y-4'>
                <SectionTitle title='Параметры' hint='Вместимость, площадь и цена' />
                <div>
                  <span className='field-label'>Категория</span>
                  <div className='grid grid-cols-4 rounded-lg border border-line bg-paper p-1'>
                    {(Object.entries(roomCategoryLabels) as Array<[RoomCategory, string]>).map(([value, label]) => (
                      <button
                        key={value}
                        type='button'
                        onClick={() => setForm({ ...form, category: value })}
                        className={cn(
                          'h-9 rounded-md px-1 text-[11px] font-medium transition-colors',
                          form.category === value ? 'bg-ink text-white shadow-sm' : 'text-muted hover:text-ink'
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className='grid gap-4 sm:grid-cols-3'>
                  <Field label='Гостей' type='number' min='1' max='12' value={form.capacity} onChange={(event) => setForm({ ...form, capacity: event.target.value })} required />
                  <Field label='Площадь, м²' type='number' min='1' value={form.area} onChange={(event) => setForm({ ...form, area: event.target.value })} required />
                  <Field label='Цена, ₽' type='number' min='0' step='100' value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} required />
                </div>
              </div>
            </div>
          </section>

          {room && (
            <section className='admin-rise-in rounded-xl border border-line bg-card p-4 sm:p-5'>
              <h3 className='mb-4 text-sm font-medium tracking-[-0.02em] text-ink'>Фотографии</h3>
              <MediaManager targetType='room' targetId={room.id} onChange={onMediaChange} />
            </section>
          )}
        </form>
      </div>
    </AdminDrawer>
  )
}

function SectionTitle({ title, hint }: { title: string; hint: string }) {
  return (
    <div>
      <h3 className='text-sm font-medium tracking-[-0.02em] text-ink'>{title}</h3>
      <p className='mt-0.5 text-[10px] leading-5 text-muted'>{hint}</p>
    </div>
  )
}
