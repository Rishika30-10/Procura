import { api } from './client'
import type { Page, UserResponse, UserStatus } from './types'

export interface UserCreateInput {
  fullName: string
  email: string
  password: string
  departmentId: number | null
  managerId: number | null
  roleId: number
}

export interface UserUpdateInput {
  fullName: string
  departmentId: number | null
  managerId: number | null
}

export function listUsers(page: number, size: number): Promise<Page<UserResponse>> {
  return api.get<Page<UserResponse>>('/api/users', { page, size })
}

export function createUser(input: UserCreateInput): Promise<UserResponse> {
  return api.post<UserResponse>('/api/users', input)
}

export function getUser(userId: number | string): Promise<UserResponse> {
  return api.get<UserResponse>(`/api/users/${userId}`)
}

export function updateUser(userId: number, input: UserUpdateInput): Promise<UserResponse> {
  return api.put<UserResponse>(`/api/users/${userId}`, input)
}

export function setUserStatus(userId: number, status: UserStatus): Promise<UserResponse> {
  return api.patch<UserResponse>(`/api/users/${userId}/status`, { status })
}
