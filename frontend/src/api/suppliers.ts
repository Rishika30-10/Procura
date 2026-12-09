import { api } from './client'
import type { Page, Supplier, SupplierDocument, SupplierPerformance, SupplierStatus } from './types'

export interface SupplierInput {
  name: string
  contactPerson: string
  email: string
  phone: string
  address: string
  taxId: string
  categoryIds: number[]
}

export interface SupplierQuery {
  status?: SupplierStatus | ''
  search?: string
  page: number
  size: number
}

export const listSuppliers = (query: SupplierQuery) =>
  api.get<Page<Supplier>>('/api/suppliers', { ...query })

export const getSupplier = (supplierId: number | string) =>
  api.get<Supplier>(`/api/suppliers/${supplierId}`)

export const createSupplier = (input: SupplierInput) => api.post<Supplier>('/api/suppliers', input)

export const updateSupplier = (supplierId: number, input: SupplierInput) =>
  api.put<Supplier>(`/api/suppliers/${supplierId}`, input)

export const setSupplierStatus = (supplierId: number, status: SupplierStatus) =>
  api.patch<Supplier>(`/api/suppliers/${supplierId}/status`, { status })

export const listDocuments = (supplierId: number | string) =>
  api.get<SupplierDocument[]>(`/api/suppliers/${supplierId}/documents`)

export function uploadDocument(
  supplierId: number,
  docType: string,
  expiryDate: string,
  file: File,
): Promise<SupplierDocument> {
  const formData = new FormData()
  formData.append('docType', docType)
  if (expiryDate) formData.append('expiryDate', expiryDate)
  formData.append('file', file)
  return api.upload<SupplierDocument>(`/api/suppliers/${supplierId}/documents`, formData)
}

export const verifyDocument = (supplierId: number, docId: number) =>
  api.patch<SupplierDocument>(`/api/suppliers/${supplierId}/documents/${docId}/verify`)

export const deleteDocument = (supplierId: number, docId: number) =>
  api.delete<void>(`/api/suppliers/${supplierId}/documents/${docId}`)

export const listPerformance = (supplierId: number | string, page: number, size: number) =>
  api.get<Page<SupplierPerformance>>(`/api/suppliers/${supplierId}/performance`, { page, size })
