export type AuthProfile = {
  lastName?: string
  firstName?: string
  middleName?: string
  last_name?: string
  first_name?: string
  middle_name?: string
  phone?: string
  age?: number
}

export type AccountRole = 'guest' | 'admin'

export type AuthAccount = {
  id: string
  username: string
  role?: AccountRole
  profile: AuthProfile
  createdAt?: string
  updatedAt?: string
}

export type AuthSession = {
  account: AuthAccount
  authenticationToken: string
  renewalToken: string
}

export type LoginInput = {
  username: string
  password: string
}

export type RegisterInput = {
  username: string
  password: string
  profile: {
    last_name: string
    first_name: string
    middle_name: string
    phone: string
    age: number
  }
}

export type ApiFailure = {
  status?: number
  error?: {
    title?: string
    data?: string | Array<{ message?: string }>
  }
}
