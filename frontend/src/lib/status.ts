export type Tone = 'green' | 'amber' | 'red' | 'slate' | 'blue' | 'violet'

export interface StatusMeta {
  label: string
  tone: Tone
}

/**
 * One map for every state in the domain: requisition, approval step, purchase
 * order, supplier, user and priority. Unknown values fall back to a neutral badge.
 */
export const STATUS: Record<string, StatusMeta> = {
  // Requisition
  DRAFT: { label: 'Draft', tone: 'slate' },
  IN_APPROVAL: { label: 'In approval', tone: 'amber' },
  APPROVED: { label: 'Approved', tone: 'green' },
  REJECTED: { label: 'Rejected', tone: 'red' },
  CANCELLED: { label: 'Cancelled', tone: 'slate' },
  PO_CREATED: { label: 'PO created', tone: 'blue' },

  // Approval step
  WAITING: { label: 'Waiting', tone: 'slate' },
  PENDING: { label: 'Pending', tone: 'amber' },
  SKIPPED: { label: 'Skipped', tone: 'slate' },

  // Purchase order
  CREATED: { label: 'Created', tone: 'slate' },
  SENT_TO_SUPPLIER: { label: 'Sent to supplier', tone: 'blue' },
  ACKNOWLEDGED: { label: 'Acknowledged', tone: 'violet' },
  PARTIALLY_RECEIVED: { label: 'Partially received', tone: 'amber' },
  RECEIVED: { label: 'Received', tone: 'green' },
  CLOSED: { label: 'Closed', tone: 'green' },

  // Supplier / user
  ACTIVE: { label: 'Active', tone: 'green' },
  INACTIVE: { label: 'Inactive', tone: 'slate' },
  SUSPENDED: { label: 'Suspended', tone: 'amber' },
  BLACKLISTED: { label: 'Blacklisted', tone: 'red' },

  // Priority
  LOW: { label: 'Low', tone: 'slate' },
  MEDIUM: { label: 'Medium', tone: 'blue' },
  HIGH: { label: 'High', tone: 'amber' },
  URGENT: { label: 'Urgent', tone: 'red' },
}

export function statusMeta(value: string | null | undefined): StatusMeta {
  if (!value) return { label: '—', tone: 'slate' }
  return STATUS[value] ?? { label: value.replaceAll('_', ' '), tone: 'slate' }
}

export const PR_STATUSES = ['DRAFT', 'IN_APPROVAL', 'APPROVED', 'REJECTED', 'CANCELLED', 'PO_CREATED'] as const
export const PO_STATUSES = [
  'CREATED',
  'SENT_TO_SUPPLIER',
  'ACKNOWLEDGED',
  'PARTIALLY_RECEIVED',
  'RECEIVED',
  'CLOSED',
  'CANCELLED',
] as const
export const SUPPLIER_STATUSES = ['PENDING', 'ACTIVE', 'SUSPENDED', 'BLACKLISTED'] as const
export const USER_STATUSES = ['ACTIVE', 'INACTIVE', 'SUSPENDED'] as const
export const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const
export const APPROVER_ROLES = ['MANAGER', 'DEPT_HEAD', 'FINANCE', 'PROCUREMENT', 'ADMIN'] as const
