import type { AccountRole, ApiFailure, AuthAccount, AuthSession, LoginInput, RegisterInput } from './auth.types'

const sessionKey = 'innstack.authentication'

const errorMessages: Record<string, string> = {
  'Invalid username or password': 'Неверный логин или пароль.',
  'Username is already taken': 'Этот логин уже занят.',
  'Username must contain 3-24 lowercase latin letters, digits or underscores':
    'Логин: 3–24 латинские буквы, цифры или подчёркивание.',
  'Password must be at least 8 characters long': 'Пароль должен быть не короче 8 символов.',
  'Password must not exceed 72 bytes': 'Пароль слишком длинный.',
  'Last name must contain 2-50 letters, spaces or hyphens': 'Фамилия: 2–50 букв, пробелов или дефисов.',
  'First name must contain 2-50 letters, spaces or hyphens': 'Имя: 2–50 букв, пробелов или дефисов.',
  'Middle name must contain 2-50 letters, spaces or hyphens': 'Отчество: 2–50 букв, пробелов или дефисов.',
  'Phone number is required': 'Укажите номер телефона.',
  'Phone number must contain 10 digits or 11 digits with country code': 'Телефон: 10 цифр или 11 цифр с кодом страны.',
  'Age must be between 18 and 100': 'Возраст должен быть от 18 до 100 лет.',
  'Old password is incorrect': 'Текущий пароль указан неверно.',
  'Current password is required': 'Введите текущий пароль.',
  'New password is required': 'Введите новый пароль.',
  'New password must be at least 8 characters long': 'Новый пароль должен быть не короче 8 символов.',
  'Current password must not exceed 72 bytes': 'Текущий пароль слишком длинный.',
  'New password must not exceed 72 bytes': 'Новый пароль слишком длинный.'
}

function readFailureMessage(payload: ApiFailure | null, fallback: string) {
  const data = payload?.error?.data

  if (typeof data === 'string') {
    return errorMessages[data] ?? fallback
  }

  if (Array.isArray(data)) {
    const message = data.find((item) => item.message)?.message
    return message ? (errorMessages[message] ?? fallback) : fallback
  }

  return fallback
}

async function requestSession(path: string, body: LoginInput | RegisterInput): Promise<AuthSession> {
  const response = await fetch(path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  })

  const payload = (await response.json().catch(() => null)) as {
    result?: AuthSession
    error?: ApiFailure['error']
  } | null

  if (!response.ok || !payload?.result) {
    throw new Error(
      readFailureMessage(
        payload,
        response.status === 401 ? 'Неверный логин или пароль.' : 'Не удалось выполнить запрос. Проверьте данные.'
      )
    )
  }

  return payload.result
}

export async function loginAccount(input: LoginInput) {
  return requestSession('/api/v1/authentication/sessions', {
    username: input.username.trim().toLowerCase(),
    password: input.password
  })
}

export async function registerAccount(input: RegisterInput) {
  return requestSession('/api/v1/authentication/enrollments', {
    username: input.username.trim().toLowerCase(),
    password: input.password,
    profile: input.profile
  })
}

export function saveAuthSession(session: AuthSession) {
  try {
    localStorage.setItem(sessionKey, JSON.stringify(session))
    sessionStorage.removeItem(sessionKey)
    window.dispatchEvent(new Event('innstack:auth-changed'))
  } catch {
    return
  }
}

export function getAccountName(account: AuthSession['account']) {
  return [
    account.profile?.firstName ?? account.profile?.first_name,
    account.profile?.lastName ?? account.profile?.last_name
  ]
    .filter(Boolean)
    .join(' ')
}

export function getAuthSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(sessionKey) ?? sessionStorage.getItem(sessionKey)
    const session = raw ? (JSON.parse(raw) as AuthSession) : null

    if (session && !localStorage.getItem(sessionKey)) {
      localStorage.setItem(sessionKey, raw as string)
      sessionStorage.removeItem(sessionKey)
    }

    return session
  } catch {
    return null
  }
}

export function clearAuthSession() {
  try {
    localStorage.removeItem(sessionKey)
    sessionStorage.removeItem(sessionKey)
    window.dispatchEvent(new Event('innstack:auth-changed'))
  } catch {
    return
  }
}

let renewalPromise: Promise<AuthSession | null> | null = null

function tokenExpiresSoon(token: string, leewaySeconds = 60) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))) as { exp?: number }
    return !payload.exp || payload.exp * 1000 <= Date.now() + leewaySeconds * 1000
  } catch {
    return true
  }
}

export async function renewAuthSession(): Promise<AuthSession | null> {
  if (renewalPromise) return renewalPromise

  renewalPromise = (async () => {
    const session = getAuthSession()
    if (!session?.renewalToken) return null

    try {
      const response = await fetch('/api/v1/authentication/sessions', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ renewalToken: session.renewalToken })
      })
      const payload = (await response.json().catch(() => null)) as { result?: AuthSession } | null
      if (!response.ok || !payload?.result) return null
      saveAuthSession(payload.result)
      return payload.result
    } catch {
      return null
    } finally {
      renewalPromise = null
    }
  })()

  return renewalPromise
}

export async function ensureAuthSession(): Promise<AuthSession> {
  const session = getAuthSession()
  if (!session?.authenticationToken) {
    throw new Error('Войдите в аккаунт.')
  }

  if (!tokenExpiresSoon(session.authenticationToken)) {
    return session
  }

  const renewed = await renewAuthSession()
  if (!renewed) {
    clearAuthSession()
    throw new Error('Сессия истекла. Войдите в аккаунт заново.')
  }
  return renewed
}

export async function authenticatedFetch(input: RequestInfo | URL, init: RequestInit = {}) {
  let session = await ensureAuthSession()
  const requestInit = (): RequestInit => {
    const headers = new Headers(init.headers)
    headers.set('Authorization', `Bearer ${session.authenticationToken}`)
    return { ...init, headers }
  }

  let response = await fetch(input, requestInit())
  if (response.status === 401) {
    const renewed = await renewAuthSession()
    if (!renewed) {
      clearAuthSession()
      return response
    }
    session = renewed
    response = await fetch(input, requestInit())
  }

  return response
}

export function updateStoredAccount(account: AuthAccount) {
  const session = getAuthSession()

  if (session) {
    saveAuthSession({ ...session, account })
  }
}

async function requestAccount(path: string, options: RequestInit = {}): Promise<AuthAccount> {
  const response = await authenticatedFetch(path, options)

  const payload = (await response.json().catch(() => null)) as {
    result?: AuthAccount
    error?: ApiFailure['error']
  } | null

  if (!response.ok || !payload?.result) {
    throw new Error(readFailureMessage(payload, 'Не удалось загрузить данные аккаунта.'))
  }

  return payload.result
}

export async function getCurrentAccount() {
  return requestAccount('/api/v1/accounts/me')
}

export async function updateAccountProfile(profile: RegisterInput['profile']) {
  return requestAccount('/api/v1/accounts/me', {
    method: 'PATCH',
    body: JSON.stringify({ profile })
  })
}

export async function updateAccountPassword(oldPassword: string, newPassword: string) {
  return requestAccount('/api/v1/accounts/me/password', {
    method: 'PATCH',
    body: JSON.stringify({ oldPassword, newPassword })
  })
}


export function getSessionRole(): AccountRole {
  const session = getAuthSession()
  const token = session?.authenticationToken

  if (token) {
    try {
      const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))) as {
        role?: AccountRole
      }
      if (payload.role === 'admin' || payload.role === 'guest') {
        return payload.role
      }
    } catch {
      // fall back to the stored account role
    }
  }

  return session?.account.role === 'admin' ? 'admin' : 'guest'
}
