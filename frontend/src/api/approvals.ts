import { api } from './client'
import { departmentRequisitions, allRequisitions, teamRequisitions } from './requisitions'
import type { ApprovalStep, Page, Requisition, Role } from './types'

export interface PendingApprovalRow {
  step: ApprovalStep
  requisition: Requisition | null
}

export const listPending = (page: number, size: number) =>
  api.get<Page<ApprovalStep>>('/api/approvals/pending', { page, size })

export const listMyPending = () => api.get<ApprovalStep[]>('/api/approvals/my-pending')

export const listHistory = (page: number, size: number) =>
  api.get<Page<ApprovalStep>>('/api/approvals/history', { page, size })

export const stepsForRequisition = (prId: number | string) =>
  api.get<ApprovalStep[]>(`/api/approvals/requisition/${prId}`)

export const approveStep = (stepId: number, comment?: string) =>
  api.post<ApprovalStep>(`/api/approvals/${stepId}/approve`, { comment: comment ?? null })

export const rejectStep = (stepId: number, comment: string) =>
  api.post<ApprovalStep>(`/api/approvals/${stepId}/reject`, { comment })

export const overdueApprovals = () => api.get<ApprovalStep[]>('/api/approvals/overdue')

/**
 * /api/approvals/pending returns bare steps (no PR reference), so the requisition
 * for each step is resolved from the list the caller's role is allowed to read.
 */
async function requisitionCandidates(role: Role): Promise<Requisition[]> {
  if (role === 'MANAGER') return (await teamRequisitions({ page: 0, size: 200 })).content
  if (role === 'DEPT_HEAD') return (await departmentRequisitions(0, 200)).content
  return (await allRequisitions({ status: 'IN_APPROVAL', page: 0, size: 200 })).content
}

export async function pendingWithRequisitions(
  role: Role,
  page: number,
  size: number,
): Promise<{ rows: PendingApprovalRow[]; totalElements: number; totalPages: number }> {
  const paged = await listPending(page, size)
  let candidates: Requisition[] = []
  try {
    candidates = await requisitionCandidates(role)
  } catch {
    candidates = []
  }
  const byStep = new Map<number, Requisition>()
  for (const requisition of candidates) {
    for (const step of requisition.approvalSteps ?? []) byStep.set(step.stepId, requisition)
  }
  return {
    rows: paged.content.map((step) => ({ step, requisition: byStep.get(step.stepId) ?? null })),
    totalElements: paged.totalElements,
    totalPages: paged.totalPages,
  }
}
