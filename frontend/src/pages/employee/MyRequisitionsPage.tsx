import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { myRequisitions } from '../../api/requisitions'
import type { RequisitionStatus } from '../../api/types'
import { DataTable } from '../../components/DataTable'
import type { Column } from '../../components/DataTable'
import { Badge, Button, PageHeader, StatusBadge, Tabs } from '../../components/ui'
import { formatDate, money } from '../../lib/format'
import { useDocumentTitle, usePaged } from '../../lib/hooks'
import type { Requisition } from '../../api/types'

const FILTERS: Array<{ value: RequisitionStatus | ''; label: string }> = [
  { value: '', label: 'All' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'IN_APPROVAL', label: 'In approval' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'PO_CREATED', label: 'PO created' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

export default function MyRequisitionsPage() {
  useDocumentTitle('My requisitions')
  const navigate = useNavigate()
  const [status, setStatus] = useState<RequisitionStatus | ''>('')
  const list = usePaged<Requisition>(
    (page) => myRequisitions({ status: status || undefined, page, size: 10 }),
    [status],
  )

  const columns: Column<Requisition>[] = [
    {
      key: 'pr',
      header: 'Requisition',
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900">{row.prNumber}</p>
          <p className="text-[11px] text-slate-500">{row.title}</p>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      render: (row) => <span className="font-semibold text-slate-900">{money(row.totalAmount)}</span>,
    },
    { key: 'priority', header: 'Priority', render: (row) => <Badge tone="slate">{row.priority}</Badge> },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    {
      key: 'requiredBy',
      header: 'Required by',
      render: (row) => <span className="text-xs text-slate-600">{formatDate(row.requiredByDate)}</span>,
    },
    {
      key: 'created',
      header: 'Raised',
      render: (row) => <span className="text-xs text-slate-500">{formatDate(row.createdAt)}</span>,
    },
  ]

  return (
    <div>
      <PageHeader
        title="My requisitions"
        description="Every requisition you raised, with its approval and purchase order progress."
        actions={
          <Link to="/employee/requisitions/create">
            <Button>New requisition</Button>
          </Link>
        }
      />

      <div className="mb-4">
        <Tabs
          tabs={FILTERS.map((filter) => ({ value: filter.value, label: filter.label }))}
          value={status}
          onChange={setStatus}
        />
      </div>

      <DataTable
        columns={columns}
        rows={list.data?.content ?? []}
        rowKey={(row) => row.prId}
        loading={list.loading}
        error={list.error}
        onRetry={list.reload}
        onRowClick={(row) => navigate(`/employee/requisitions/${row.prId}`)}
        emptyTitle="No requisitions in this state"
        emptyDescription="Create a new requisition or change the status filter."
        meta={list.data}
        onPageChange={list.setPage}
      />
    </div>
  )
}
