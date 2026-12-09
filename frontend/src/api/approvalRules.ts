import { api } from './client'
import type { ApprovalRule, Page, Role } from './types'

export interface ApprovalRuleInput {
  name: string
  minAmount: number
  maxAmount: number
  departmentId: number | null
  categoryId: number | null
  levels: Array<{ levelNo: number; approverRole: Role }>
}

export function listApprovalRules(page: number, size: number, activeOnly?: boolean): Promise<Page<ApprovalRule>> {
  return api.get<Page<ApprovalRule>>('/api/approval-rules', { page, size, activeOnly })
}

export function createApprovalRule(input: ApprovalRuleInput): Promise<ApprovalRule> {
  return api.post<ApprovalRule>('/api/approval-rules', input)
}

export function updateApprovalRule(ruleId: number, input: ApprovalRuleInput): Promise<ApprovalRule> {
  return api.put<ApprovalRule>(`/api/approval-rules/${ruleId}`, input)
}

export function setApprovalRuleActive(ruleId: number, active: boolean): Promise<ApprovalRule> {
  return api.patch<ApprovalRule>(`/api/approval-rules/${ruleId}/active`, undefined, { active })
}
