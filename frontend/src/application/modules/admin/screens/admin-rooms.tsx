import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  ArrowUpRight,
  BedDouble,
  Building2,
  ImagePlus,
  Maximize2,
  Pencil,
  Plus,
  Search,
  Users
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'

import { routes } from '@/application/core/config'
import {
  createAdminRoom,
  loadAdminHotels,
  loadAdminRooms,
  updateAdminRoom,
  type AdminHotel,
  type AdminRoom,
  type AdminRoomInput,
  type RoomCategory
} from '@/application/modules/admin/api/admin.api'
import {
  AdminDrawer,
  EmptyState,
  Field,
  InlineNotice,
  PageHeader,
  SelectField,
  SkeletonRows,
  SubmitButton,
  TextArea
} from '@/application/modules/admin/ui/admin-ui'
import { MediaManager } from '@/application/modules/admin/ui/media-manager'
import { Button } from '@/library/ui'
import { cn } from '@/library/utils'

const categoryLabels: Record<string, string> = {
  standard: 'Стандарт',
  comfort: 'Комфорт',
  suite: 'Люкс',
  family: 'Семейный'
}

type RoomForm = {
  hotelId: string
  name: string
  description: string
  category: RoomCategory
  capacity: string
  area: string
  price: string
}

const emptyForm: RoomForm = {
  hotelId: '',
  name: '',
  description: '',
  category: 'standard',
  capacity: '2',
  area: '24',
  price: '5000'
}

function toForm(room: AdminRoom): RoomForm {
  return {
    hotelId: room.hotelId,
    name: room.details.name,
    description: room.details.description,
    category: room.specification.category as RoomCategory,
    capacity: String(room.specification.capacity),
    area: String(room.specification.area),
    price: String(room.price.amount)
  }
}

function toInput(form: RoomForm): AdminRoomInput {
  return {
    hotel_id: form.hotelId,
    details: { name: form.name.trim(), description: form.description.trim() },
    specification: {
      category: form.category,
      capacity: Number(form.capacity),
      area: Number(form.area)
    },
    price: { amount: Number(form.price) }
  }
}

export function AdminRooms() {
  const [hotels, setHotels] = useState<AdminHotel[]>([])
  const [rooms, setRooms] = useState<AdminRoom[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [query, setQuery] = useState('')
  const [hotelFilter, setHotelFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState<AdminRoom | null>(null)
  const [form, setForm] = useState<RoomForm>(emptyForm)
  const [tab, setTab] = useState<'data' | 'media'>('data')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [searchParams, setSearchParams] = useSearchParams()

  async function load() {
    setLoading(true)
    setError('')
    try {
      const [hotelPage, roomPage] = await Promise.all([loadAdminHotels(), loadAdminRooms()])
      setHotels(hotelPage.items)
      setRooms(roomPage.items)
      if (hotelPage.items.length === 1) {
        setForm((current) => (current.hotelId ? current : { ...current, hotelId: hotelPage.items[0].id }))
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Не удалось загрузить номера.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  useEffect(() => {
    const hotelFromUrl = searchParams.get('hotel')
    if (hotelFromUrl) {
      setHotelFilter(hotelFromUrl)
    }
    if (searchParams.get('create') === '1') {
      openCreate()
      const next = new URLSearchParams(searchParams)
      next.delete('create')
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, setSearchParams])

  const hotelNames = useMemo(() => new Map(hotels.map((hotel) => [hotel.id, hotel])), [hotels])

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return rooms.filter((room) => {
      if (hotelFilter !== 'all' && room.hotelId !== hotelFilter) return false
      if (categoryFilter !== 'all' && room.specification.category !== categoryFilter) return false
      if (!normalized) return true
      return [room.details.name, room.details.description, hotelNames.get(room.hotelId)?.details.name ?? '']
        .join(' ')
        .toLowerCase()
        .includes(normalized)
    })
  }, [categoryFilter, hotelFilter, hotelNames, query, rooms])

  function openCreate() {
    setEditing(null)
    setForm({ ...emptyForm, hotelId: hotelFilter !== 'all' ? hotelFilter : hotels[0]?.id ?? '' })
    setTab('data')
    setFormError('')
    setDrawerOpen(true)
  }

  function openEdit(room: AdminRoom) {
    setEditing(room)
    setForm(toForm(room))
    setTab('data')
    setFormError('')
    setDrawerOpen(true)
  }

  function closeDrawer() {
    if (saving) return
    setDrawerOpen(false)
    setEditing(null)
    setFormError('')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!form.hotelId) {
      setFormError('Выберите отель.')
      return
    }
    setSaving(true)
    setFormError('')
    try {
      const input = toInput(form)
      const saved = editing ? await updateAdminRoom(editing.id, input) : await createAdminRoom(input)
      setEditing(saved)
      setForm(toForm(saved))
      setNotice(editing ? 'Номер обновлён.' : 'Номер создан. Теперь можно добавить фотографии.')
      setTab(editing ? 'data' : 'media')
      await load()
    } catch (requestError) {
      setFormError(requestError instanceof Error ? requestError.message : 'Не удалось сохранить номер.')
    } finally {
      setSaving(false)
    }
  }

  const averagePrice = rooms.length ? Math.round(rooms.reduce((sum, room) => sum + room.price.amount, 0) / rooms.length) : 0
  const averageArea = rooms.length ? (rooms.reduce((sum, room) => sum + room.specification.area, 0) / rooms.length).toFixed(0) : '—'

  return (
    <div className='space-y-5'>
      <PageHeader
        eyebrow='Номерной фонд'
        title='Номера'
        description='Вместимость, площадь, категории и цены. Изменения сразу отражаются в каталоге и на страницах отелей.'
        actions={
          <Button variant='primary' size='sm' onClick={openCreate} disabled={hotels.length === 0}>
            <Plus aria-hidden='true' className='size-4' /> Добавить номер
          </Button>
        }
      />

      {error && <InlineNotice tone='error' onClose={() => setError('')}>{error}</InlineNotice>}
      {notice && <InlineNotice tone='success' onClose={() => setNotice('')}>{notice}</InlineNotice>}

      <div className='grid grid-cols-2 gap-3 lg:grid-cols-4'>
        <CompactStat icon={BedDouble} label='Номеров' value={String(rooms.length)} />
        <CompactStat icon={Building2} label='Отелей' value={String(hotels.length)} />
        <CompactStat icon={Users} label='Средняя цена' value={averagePrice ? `${averagePrice.toLocaleString('ru-RU')} ₽` : '—'} />
        <CompactStat icon={Maximize2} label='Средняя площадь' value={averageArea === '—' ? '—' : `${averageArea} м²`} />
      </div>

      <div className='flex flex-col gap-2 rounded-2xl border border-line bg-card p-2 sm:flex-row'>
        <label className='relative min-w-0 flex-1'>
          <Search aria-hidden='true' className='pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted' />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder='Поиск по номеру или отелю' className='field h-10 w-full pl-9' aria-label='Поиск номеров' />
        </label>
        <select value={hotelFilter} onChange={(event) => setHotelFilter(event.target.value)} className='field h-10 w-full sm:w-52' aria-label='Отель'>
          <option value='all'>Все отели</option>
          {hotels.map((hotel) => <option key={hotel.id} value={hotel.id}>{hotel.details.name}</option>)}
        </select>
        <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} className='field h-10 w-full sm:w-40' aria-label='Категория'>
          <option value='all'>Все категории</option>
          {Object.entries(categoryLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>

      {loading ? (
        <SkeletonRows rows={6} />
      ) : filtered.length === 0 ? (
        <EmptyState icon={<BedDouble aria-hidden='true' className='size-5' />} title='Номера не найдены' description={hotels.length === 0 ? 'Сначала добавьте отель, затем создайте для него номера.' : 'Измените фильтры или создайте новый номер.'} action={hotels.length === 0 ? <Button asChild size='sm'><Link to={routes.admin_hotels.root}>К отелям</Link></Button> : <Button size='sm' onClick={openCreate}><Plus aria-hidden='true' className='size-4' /> Добавить номер</Button>} />
      ) : (
        <>
          <div className='hidden overflow-hidden rounded-[1.3rem] border border-line bg-card lg:block'>
            <table className='w-full border-collapse text-left'>
              <thead>
                <tr className='border-b border-line bg-paper/50 text-[9px] uppercase tracking-[0.14em] text-muted'>
                  <th className='px-4 py-3 font-semibold'>Номер</th>
                  <th className='px-4 py-3 font-semibold'>Отель</th>
                  <th className='px-4 py-3 font-semibold'>Категория</th>
                  <th className='px-4 py-3 font-semibold'>Гости / площадь</th>
                  <th className='px-4 py-3 text-right font-semibold'>Цена</th>
                  <th className='px-4 py-3 text-right font-semibold'>Действия</th>
                </tr>
              </thead>
              <tbody className='divide-y divide-line/70'>
                {filtered.map((room) => (
                  <tr key={room.id} className='group transition-colors hover:bg-paper/40'>
                    <td className='px-4 py-3'>
                      <p className='max-w-[18rem] truncate text-sm font-medium text-ink'>{room.details.name}</p>
                      <p className='mt-0.5 line-clamp-1 max-w-[22rem] text-[10px] text-muted'>{room.details.description}</p>
                    </td>
                    <td className='px-4 py-3 text-xs text-muted'>{hotelNames.get(room.hotelId)?.details.name ?? '—'}</td>
                    <td className='px-4 py-3'><span className='rounded-full border border-line bg-paper px-2.5 py-1 text-[10px] font-medium text-muted'>{categoryLabels[room.specification.category] ?? room.specification.category}</span></td>
                    <td className='px-4 py-3 text-xs text-muted'>{room.specification.capacity} гост. · {room.specification.area} м²</td>
                    <td className='px-4 py-3 text-right text-sm font-semibold text-ink'>{room.price.amount.toLocaleString('ru-RU')} ₽</td>
                    <td className='px-4 py-3'>
                      <div className='flex justify-end gap-1.5'>
                        <button type='button' onClick={() => openEdit(room)} className='flex size-8 items-center justify-center rounded-lg border border-line text-muted transition-colors hover:border-accent hover:text-accent-deep' aria-label={`Редактировать ${room.details.name}`}><Pencil aria-hidden='true' className='size-3.5' /></button>
                        <Link to={`${routes.room.root}/${room.id}`} className='flex size-8 items-center justify-center rounded-lg border border-line text-muted transition-colors hover:text-ink' aria-label='Открыть на сайте'><ArrowUpRight aria-hidden='true' className='size-3.5' /></Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className='grid gap-2 sm:grid-cols-2 lg:hidden'>
            {filtered.map((room) => (
              <article key={room.id} className='rounded-2xl border border-line bg-card p-4'>
                <div className='flex items-start justify-between gap-2'>
                  <div className='min-w-0'>
                    <p className='text-[9px] uppercase tracking-[0.14em] text-accent-deep'>{categoryLabels[room.specification.category] ?? room.specification.category}</p>
                    <h2 className='mt-1 truncate text-base font-medium tracking-[-0.03em] text-ink'>{room.details.name}</h2>
                    <p className='mt-0.5 truncate text-[10px] text-muted'>{hotelNames.get(room.hotelId)?.details.name ?? '—'}</p>
                  </div>
                  <button type='button' onClick={() => openEdit(room)} className='flex size-8 shrink-0 items-center justify-center rounded-lg border border-line text-muted' aria-label='Редактировать'><Pencil aria-hidden='true' className='size-3.5' /></button>
                </div>
                <div className='mt-3 flex items-center justify-between border-t border-line pt-3 text-xs'><span className='text-muted'>{room.specification.capacity} гост. · {room.specification.area} м²</span><span className='font-semibold text-ink'>{room.price.amount.toLocaleString('ru-RU')} ₽</span></div>
              </article>
            ))}
          </div>
        </>
      )}

      <AdminDrawer
        open={drawerOpen}
        onClose={closeDrawer}
        title={editing ? editing.details.name : 'Новый номер'}
        description={editing ? 'Параметры номера и медиатека.' : 'Создайте номер внутри отеля и добавьте фотографии.'}
        size='lg'
        footer={
          tab === 'data' || !editing ? (
            <div className='flex flex-col-reverse gap-2 sm:flex-row sm:justify-end'>
              <Button variant='secondary' size='sm' onClick={closeDrawer} disabled={saving}>Отмена</Button>
              <SubmitButton form='room-form' size='sm' loading={saving}>{editing ? 'Сохранить изменения' : 'Создать номер'}</SubmitButton>
            </div>
          ) : (
            <div className='flex justify-end'><Button variant='dark' size='sm' onClick={closeDrawer}>Готово</Button></div>
          )
        }
      >
        {editing && (
          <div className='mb-5 grid grid-cols-2 rounded-xl border border-line bg-card p-1'>
            <button type='button' onClick={() => setTab('data')} className={cn('flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-colors', tab === 'data' ? 'bg-ink text-white' : 'text-muted hover:text-ink')}><Pencil aria-hidden='true' className='size-3.5' /> Данные</button>
            <button type='button' onClick={() => setTab('media')} className={cn('flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-colors', tab === 'media' ? 'bg-ink text-white' : 'text-muted hover:text-ink')}><ImagePlus aria-hidden='true' className='size-3.5' /> Фотографии</button>
          </div>
        )}

        {tab === 'media' && editing ? (
          <MediaManager targetType='room' targetId={editing.id} onChange={() => void load()} />
        ) : (
          <form id='room-form' className='space-y-4' onSubmit={handleSubmit}>
            {formError && <InlineNotice tone='error' onClose={() => setFormError('')}>{formError}</InlineNotice>}
            <SelectField label='Отель' value={form.hotelId} onChange={(event) => setForm({ ...form, hotelId: event.target.value })} disabled={Boolean(editing)} required>
              <option value=''>Выберите отель</option>
              {hotels.map((hotel) => <option key={hotel.id} value={hotel.id}>{hotel.details.name}</option>)}
            </SelectField>
            <Field label='Название номера' value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder='Люкс «Астор»' required />
            <TextArea label='Описание' value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder='Планировка, вид, детали.' required />
            <div className='grid gap-3 sm:grid-cols-2'>
              <SelectField label='Категория' value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value as RoomCategory })}>
                {Object.entries(categoryLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </SelectField>
              <Field label='Вместимость' type='number' min={1} max={20} value={form.capacity} onChange={(event) => setForm({ ...form, capacity: event.target.value })} required />
              <Field label='Площадь, м²' type='number' min={1} step='0.1' value={form.area} onChange={(event) => setForm({ ...form, area: event.target.value })} required />
              <Field label='Цена за ночь, ₽' type='number' min={0} value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} required />
            </div>
            {editing && <p className='rounded-xl bg-paper/70 px-3 py-2.5 text-[11px] leading-5 text-muted'>Отель у существующего номера изменить нельзя — создайте новый номер при необходимости.</p>}
          </form>
        )}
      </AdminDrawer>
    </div>
  )
}

function CompactStat({ icon: Icon, label, value }: { icon: typeof BedDouble; label: string; value: string }) {
  return (
    <div className='flex items-center gap-3 rounded-2xl border border-line bg-card px-3.5 py-3'>
      <span className='flex size-9 items-center justify-center rounded-xl bg-paper text-muted'><Icon aria-hidden='true' className='size-4' /></span>
      <div className='min-w-0'><p className='text-[9px] uppercase tracking-[0.14em] text-muted'>{label}</p><p className='mt-0.5 truncate text-lg font-semibold leading-none tracking-[-0.04em] text-ink'>{value}</p></div>
    </div>
  )
}
