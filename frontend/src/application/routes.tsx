import type { ReactNode } from 'react'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'

import { routes } from '@/application/core/config'
import { AdminAnalytics } from '@/application/modules/admin/screens/admin-analytics'
import { AdminBookings } from '@/application/modules/admin/screens/admin-bookings'
import { AdminGate, AdminLayout } from '@/application/modules/admin/layout/admin-layout'
import { AdminHotelEditorScreen } from '@/application/modules/admin/screens/admin-hotel-edit'
import { AdminHotelScreen } from '@/application/modules/admin/screens/admin-hotel'
import { AdminUserScreen } from '@/application/modules/admin/screens/admin-user'
import { AdminRoomEditorScreen } from '@/application/modules/admin/screens/admin-room-edit'
import { AdminHotels } from '@/application/modules/admin/screens/admin-hotels'
import { AdminUsers } from '@/application/modules/admin/screens/admin-users'
import { getAuthSession } from '@/application/modules/auth/api'
import { BookingCreateScreen, BookingsScreen } from '@/application/modules/bookings'
import { FavoritesProvider } from '@/application/modules/favorites'
import { LoginScreen, RegisterScreen } from '@/application/modules/auth'
import { HotelScreen, RoomScreen } from '@/application/modules/hotels'
import { FavoritesScreen } from '@/application/screens'
import { ProfileScreen } from '@/application/modules/profile'
import { AppScreen, LandingScreen, NotFoundScreen } from '@/application/screens'

function RequireAuth({ children }: { children: ReactNode }) {
  return getAuthSession() ? <>{children}</> : <Navigate to={routes.login.root} replace />
}

function GuestOnly({ children }: { children: ReactNode }) {
  return getAuthSession() ? <Navigate to={routes.dashboard.root} replace /> : <>{children}</>
}

const router = createBrowserRouter([
  {
    path: routes.main.path,
    element: <LandingScreen />
  },
  {
    path: routes.dashboard.path,
    element: (
      <RequireAuth>
        <Navigate to={routes.rooms.root} replace />
      </RequireAuth>
    )
  },
  {
    path: routes.rooms.path,
    element: (
      <RequireAuth>
        <AppScreen />
      </RequireAuth>
    )
  },
  {
    path: routes.hotel.path,
    element: (
      <RequireAuth>
        <HotelScreen />
      </RequireAuth>
    )
  },
  {
    path: routes.room.path,
    element: (
      <RequireAuth>
        <RoomScreen />
      </RequireAuth>
    )
  },
  {
    path: routes.booking_new.path,
    element: (
      <RequireAuth>
        <BookingCreateScreen />
      </RequireAuth>
    )
  },
  {
    path: routes.bookings.path,
    element: (
      <RequireAuth>
        <BookingsScreen />
      </RequireAuth>
    )
  },
  {
    path: routes.favorites.path,
    element: (
      <RequireAuth>
        <FavoritesScreen />
      </RequireAuth>
    )
  },
  {
    path: routes.profile.path,
    element: (
      <RequireAuth>
        <ProfileScreen />
      </RequireAuth>
    )
  },
  {
    path: routes.login.path,
    element: (
      <GuestOnly>
        <LoginScreen />
      </GuestOnly>
    )
  },
  {
    path: routes.register.path,
    element: (
      <GuestOnly>
        <RegisterScreen />
      </GuestOnly>
    )
  },
  {
    path: routes.admin.path,
    element: (
      <AdminGate>
        <AdminLayout />
      </AdminGate>
    ),
    children: [
      { index: true, element: <Navigate to={routes.admin_users.root} replace /> },
      { path: 'users', element: <AdminUsers /> },
      { path: 'users/:accountId', element: <AdminUserScreen /> },
      { path: 'hotels', element: <AdminHotels /> },
      { path: 'hotels/new', element: <AdminHotelEditorScreen /> },
      { path: 'hotels/:hotelId', element: <AdminHotelScreen /> },
      { path: 'hotels/:hotelId/edit', element: <AdminHotelEditorScreen /> },
      { path: 'hotels/:hotelId/rooms/new', element: <AdminRoomEditorScreen /> },
      { path: 'hotels/:hotelId/rooms/:roomId/edit', element: <AdminRoomEditorScreen /> },
      { path: 'bookings', element: <AdminBookings /> },
      { path: 'analytics', element: <AdminAnalytics /> }
    ]
  },
  {
    path: routes.not_found.path,
    element: <NotFoundScreen />
  },
  {
    path: '*',
    element: <Navigate to={routes.not_found.root} replace />
  }
])

export function AppRouter() {
  return (
    <FavoritesProvider>
      <RouterProvider router={router} />
    </FavoritesProvider>
  )
}
