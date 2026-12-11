import { useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft, Check, Star } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { routes } from '@/application/core/config'
import {
  createAdminHotel,
  loadAdminHotels,
  updateAdminHotel,
  type AdminAddressSuggestion,
  type AdminHotel,
  type AdminHotelInput,
  type PropertyType
} from '@/application/modules/admin/api/admin.api'
import { AddressAutocomplete } from '@/application/modules/admin/ui/address-autocomplete'
import { EmptyState, Field, InlineNotice, SkeletonRows, SubmitButton, TextArea } from '@/application/modules/admin/ui/admin-ui'
import { propertyTypeOptions } from '@/application/modules/admin/ui/hotel-constants'
import { MediaManager } from '@/application/modules/admin/ui/media-manager'
import { Button } from '@/library/ui'
import { cn } from '@/library/utils'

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

function toForm(hotel: AdminHotel): HotelForm {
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

function toInput(form: HotelForm): AdminHotelInput {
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

export function AdminHotelEditorScreen() {
  const { hotelId } = useParams()
  const navigate = useNavigate()
  const editing = Boolean(hotelId)
  const [hotel, setHotel] = useState<AdminHotel | null>(null)
  const [form, setForm] = useState<HotelForm>(emptyHotelForm)
  const [loading, setLoading] = useState(editing)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (!hotelId) {
      setLoading(false)
      return
    }
    setLoading(true)
    void loadAdminHotels()
      .then((page) => {
        const found = page.items.find((item) => item.id === hotelId) ?? null
        setHotel(found)
        setForm(found ? toForm(found) : emptyHotelForm)
        if (!found) setError('Отель не найден.')
      })
      .catch((requestError) => setError(requestError instanceof Error ? requestError.message : 'Не удалось загрузить отель.'))
      .finally(() => setLoading(false))
  }, [hotelId])

  useEffect(() => {
    document.title = editing ? 'Редактирование отеля — InnStack' : 'Новый отель — InnStack'
  }, [editing])

  function applyAddress(suggestion: AdminAddressSuggestion) {
    setForm((current) => ({
      ...current,
      city: suggestion.city ?? current.city,
      street: suggestion.street ?? '',
      building: suggestion.house ?? '',
      latitude: suggestion.latitude !== null ? String(suggestion.latitude) : current.latitude,
      longitude: suggestion.longitude !== null ? String(suggestion.longitude) : current.longitude
    }))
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
      const input = toInput(form)
      const saved = editing && hotel ? await updateAdminHotel(hotel.id, input) : await createAdminHotel(input)
      if (editing) {
        setHotel(saved)
        setForm(toForm(saved))
        setNotice('Изменения сохранены.')
      } else {
        navigate(`/admin/hotels/${saved.id}/edit`, { replace: true })
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Не удалось сохранить отель.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className='mx-auto w-full max-w-[1120px]'><SkeletonRows rows={5} /></div>

  if (editing && !hotel) {
    return (
      <div className='mx-auto w-full max-w-[1120px] space-y-4'>
        <Link to={routes.admin_hotels.root} className='inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink'><ArrowLeft className='size-3.5' /> Все отели</Link>
        {error && <InlineNotice tone='error'>{error}</InlineNotice>}
        <EmptyState icon={<Star className='size-5' />} title='Отель не найден' description='Вернитесь к списку и выберите другой отель.' action={<Button asChild size='sm'><Link to={routes.admin_hotels.root}>К отелям</Link></Button>} />
      </div>
    )
  }

  const cancelTo = editing && hotel ? `/admin/hotels/${hotel.id}` : routes.admin_hotels.root

  return (
    <div className='mx-auto w-full max-w-[1120px] space-y-5 pb-28 sm:pb-4'>
      <Link to={cancelTo} className='inline-flex items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-ink'>
        <ArrowLeft aria-hidden='true' className='size-3.5' /> {editing ? 'К отелю' : 'К отелям'}
      </Link>

      <header className='flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between'>
        <div className='min-w-0'>
          <p className='text-[10px] font-semibold uppercase tracking-[0.18em] text-accent-deep'>{editing ? 'Редактирование отеля' : 'Новый объект'}</p>
          <h1 className='mt-2 text-[clamp(2rem,3.4vw,3rem)] font-medium leading-[0.98] tracking-[-0.06em] text-ink'>{editing && hotel ? hotel.details.name : 'Новый отель'}</h1>
          <p className='mt-2 text-xs leading-5 text-muted'>Основные данные, адрес и фотографии — на одной странице.</p>
        </div>
        <div className='hidden shrink-0 items-center gap-2 sm:flex'>
          <Button asChild variant='secondary' size='sm' className='rounded-lg'><Link to={cancelTo}>Отмена</Link></Button>
          <SubmitButton form='hotel-page-form' size='sm' className='rounded-lg' loading={saving}>Сохранить</SubmitButton>
        </div>
      </header>

      {error && <InlineNotice tone='error' onClose={() => setError('')}>{error}</InlineNotice>}
      {notice && <InlineNotice tone='success' onClose={() => setNotice('')}>{notice}</InlineNotice>}

      <form id='hotel-page-form' className='space-y-4' onSubmit={handleSubmit}>
        <div className='grid gap-4 lg:grid-cols-2'>
          <section className='rounded-xl border border-line bg-card p-4 sm:p-5'>
            <div className='mb-4'>
              <h2 className='text-base font-medium tracking-[-0.03em] text-ink'>Основное</h2>
              <p className='mt-1 text-[11px] text-muted'>Название, описание и классификация</p>
            </div>
            <div className='space-y-4'>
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
                      className={cn('h-9 rounded-lg px-2 text-[11px] font-medium transition-colors', form.propertyType === value ? 'bg-ink text-white shadow-sm' : 'text-muted hover:text-ink')}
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
                    <button key={value} type='button' onClick={() => setForm({ ...form, stars: String(value) })} aria-label={`${value} звёзд`} className='flex size-7 items-center justify-center rounded-lg transition-colors hover:bg-paper'>
                      <Star aria-hidden='true' className={cn('size-4', Number(form.stars) >= value ? 'fill-accent text-accent' : 'text-muted/35')} />
                    </button>
                  ))}
                  <span className='ml-auto pr-1 text-[11px] tabular-nums text-muted'>{form.stars} / 5</span>
                </div>
              </div>
            </div>
          </section>

          <section className='rounded-xl border border-line bg-card p-4 sm:p-5'>
            <div className='mb-4'>
              <h2 className='text-base font-medium tracking-[-0.03em] text-ink'>Адрес</h2>
              <p className='mt-1 text-[11px] text-muted'>Выберите адрес из подсказок</p>
            </div>
            <div className='space-y-4'>
              <AddressAutocomplete onSelect={applyAddress} />
              <Field label='Город' value={form.city} placeholder='Заполнится из подсказок' disabled className='cursor-default bg-paper/60 text-muted' />
              <div className='grid grid-cols-[minmax(0,1fr)_90px] gap-3'>
                <Field label='Улица' value={form.street} placeholder='Заполнится из подсказок' disabled className='cursor-default bg-paper/60 text-muted' />
                <Field label='Дом' value={form.building} placeholder='—' disabled className='cursor-default bg-paper/60 text-muted' />
              </div>
              <div className='grid grid-cols-2 gap-3'>
                <Field label='Широта' type='number' step='any' value={form.latitude} placeholder='—' disabled className='cursor-default bg-paper/60 text-muted' />
                <Field label='Долгота' type='number' step='any' value={form.longitude} placeholder='—' disabled className='cursor-default bg-paper/60 text-muted' />
              </div>
              <p className='flex items-start gap-2 text-[10px] leading-5 text-muted'><Check className='mt-0.5 size-3.5 shrink-0 text-accent' /> Город, улица, дом и координаты заполняются только из выбранного адреса.</p>
            </div>
          </section>
        </div>

        {editing && hotel && (
          <section className='rounded-xl border border-line bg-card p-4 sm:p-5'>
            <div className='mb-4'>
              <h2 className='text-base font-medium tracking-[-0.03em] text-ink'>Фотографии</h2>
              <p className='mt-1 text-[11px] text-muted'>Обложка и галерея отеля</p>
            </div>
            <MediaManager targetType='hotel' targetId={hotel.id} />
          </section>
        )}
      </form>

      <div className='sticky bottom-2 z-20 flex gap-2 rounded-xl border border-line bg-card/95 p-2.5 shadow-[0_12px_32px_rgb(25_21_36_/_0.08)] backdrop-blur sm:hidden'>
        <Button asChild variant='secondary' size='sm' className='h-11 flex-1 rounded-lg'><Link to={cancelTo}>Отмена</Link></Button>
        <SubmitButton form='hotel-page-form' size='sm' className='h-11 flex-1 rounded-lg' loading={saving}>Сохранить</SubmitButton>
      </div>
    </div>
  )
}
