import { useEffect, useState, type FormEvent } from 'react'
import { Cake, LogOut, UserRound } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import { routes } from '@/application/core/config'
import { AppLayout, StatePanel } from '@/application/core/root'
import {
  clearAuthSession,
  getAuthSession,
  getCurrentAccount,
  updateAccountPassword,
  updateAccountProfile,
  updateStoredAccount,
  type AuthAccount
} from '@/application/modules/auth/api'
import { AuthError, AuthField, PasswordField, PhoneField } from '@/application/modules/auth/ui'
import { Button } from '@/library/ui'

type FormState = 'idle' | 'saving' | 'saved' | 'error'

function formatDate(value?: string) {
  if (!value) {
    return '—'
  }

  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(new Date(value))
}

function SuccessMessage({ children }: { children: React.ReactNode }) {
  return (
    <p className='rounded-lg border border-[#397b51]/20 bg-[#e8f4eb] px-3.5 py-3 text-xs leading-5 text-[#2f6542]'>
      {children}
    </p>
  )
}

export function ProfileScreen() {
  const navigate = useNavigate()
  const [account, setAccount] = useState<AuthAccount | null>(null)
  const [loading, setLoading] = useState(true)
  const [accountError, setAccountError] = useState('')
  const [profileState, setProfileState] = useState<FormState>('idle')
  const [profileMessage, setProfileMessage] = useState('')
  const [passwordState, setPasswordState] = useState<FormState>('idle')
  const [passwordMessage, setPasswordMessage] = useState('')

  useEffect(() => {
    const session = getAuthSession()

    if (!session) {
      navigate(routes.login.root, { replace: true })
      return
    }

    getCurrentAccount()
      .then(setAccount)
      .catch((error) => {
        setAccountError(error instanceof Error ? error.message : 'Не удалось загрузить профиль.')
      })
      .finally(() => setLoading(false))
  }, [navigate])

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setProfileState('saving')
    setProfileMessage('')

    const data = new FormData(event.currentTarget)

    try {
      const updated = await updateAccountProfile({
        last_name: String(data.get('lastName') ?? '').trim(),
        first_name: String(data.get('firstName') ?? '').trim(),
        middle_name: String(data.get('middleName') ?? '').trim(),
        phone: String(data.get('phone') ?? '').trim(),
        age: Number(data.get('age'))
      })

      setAccount(updated)
      updateStoredAccount(updated)
      setProfileState('saved')
      setProfileMessage('Личные данные обновлены.')
    } catch (error) {
      setProfileState('error')
      setProfileMessage(error instanceof Error ? error.message : 'Не удалось сохранить данные.')
    }
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPasswordState('saving')
    setPasswordMessage('')

    const form = event.currentTarget
    const data = new FormData(form)
    const currentPassword = String(data.get('currentPassword') ?? '')
    const newPassword = String(data.get('newPassword') ?? '')
    const confirmation = String(data.get('confirmation') ?? '')

    if (newPassword !== confirmation) {
      setPasswordState('error')
      setPasswordMessage('Новый пароль и повтор не совпадают.')
      return
    }

    try {
      await updateAccountPassword(currentPassword, newPassword)
      form.reset()
      setPasswordState('saved')
      setPasswordMessage('Пароль обновлён.')
    } catch (error) {
      setPasswordState('error')
      setPasswordMessage(error instanceof Error ? error.message : 'Не удалось изменить пароль.')
    }
  }

  function logout() {
    clearAuthSession()
    navigate(routes.main.root)
  }

  if (loading) {
    return (
      <AppLayout>
        <StatePanel variant='loading' title='Загружаем профиль' description='Получаем данные аккаунта.' />
      </AppLayout>
    )
  }

  if (!account) {
    return (
      <AppLayout>
        <StatePanel
          variant='error'
          title='Профиль недоступен'
          description={accountError || 'Не удалось загрузить данные аккаунта.'}
          action={
            <Button type='button' variant='secondary' onClick={() => window.location.reload()}>
              Повторить
            </Button>
          }
        />
      </AppLayout>
    )
  }

  const profile = account.profile
  const lastName = profile.lastName ?? profile.last_name ?? ''
  const firstName = profile.firstName ?? profile.first_name ?? ''
  const middleName = profile.middleName ?? profile.middle_name ?? ''

  return (
    <AppLayout>
      <div className='grid gap-4 xl:grid-cols-[1.08fr_0.92fr]'>
        <section className='rounded-card border border-line bg-card p-5 sm:p-7'>
          <h2 className='text-xl font-medium tracking-[-0.035em]'>Личные данные</h2>
          <p className='mt-1 text-sm leading-6 text-muted'>Эти данные используются при оформлении поездки.</p>

          <form key={account.updatedAt ?? account.username} className='mt-5 space-y-4' onSubmit={handleProfileSubmit}>
            <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
              <AuthField
                label='Фамилия'
                name='lastName'
                defaultValue={lastName}
                autoComplete='family-name'
                icon={UserRound}
                minLength={2}
                maxLength={50}
                required
                disabled={profileState === 'saving'}
              />
              <AuthField
                label='Имя'
                name='firstName'
                defaultValue={firstName}
                autoComplete='given-name'
                icon={UserRound}
                minLength={2}
                maxLength={50}
                required
                disabled={profileState === 'saving'}
              />
              <div className='sm:col-span-2'>
                <AuthField
                  label='Отчество'
                  name='middleName'
                  defaultValue={middleName}
                  autoComplete='additional-name'
                  icon={UserRound}
                  minLength={2}
                  maxLength={50}
                  required
                  disabled={profileState === 'saving'}
                />
              </div>
            </div>

            <PhoneField label='Телефон' name='phone' defaultValue={profile.phone} required />
            <AuthField
              label='Возраст'
              name='age'
              type='number'
              defaultValue={profile.age ?? ''}
              min={18}
              max={100}
              icon={Cake}
              required
              disabled={profileState === 'saving'}
            />

            {profileState === 'error' && <AuthError>{profileMessage}</AuthError>}
            {profileState === 'saved' && <SuccessMessage>{profileMessage}</SuccessMessage>}

            <Button type='submit' variant='primary' className='w-full' disabled={profileState === 'saving'}>
              {profileState === 'saving' ? 'Сохраняем…' : 'Сохранить изменения'}
            </Button>
          </form>
        </section>

        <div className='space-y-4'>
          <section className='rounded-card border border-line bg-card p-5 sm:p-6'>
            <div className='flex items-center justify-between gap-4'>
              <h2 className='text-xl font-medium tracking-[-0.035em]'>Аккаунт</h2>
              <Button type='button' variant='dark' size='sm' onClick={logout} className='shrink-0'>
                <LogOut aria-hidden='true' className='size-4' />
                Выйти
              </Button>
            </div>
            <div className='mt-4 divide-y divide-line rounded-lg border border-line bg-paper px-4'>
              <div className='flex items-center justify-between gap-4 py-3 text-sm'>
                <span className='text-muted'>Логин</span>
                <span className='font-medium text-ink'>@{account.username}</span>
              </div>
              <div className='flex items-center justify-between gap-4 py-3 text-sm'>
                <span className='text-muted'>Дата регистрации</span>
                <span className='font-medium text-ink'>{formatDate(account.createdAt)}</span>
              </div>
            </div>
          </section>

          <section className='rounded-card border border-line bg-card p-5 sm:p-6'>
            <h2 className='text-xl font-medium tracking-[-0.035em]'>Пароль</h2>
            <p className='mt-1 text-sm leading-6 text-muted'>После смены пароля текущая сессия останется активной.</p>

            <form className='mt-5 space-y-4' onSubmit={handlePasswordSubmit}>
              <PasswordField
                label='Текущий пароль'
                name='currentPassword'
                autoComplete='current-password'
                required
                disabled={passwordState === 'saving'}
              />
              <PasswordField
                label='Новый пароль'
                name='newPassword'
                autoComplete='new-password'
                minLength={8}
                required
                disabled={passwordState === 'saving'}
              />
              <PasswordField
                label='Повторите новый пароль'
                name='confirmation'
                autoComplete='new-password'
                minLength={8}
                required
                disabled={passwordState === 'saving'}
              />

              {passwordState === 'error' && <AuthError>{passwordMessage}</AuthError>}
              {passwordState === 'saved' && <SuccessMessage>{passwordMessage}</SuccessMessage>}

              <Button type='submit' variant='primary' className='w-full' disabled={passwordState === 'saving'}>
                {passwordState === 'saving' ? 'Обновляем…' : 'Изменить пароль'}
              </Button>
            </form>
          </section>
        </div>
      </div>
    </AppLayout>
  )
}
