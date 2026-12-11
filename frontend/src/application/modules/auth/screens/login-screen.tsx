import { useEffect, useState, type FormEvent } from 'react'
import { ArrowRight, UserRound } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'

import { routes } from '@/application/core/config'
import { Button } from '@/library/ui'

import { loginAccount, saveAuthSession, type AuthSession } from '../api'
import { AuthError, AuthField, AuthHeader, AuthLayout, AuthSuccess, AuthTabs, PasswordField } from '../ui'

export function LoginScreen() {
  const navigate = useNavigate()
  const [status, setStatus] = useState<'idle' | 'loading' | 'error' | 'success'>('idle')
  const [message, setMessage] = useState('')
  const [account, setAccount] = useState<AuthSession['account'] | null>(null)

  useEffect(() => {
    document.title = 'Вход — InnStack'
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setStatus('loading')
    setMessage('')

    const data = new FormData(event.currentTarget)

    try {
      const session = await loginAccount({
        username: String(data.get('username') ?? ''),
        password: String(data.get('password') ?? '')
      })

      saveAuthSession(session)
      setAccount(session.account)
      setStatus('success')
      navigate(routes.dashboard.root, { replace: true })
    } catch (error) {
      setStatus('error')
      setMessage(error instanceof Error ? error.message : 'Не удалось войти. Проверьте данные.')
    }
  }

  return (
    <AuthLayout>
      {status === 'success' && account ? (
        <AuthSuccess title='Вы вошли в InnStack' account={account} />
      ) : (
        <>
          <AuthTabs active='login' />
          <div className='mt-6'>
            <AuthHeader
              title='С возвращением.'
              subtitle='Войдите, чтобы посмотреть отели, номера и даты для следующей поездки.'
            />
          </div>

          <form className='mt-6 space-y-4' onSubmit={handleSubmit}>
            <AuthField
              label='Логин'
              name='username'
              placeholder='Ваш логин'
              autoComplete='username'
              icon={UserRound}
              required
              disabled={status === 'loading'}
            />
            <PasswordField
              label='Пароль'
              name='password'
              placeholder='Введите пароль'
              autoComplete='current-password'
              required
              disabled={status === 'loading'}
            />

            {status === 'error' && <AuthError>{message}</AuthError>}

            <Button type='submit' variant='primary' className='w-full' disabled={status === 'loading'}>
              {status === 'loading' ? 'Входим…' : 'Войти'}
              {status !== 'loading' && <ArrowRight aria-hidden='true' className='size-4' />}
            </Button>
          </form>

          <p className='mt-6 text-center text-sm text-muted'>
            Нет аккаунта?{' '}
            <Link
              to={routes.register.root}
              className='font-medium text-accent transition-colors hover:text-accent-deep'
            >
              Создать
            </Link>
          </p>
        </>
      )}
    </AuthLayout>
  )
}
