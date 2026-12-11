import type { PropertyType } from '@/application/modules/admin/api/admin.api'

export const propertyTypeLabels: Record<string, string> = {
  hotel: 'Отель',
  apartment: 'Апартаменты',
  guest_house: 'Гостевой дом'
}

export const propertyTypeOptions: Array<{ value: PropertyType; label: string }> = [
  { value: 'hotel', label: 'Отель' },
  { value: 'apartment', label: 'Апартаменты' },
  { value: 'guest_house', label: 'Гостевой дом' }
]

export const roomCategoryLabels: Record<string, string> = {
  standard: 'Стандарт',
  comfort: 'Комфорт',
  suite: 'Люкс',
  family: 'Семейный'
}
