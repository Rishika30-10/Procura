import { api } from './client'
import type { Category, Department, Item, Page, RoleResponse } from './types'

export interface DepartmentInput {
  name: string
  budgetLimit: number
  headUserId: number | null
}

export interface CategoryInput {
  name: string
  parentCategoryId: number | null
  description: string
}

export interface ItemInput {
  name: string
  categoryId: number
  unit: string
  standardPrice: number
}

export const getRoles = () => api.get<RoleResponse[]>('/api/roles')

export const listDepartments = () => api.get<Department[]>('/api/departments')
export const createDepartment = (input: DepartmentInput) => api.post<Department>('/api/departments', input)
export const updateDepartment = (id: number, input: DepartmentInput) =>
  api.put<Department>(`/api/departments/${id}`, input)

export const listCategories = () => api.get<Category[]>('/api/categories')
export const createCategory = (input: CategoryInput) => api.post<Category>('/api/categories', input)
export const updateCategory = (id: number, input: CategoryInput) =>
  api.put<Category>(`/api/categories/${id}`, input)

export interface ItemQuery {
  search?: string
  categoryId?: number | ''
  page: number
  size: number
}

export const listItems = (query: ItemQuery) => api.get<Page<Item>>('/api/items', { ...query })
export const createItem = (input: ItemInput) => api.post<Item>('/api/items', input)
export const updateItem = (id: number, input: ItemInput) => api.put<Item>(`/api/items/${id}`, input)
export const setItemActive = (id: number, isActive: boolean) =>
  api.patch<Item>(`/api/items/${id}/status`, undefined, { isActive })
