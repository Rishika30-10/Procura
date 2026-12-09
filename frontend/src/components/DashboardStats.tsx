import type { DashboardSummary } from '../api/types'
import { money, number } from '../lib/format'
import { Skeleton, StatCard, type IconName, type TileTone } from './ui'

export type StatKey =
  | 'draft'
  | 'inApproval'
  | 'awaitingPo'
  | 'rejected'
  | 'pendingApprovals'
  | 'overdueApprovals'
  | 'openPos'
  | 'latePos'
  | 'spend'
  | 'suppliers'

const DEFINITIONS: Record<StatKey, { label: string; tone: TileTone; icon: IconName; hint: string }> = {
  draft: { label: 'Draft requisitions', tone: 'slate', icon: 'document', hint: 'Not submitted yet' },
  inApproval: { label: 'In approval', tone: 'blue', icon: 'clock', hint: 'With approvers now' },
  awaitingPo: { label: 'Approved, awaiting PO', tone: 'green', icon: 'check-circle', hint: 'Ready for purchase order' },
  rejected: { label: 'Rejected', tone: 'red', icon: 'alert', hint: 'Returned for revision' },
  pendingApprovals: {
    label: 'Pending my approval',
    tone: 'amber',
    icon: 'clock',
    hint: 'Assigned to you right now',
  },
  overdueApprovals: { label: 'Overdue approvals', tone: 'red', icon: 'alert', hint: 'Past their due date' },
  openPos: { label: 'Open purchase orders', tone: 'blue', icon: 'receipt', hint: 'In the pipeline' },
  latePos: { label: 'Late purchase orders', tone: 'red', icon: 'alert', hint: 'Past expected delivery' },
  spend: { label: 'Committed spend', tone: 'teal', icon: 'wallet', hint: 'Total committed value' },
  suppliers: { label: 'Active suppliers', tone: 'green', icon: 'truck', hint: 'Verified and onboarded' },
}

export function StatsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(220px,1fr))]">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,42,61,0.04),0_4px_12px_rgba(15,42,61,0.04)]"
        >
          <div className="flex items-start justify-between gap-3">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-10 w-10 rounded-xl" />
          </div>
          <Skeleton className="mt-3 h-8 w-20" />
          <Skeleton className="mt-2 h-3 w-32" />
        </div>
      ))}
    </div>
  )
}

export function DashboardStats({ summary, keys }: { summary: DashboardSummary; keys: StatKey[] }) {
  const valueFor = (key: StatKey): number => {
    switch (key) {
      case 'draft':
        return summary.draftRequisitions ?? 0
      case 'inApproval':
        return summary.requisitionsInApproval ?? 0
      case 'awaitingPo':
        return summary.approvedAwaitingPo ?? 0
      case 'rejected':
        return summary.rejectedRequisitions ?? 0
      case 'pendingApprovals':
        return summary.pendingApprovals ?? 0
      case 'overdueApprovals':
        return summary.overdueApprovals ?? 0
      case 'openPos':
        return summary.openPurchaseOrders ?? 0
      case 'latePos':
        return summary.latePurchaseOrders ?? 0
      case 'spend':
        return summary.totalCommittedSpend ?? summary.committedSpend ?? 0
      case 'suppliers':
        return summary.activeSuppliers ?? 0
      default:
        return 0
    }
  }

  return (
    <div className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(220px,1fr))]">
      {keys.map((key) => {
        const definition = DEFINITIONS[key]
        const value = valueFor(key)
        return (
          <StatCard
            key={key}
            label={definition.label}
            tone={definition.tone}
            icon={definition.icon}
            hint={definition.hint}
            zero={value === 0}
            value={key === 'spend' ? money(value) : number(value)}
          />
        )
      })}
    </div>
  )
}
