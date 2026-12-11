import { useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, AtSign, Cake, UserRound } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'

import { routes } from '@/application/core/config'
import { LegalDialog, type LegalKind } from '@/application/core/root'
import { Button } from '@/library/ui'

import { registerAccount, saveAuthSession, type AuthSession } from '../api'
import { AuthError, AuthField, AuthHeader, AuthLayout, AuthSuccess, AuthTabs, PasswordField, PhoneField } from '../ui'

type RegistrationDraft = {
  lastName: string
  firstName: string
  middleName: string
  username: string
  phone: string
  age: string
}

const emptyDraft: RegistrationDraft = {
  lastName: '',
  firstName: '',
  middleName: '',
  username: '',
  phone: '',
  age: ''
}

export function RegisterScreen() {
  const navigate = useNavigate()
  const [step, setStep] = useState<1 | 2>(1)
  const [draft, setDraft] = useState<RegistrationDraft>(emptyDraft)
  const [status, setStatus] = useState<'idle' | 'loading' | 'error' | 'success'>('idle')
  const [message, setMessage] = useState('')
  const [account, setAccount] = useState<AuthSession['account'] | null>(null)
  const [legal, setLegal] = useState<LegalKind | null>(null)

  useEffect(() => {
    document.title = 'Регистрация — InnStack'
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (step === 1) {
      const data = new FormData(event.currentTarget)
      setDraft({
        lastName: String(data.get('lastName') ?? '').trim(),
        firstName: String(data.get('firstName') ?? '').trim(),
        middleName: String(data.get('middleName') ?? '').trim(),
        username: String(data.get('username') ?? '').trim(),
        phone: String(data.get('phone') ?? '').trim(),
        age: String(data.get('age') ?? '')
      })
      setStatus('idle')
      setMessage('')
      setStep(2)
      return
    }

    setStatus('loading')
    setMessage('')

    const data = new FormData(event.currentTarget)
    const password = String(data.get('password') ?? '')
    const confirmation = String(data.get('confirmation') ?? '')

    if (password !== confirmation) {
      setStatus('error')
      setMessage('Пароли не совпадают.')
      return
    }

    try {
      const session = await registerAccount({
        username: draft.username,
        password,
        profile: {
          last_name: draft.lastName,
          first_name: draft.firstName,
          middle_name: draft.middleName,
          phone: draft.phone,
          age: Number(draft.age)
        }
      })

      saveAuthSession(session)
      setAccount(session.account)
      setStatus('success')
      navigate(routes.dashboard.root, { replace: true })
    } catch (error) {
      setStatus('error')
      setMessage(error instanceof Error ? error.message : 'Не удалось создать аккаунт. Попробуйте ещё раз.')
    }
  }

  return (
    <>
      <AuthLayout>
        {status === 'success' && account ? (
          <AuthSuccess title='Аккаунт создан' account={account} />
        ) : (
          <>
            <AuthTabs active='register' />
            <div className='mt-4'>
              <AuthHeader
                title='Создайте аккаунт.'
                subtitle={
                  step === 1
                    ? 'Заполните основные данные, чтобы выбирать отели, номера и даты в одном месте.'
                    : 'Остался пароль и согласие — после этого аккаунт готов.'
                }
                subtitleClassName='hidden sm:block'
              />
            </div>

            <div className='mt-4 hidden items-center gap-3 text-xs text-muted sm:flex'>
              <span className={step === 1 ? 'font-medium text-accent' : ''}>01 Личные данные</span>
              <span className='h-px flex-1 bg-line' />
              <span className={step === 2 ? 'font-medium text-accent' : ''}>02 Безопасность</span>
            </div>

            <form className='mt-2 space-y-2' onSubmit={handleSubmit}>
              {step === 1 ? (
                <>
                  <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
                    <AuthField
                      label='Фамилия'
                      name='lastName'
                      placeholder='Иванова'
                      defaultValue={draft.lastName}
                      autoComplete='family-name'
                      icon={UserRound}
                      minLength={2}
                      maxLength={50}
                      required
                    />
                    <AuthField
                      label='Имя'
                      name='firstName'
                      placeholder='Анна'
                      defaultValue={draft.firstName}
                      autoComplete='given-name'
                      icon={UserRound}
                      minLength={2}
                      maxLength={50}
                      required
                    />
                    <div className='sm:col-span-2'>
                      <AuthField
                        label='Отчество'
                        name='middleName'
                        placeholder='Ивановна'
                        defaultValue={draft.middleName}
                        autoComplete='additional-name'
                        icon={UserRound}
                        minLength={2}
                        maxLength={50}
                        required
                      />
                    </div>
                  </div>

                  <AuthField
                    label='Логин'
                    name='username'
                    placeholder='anna_ivanova'
                    defaultValue={draft.username}
                    autoComplete='username'
                    icon={AtSign}
                    pattern='[a-zA-Z0-9_]{3,24}'
                    title='3–24 латинские буквы, цифры или подчёркивание'
                    minLength={3}
                    maxLength={24}
                    required
                  />

                  <div className='grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]'>
                    <PhoneField label='Телефон' name='phone' defaultValue={draft.phone} required />
                    <AuthField
                      label='Возраст'
                      name='age'
                      type='number'
                      placeholder='25'
                      defaultValue={draft.age}
                      min={18}
                      max={100}
                      icon={Cake}
                      required
                    />
                  </div>

                  <Button type='submit' variant='primary' className='w-full'>
                    Продолжить
                    <ArrowRight aria-hidden='true' className='size-4' />
                  </Button>
                </>
              ) : (
                <>
                  <div className='rounded-lg border border-line bg-paper px-4 py-3 text-sm'>
                    <div className='flex items-center justify-between gap-4'>
                      <span className='text-muted'>Аккаунт</span>
                      <span className='font-medium text-ink'>@{draft.username}</span>
                    </div>
                    <div className='mt-2 flex items-center justify-between gap-4'>
                      <span className='text-muted'>Имя</span>
                      <span className='font-medium text-ink'>
                        {draft.lastName} {draft.firstName}
                      </span>
                    </div>
                  </div>

                  <div className='grid grid-cols-2 gap-3'>
                    <PasswordField
                      label='Пароль'
                      name='password'
                      placeholder='8+ символов'
                      autoComplete='new-password'
                      minLength={8}
                      required
                      disabled={status === 'loading'}
                    />
                    <PasswordField
                      label='Повтор'
                      name='confirmation'
                      placeholder='Ещё раз'
                      autoComplete='new-password'
                      minLength={8}
                      required
                      disabled={status === 'loading'}
                    />
                  </div>

                  <div className='flex items-start gap-2.5 pt-1'>
                    <input
                      id='consent'
                      name='consent'
                      type='checkbox'
                      className='mt-0.5 size-4 shrink-0 accent-accent'
                      required
                    />
                    <div>
                      <label htmlFor='consent' className='block text-[0.72rem] leading-5 text-muted'>
                        Согласен на обработку персональных данных
                      </label>
                      <button
                        type='button'
                        className='legal-link mt-1 text-left text-[0.68rem] leading-5'
                        onClick={() => setLegal('privacy')}
                      >
                        Прочитать политику
                      </button>
                    </div>
                  </div>

                  {status === 'error' && <AuthError>{message}</AuthError>}

                  <Button type='submit' variant='primary' className='w-full' disabled={status === 'loading'}>
                    {status === 'loading' ? 'Создаём аккаунт…' : 'Создать аккаунт'}
                    {status !== 'loading' && <ArrowRight aria-hidden='true' className='size-4' />}
                  </Button>

                  <button
                    type='button'
                    className='flex w-full items-center justify-center gap-2 py-2 text-xs text-muted transition-colors hover:text-ink'
                    onClick={() => {
                      setStep(1)
                      setStatus('idle')
                      setMessage('')
                    }}
                  >
                    <ArrowLeft aria-hidden='true' className='size-3.5' />
                    Изменить личные данные
                  </button>
                </>
              )}
            </form>

            <p className='mt-5 text-center text-sm text-muted'>
              Уже есть аккаунт?{' '}
              <Link to={routes.login.root} className='font-medium text-accent transition-colors hover:text-accent-deep'>
                Войти
              </Link>
            </p>
          </>
        )}
      </AuthLayout>

      <LegalDialog kind={legal} onDismiss={() => setLegal(null)} />
    </>
  )
}
