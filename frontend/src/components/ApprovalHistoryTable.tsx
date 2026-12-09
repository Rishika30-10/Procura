import { listHistory } from '../api/approvals'
import type { ApprovalStep } from '../api/types'
import { formatDateTime } from '../lib/format'
import { usePaged } from '../lib/hooks'
import { ROLE_LABEL } from '../nav'
import { DataTable } from './DataTable'
import type { Column } from './DataTable'
import { StatusBadge } from './ui'

export function ApprovalHistoryTable() {
  const history = usePaged<ApprovalStep>((page) => listHistory(page, 10), [])

  const columns: Column<ApprovalStep>[] = [
    {
      key: 'requisition',
      header: 'Approval step',
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900">Level {row.levelNo}</p>
          <p className="text-[11px] text-slate-500">
            {ROLE_LABEL[row.approverRole] ?? row.approverRole} · {row.approver?.fullName ?? 'unassigned'}
          </p>
        </div>
      ),
    },
    { key: 'status', header: 'Decision', render: (row) => <StatusBadge status={row.status} /> },
    {
      key: 'comment',
      header: 'Comment',
      render: (row) => <span className="text-xs text-slate-600">{row.comments || '—'}</span>,
    },
    {
      key: 'acted',
      header: 'Decided',
      render: (row) => <span className="text-xs text-slate-500">{formatDateTime(row.actedAt)}</span>,
    },
    {
      key: 'due',
      header: 'Was due',
      render: (row) => <span className="text-xs text-slate-500">{formatDateTime(row.dueDate)}</span>,
    },
  ]

  return (
    <DataTable
      columns={columns}
      rows={history.data?.content ?? []}
      rowKey={(row) => row.stepId}
      loading={history.loading}
      error={history.error}
      onRetry={history.reload}
      emptyTitle="No decisions yet"
      emptyDescription="Approvals and rejections you have made appear here."
      meta={history.data}
      onPageChange={history.setPage}
    />
  )
}
