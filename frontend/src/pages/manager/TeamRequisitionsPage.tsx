import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { teamRequisitions } from '../../api/requisitions'
import type { Requisition, RequisitionStatus } from '../../api/types'
import { DataTable } from '../../components/DataTable'
import type { Column } from '../../components/DataTable'
import { Badge, PageHeader, StatusBadge, Tabs } from '../../components/ui'
import { formatDate, money } from '../../lib/format'
import { useDocumentTitle, usePaged } from '../../lib/hooks'

const FILTERS: Array<{ value: RequisitionStatus | ''; label: string }> = [
  { value: '', label: 'All' },
  { value: 'IN_APPROVAL', label: 'In approval' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'PO_CREATED', label: 'PO created' },
]

export default function TeamRequisitionsPage() {
  useDocumentTitle('Team requisitions')
  const navigate = useNavigate()
  const [status, setStatus] = useState<RequisitionStatus | ''>('')
  const list = usePaged<Requisition>(
    (page) => teamRequisitions({ status: status || undefined, page, size: 10 }),
    [status],
  )

  const columns: Column<Requisition>[] = [
    {
      key: 'requisition',
      header: 'Requisition',
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900">{row.prNumber}</p>
          <p className="text-[11px] text-slate-500">{row.title}</p>
        </div>
      ),
    },
    {
      key: 'requester',
      header: 'Requester',
      render: (row) => (
        <div>
          <p className="text-slate-800">{row.requester.fullName}</p>
          <p className="text-[11px] text-slate-400">{row.requester.email}</p>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Total',
      align: 'right',
      render: (row) => <span className="font-medium">{money(row.totalAmount)}</span>,
    },
    { key: 'priority', header: 'Priority', render: (row) => <Badge tone="slate">{row.priority}</Badge> },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    {
      key: 'created',
      header: 'Raised',
      render: (row) => <span className="text-xs text-slate-500">{formatDate(row.createdAt)}</span>,
    },
  ]

  return (
    <div>
      <PageHeader
        title="Team requisitions"
        description="Requisitions raised by your direct reports, across every status."
      />
      <div className="mb-4">
        <Tabs tabs={FILTERS} value={status} onChange={setStatus} />
      </div>
      <DataTable
        columns={columns}
        rows={list.data?.content ?? []}
        rowKey={(row) => row.prId}
        loading={list.loading}
        error={list.error}
        onRetry={list.reload}
        onRowClick={(row) => navigate(`/manager/approvals/${row.prId}`)}
        emptyTitle="No team requisitions"
        emptyDescription="Direct reports' requisitions appear here once they create one."
        meta={list.data}
        onPageChange={list.setPage}
      />
    </div>
  )
}
