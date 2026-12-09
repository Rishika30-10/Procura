import { api } from './client'
import type { LoginResponse, UserRef } from './types'

export interface MeResponse extends UserRef {
  roles: string[]
  status?: string
}

export function login(email: string, password: string): Promise<LoginResponse> {
  return api.post<LoginResponse>('/api/auth/login', { email, password })
}

/** The backend currently answers 500 here; callers fall back to the login payload. */
export function me(): Promise<MeResponse> {
  return api.get<MeResponse>('/api/auth/me')
}

export function changePassword(userId: number, currentPassword: string, newPassword: string): Promise<void> {
  return api.put<void>(`/api/users/${userId}/password`, { currentPassword, newPassword })
}
