import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { pendingWithRequisitions } from '../api/approvals'
import type { Role } from '../api/types'
import { formatDate, formatDateTime, money } from '../lib/format'
import { useAsync } from '../lib/hooks'
import { DataTable } from './DataTable'
import type { Column } from './DataTable'
import { Badge, StatusBadge } from './ui'
import type { PendingApprovalRow } from '../api/approvals'

export function PendingApprovalsTable({
  role,
  detailBase,
}: {
  role: Role
  detailBase: string
}) {
  const navigate = useNavigate()
  const [page, setPage] = useState(0)
  const pending = useAsync(() => pendingWithRequisitions(role, page, 10), [role, page])
  const rows = pending.data?.rows ?? []

  const columns: Column<PendingApprovalRow>[] = [
    {
      key: 'requisition',
      header: 'Requisition',
      render: ({ step, requisition }) => (
        <div>
          <p className="font-semibold text-slate-900">{requisition?.prNumber ?? `Step #${step.stepId}`}</p>
          <p className="text-[11px] text-slate-500">{requisition?.title ?? 'Requisition details unavailable'}</p>
        </div>
      ),
    },
    {
      key: 'requester',
      header: 'Requester',
      render: ({ requisition }) =>
        requisition ? (
          <div>
            <p className="text-slate-800">{requisition.requester.fullName}</p>
            <p className="text-[11px] text-slate-400">{requisition.department.name}</p>
          </div>
        ) : (
          '—'
        ),
    },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      render: ({ requisition }) => <span className="font-medium">{money(requisition?.totalAmount ?? null)}</span>,
    },
    {
      key: 'priority',
      header: 'Priority',
      render: ({ requisition }) => (requisition ? <Badge tone="slate">{requisition.priority}</Badge> : '—'),
    },
    {
      key: 'level',
      header: 'Level',
      render: ({ step }) => <span className="text-xs text-slate-600">L{step.levelNo}</span>,
    },
    {
      key: 'due',
      header: 'Due',
      render: ({ step }) => (
        <div>
          <p className={step.overdue ? 'text-xs font-semibold text-rose-600' : 'text-xs text-slate-600'}>
            {formatDate(step.dueDate)}
          </p>
          {step.overdue ? <p className="text-[10px] font-semibold uppercase text-rose-600">Overdue</p> : null}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: ({ step }) => <StatusBadge status={step.status} />,
    },
    {
      key: 'received',
      header: 'Assigned',
      render: ({ step }) => <span className="text-[11px] text-slate-400">{formatDateTime(step.dueDate)}</span>,
    },
  ]

  return (
    <DataTable
      columns={columns}
      rows={rows}
      rowKey={(row) => row.step.stepId}
      loading={pending.loading}
      error={pending.error}
      onRetry={pending.reload}
      onRowClick={(row) => {
        if (row.requisition) navigate(`${detailBase}/${row.requisition.prId}`)
      }}
      emptyTitle="No approvals waiting on you"
      emptyDescription="Requisitions appear here when they reach a level assigned to your role."
      meta={
        pending.data
          ? {
              page,
              totalPages: pending.data.totalPages,
              totalElements: pending.data.totalElements,
              size: 10,
            }
          : null
      }
      onPageChange={setPage}
    />
  )
}
