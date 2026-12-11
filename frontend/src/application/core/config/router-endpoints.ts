export const routes = {
  main: {
    root: '/',
    path: '/',
    label: 'Главная'
  },
  login: {
    root: '/login',
    path: '/login',
    label: 'Вход'
  },
  register: {
    root: '/register',
    path: '/register',
    label: 'Регистрация'
  },
  dashboard: {
    root: '/dashboard',
    path: '/dashboard',
    label: 'Кабинет'
  },
  rooms: {
    root: '/rooms',
    path: '/rooms',
    label: 'Номера'
  },
  hotel: {
    root: '/hotels',
    path: '/hotels/:hotelId',
    label: 'Отель'
  },
  room: {
    root: '/rooms',
    path: '/rooms/:roomId',
    label: 'Номер'
  },
  profile: {
    root: '/profile',
    path: '/profile',
    label: 'Профиль'
  },
  bookings: {
    root: '/bookings',
    path: '/bookings',
    label: 'Бронирования'
  },
  booking_new: {
    root: '/bookings/new',
    path: '/bookings/new',
    label: 'Оформление брони'
  },
  favorites: {
    root: '/favorites',
    path: '/favorites',
    label: 'Избранное'
  },
  admin: {
    root: '/admin',
    path: '/admin',
    label: 'Админ-панель'
  },
  admin_hotels: {
    root: '/admin/hotels',
    path: '/admin/hotels',
    label: 'Отели'
  },
  admin_rooms: {
    root: '/admin/rooms',
    path: '/admin/rooms',
    label: 'Номера'
  },
  admin_bookings: {
    root: '/admin/bookings',
    path: '/admin/bookings',
    label: 'Брони'
  },
  admin_analytics: {
    root: '/admin/analytics',
    path: '/admin/analytics',
    label: 'Статистика'
  },
  admin_users: {
    root: '/admin/users',
    path: '/admin/users',
    label: 'Пользователи'
  },
  admin_reports: {
    root: '/admin/reports',
    path: '/admin/reports',
    label: 'Отчёты'
  },
  not_found: {
    root: '/404',
    path: '/404',
    label: 'Не найдено'
  }
} as const
