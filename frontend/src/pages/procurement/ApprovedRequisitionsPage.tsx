import { Link } from 'react-router-dom'
import { approvedRequisitions } from '../../api/requisitions'
import type { Requisition } from '../../api/types'
import { DataTable } from '../../components/DataTable'
import type { Column } from '../../components/DataTable'
import { Badge, Button, PageHeader, StatusBadge } from '../../components/ui'
import { formatDate, money } from '../../lib/format'
import { useDocumentTitle, usePaged } from '../../lib/hooks'

export default function ApprovedRequisitionsPage() {
  useDocumentTitle('Approved requisitions')
  const list = usePaged<Requisition>((page) => approvedRequisitions(page, 10), [])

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
      key: 'department',
      header: 'Department',
      render: (row) => (
        <div>
          <p className="text-slate-800">{row.department.name}</p>
          <p className="text-[11px] text-slate-400">{row.requester.fullName}</p>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Approved value',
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
    {
      key: 'action',
      header: '',
      align: 'right',
      render: (row) => (
        <Link to={`/procurement/purchase-orders/create?prId=${row.prId}`} onClick={(event) => event.stopPropagation()}>
          <Button size="sm">Create PO</Button>
        </Link>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title="Approved requisitions"
        description="Requisitions that cleared every approval level and are ready to become purchase orders."
      />
      <DataTable
        columns={columns}
        rows={list.data?.content ?? []}
        rowKey={(row) => row.prId}
        loading={list.loading}
        error={list.error}
        onRetry={list.reload}
        emptyTitle="Nothing approved is waiting for a PO"
        emptyDescription="Once a requisition is fully approved and still has no purchase order, it appears here."
        meta={list.data}
        onPageChange={list.setPage}
      />
    </div>
  )
}
