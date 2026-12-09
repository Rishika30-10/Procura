import { api, downloadFile } from './client'
import type { Page, PoStatus, PurchaseOrder, PoStatusHistory, UserRef } from './types'

export interface PoItemInput {
  prItemId: number
  quantityOrdered: number
  unitPrice: number
}

export interface PoCreateInput {
  prId: number
  supplierId: number
  expectedDeliveryDate: string
  paymentTerms: string
  deliveryAddress: string
  notes: string
  items: PoItemInput[]
}

export type PoUpdateInput = Omit<PoCreateInput, 'prId' | 'items'> & { items: PoItemInput[] }

export interface PoQuery {
  status?: PoStatus | ''
  page: number
  size: number
}

export const createPurchaseOrder = (input: PoCreateInput) =>
  api.post<PurchaseOrder>('/api/purchase-orders', input)

export const listPurchaseOrders = (query: PoQuery) =>
  api.get<Page<PurchaseOrder>>('/api/purchase-orders', { ...query })

export const trackingPurchaseOrders = (page: number, size: number) =>
  api.get<Page<PurchaseOrder>>('/api/purchase-orders/tracking', { page, size })

export const myPurchaseOrders = () => api.get<PurchaseOrder[]>('/api/purchase-orders/my')

export const getPurchaseOrder = (poId: number | string) =>
  api.get<PurchaseOrder>(`/api/purchase-orders/${poId}`)

export const poHistory = (poId: number | string) =>
  api.get<PoStatusHistory[]>(`/api/purchase-orders/${poId}/history`)

export const updatePurchaseOrder = (poId: number, input: PoUpdateInput) =>
  api.put<PurchaseOrder>(`/api/purchase-orders/${poId}`, input)

export const poStatusAction = (poId: number, action: 'send' | 'acknowledge' | 'close') =>
  api.patch<PurchaseOrder>(`/api/purchase-orders/${poId}/status`, undefined, { action })

export const sendPo = (poId: number) => api.post<PurchaseOrder>(`/api/purchase-orders/${poId}/send`)
export const acknowledgePo = (poId: number) =>
  api.post<PurchaseOrder>(`/api/purchase-orders/${poId}/acknowledge`)
export const closePo = (poId: number) => api.post<PurchaseOrder>(`/api/purchase-orders/${poId}/close`)
export const cancelPo = (poId: number, reason: string) =>
  api.post<PurchaseOrder>(`/api/purchase-orders/${poId}/cancel`, { reason })

export const downloadPoPdf = (poId: number, poNumber: string) =>
  downloadFile(`/api/purchase-orders/${poId}/pdf`, poNumber ? `${poNumber}.pdf` : `PO-${poId}.pdf`)

export const poCreatedBy = (po: PurchaseOrder): UserRef | null => po.createdBy
