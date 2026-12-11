export {
  authenticatedFetch,
  clearAuthSession,
  ensureAuthSession,
  renewAuthSession,
  getAccountName,
  getAuthSession,
  getCurrentAccount,
  getSessionRole,
  loginAccount,
  registerAccount,
  saveAuthSession,
  updateAccountPassword,
  updateAccountProfile,
  updateStoredAccount
} from './auth.api'
export type { AccountRole, AuthAccount, AuthProfile, AuthSession, LoginInput, RegisterInput } from './auth.types'
