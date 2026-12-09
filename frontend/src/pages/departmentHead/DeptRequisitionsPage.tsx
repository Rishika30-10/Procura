import { useNavigate } from 'react-router-dom'
import { departmentRequisitions } from '../../api/requisitions'
import type { Requisition } from '../../api/types'
import { DataTable } from '../../components/DataTable'
import type { Column } from '../../components/DataTable'
import { Badge, PageHeader, StatusBadge } from '../../components/ui'
import { formatDate, money } from '../../lib/format'
import { useDocumentTitle, usePaged } from '../../lib/hooks'

export default function DeptRequisitionsPage() {
  useDocumentTitle('Department requisitions')
  const navigate = useNavigate()
  const list = usePaged<Requisition>((page) => departmentRequisitions(page, 10), [])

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
      header: 'Amount',
      align: 'right',
      render: (row) => <span className="font-medium">{money(row.totalAmount)}</span>,
    },
    { key: 'priority', header: 'Priority', render: (row) => <Badge tone="slate">{row.priority}</Badge> },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    {
      key: 'requiredBy',
      header: 'Required by',
      render: (row) => <span className="text-xs text-slate-600">{formatDate(row.requiredByDate)}</span>,
    },
  ]

  return (
    <div>
      <PageHeader
        title="Department requisitions"
        description="All requisitions raised in your department, regardless of approval level."
      />
      <DataTable
        columns={columns}
        rows={list.data?.content ?? []}
        rowKey={(row) => row.prId}
        loading={list.loading}
        error={list.error}
        onRetry={list.reload}
        onRowClick={(row) => navigate(`/department-head/requisitions/${row.prId}`)}
        emptyTitle="No department requisitions"
        emptyDescription="Requisitions raised by your department's employees appear here."
        meta={list.data}
        onPageChange={list.setPage}
      />
    </div>
  )
}
