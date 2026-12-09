import { api } from './client'
import type { GoodsReceipt, Page } from './types'

export interface ReceiptItemInput {
  poItemId: number
  quantityReceived: number
}

export interface ReceiptInput {
  receivedDate: string
  deliveryNoteNo: string
  remarks: string
  items: ReceiptItemInput[]
}

export interface ReceiptQuery {
  poId?: number | ''
  supplierId?: number | ''
  from?: string
  to?: string
  page: number
  size: number
}

export const createReceipt = (poId: number, input: ReceiptInput) =>
  api.post<GoodsReceipt>(`/api/purchase-orders/${poId}/receipts`, input)

export const receiptsForPo = (poId: number | string) =>
  api.get<GoodsReceipt[]>(`/api/purchase-orders/${poId}/receipts`)

export const getReceipt = (grId: number | string) =>
  api.get<GoodsReceipt>(`/api/purchase-orders/receipts/${grId}`)

export const listReceipts = (query: ReceiptQuery) =>
  api.get<Page<GoodsReceipt>>('/api/purchase-orders/receipts', { ...query })
