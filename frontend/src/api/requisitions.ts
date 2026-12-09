import { api } from './client'
import type { ApprovalStep, Page, Requisition, RequisitionInput, RequisitionStatus } from './types'

export interface RequisitionQuery {
  status?: RequisitionStatus | ''
  page: number
  size: number
}

export const createRequisition = (input: RequisitionInput) =>
  api.post<Requisition>('/api/requisitions', input)

export const myRequisitions = (query: RequisitionQuery) =>
  api.get<Page<Requisition>>('/api/requisitions/my', { ...query })

export const allRequisitions = (query: RequisitionQuery) =>
  api.get<Page<Requisition>>('/api/requisitions', { ...query })

export const teamRequisitions = (query: RequisitionQuery) =>
  api.get<Page<Requisition>>('/api/requisitions/team', { ...query })

export const departmentRequisitions = (page: number, size: number) =>
  api.get<Page<Requisition>>('/api/requisitions/department', { page, size })

export const approvedRequisitions = (page: number, size: number) =>
  api.get<Page<Requisition>>('/api/requisitions/approved', { page, size })

export const getRequisition = (prId: number | string) =>
  api.get<Requisition>(`/api/requisitions/${prId}`)

export const requisitionHistory = (prId: number | string) =>
  api.get<ApprovalStep[]>(`/api/requisitions/${prId}/history`)

export const updateRequisition = (prId: number, input: RequisitionInput) =>
  api.put<Requisition>(`/api/requisitions/${prId}`, input)

export const submitRequisition = (prId: number) =>
  api.post<Requisition>(`/api/requisitions/${prId}/submit`)

export const cancelRequisition = (prId: number) =>
  api.post<Requisition>(`/api/requisitions/${prId}/cancel`)
