import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { listPurchaseOrders, trackingPurchaseOrders } from '../../api/purchaseOrders'
import type { PoStatus, PurchaseOrder } from '../../api/types'
import { DataTable } from '../../components/DataTable'
import type { Column } from '../../components/DataTable'
import { Button, Card, Field, PageHeader, Select, StatusBadge, Tabs } from '../../components/ui'
import { formatDate, money, number } from '../../lib/format'
import { useDocumentTitle, usePaged } from '../../lib/hooks'
import { PO_STATUSES } from '../../lib/status'

type View = 'all' | 'tracking'

export default function PurchaseOrdersPage() {
  useDocumentTitle('Purchase orders')
  const navigate = useNavigate()
  const [view, setView] = useState<View>('all')
  const [status, setStatus] = useState<PoStatus | ''>('')

  const list = usePaged<PurchaseOrder>(
    (page) =>
      view === 'tracking'
        ? trackingPurchaseOrders(page, 10)
        : listPurchaseOrders({ status: status || undefined, page, size: 10 }),
    [view, status],
  )

  const columns: Column<PurchaseOrder>[] = [
    {
      key: 'po',
      header: 'Purchase order',
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900">{row.poNumber}</p>
          <p className="text-[11px] text-slate-500">{row.prNumber ?? `PR #${row.prId}`}</p>
        </div>
      ),
    },
    {
      key: 'supplier',
      header: 'Supplier',
      render: (row) => <span className="text-slate-700">{row.supplier?.name ?? '—'}</span>,
    },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    {
      key: 'orderDate',
      header: 'Ordered',
      render: (row) => <span className="text-xs text-slate-600">{formatDate(row.orderDate)}</span>,
    },
    {
      key: 'expected',
      header: 'Expected',
      render: (row) => <span className="text-xs text-slate-600">{formatDate(row.expectedDeliveryDate)}</span>,
    },
    {
      key: 'received',
      header: 'Received',
      align: 'right',
      render: (row) => {
        const ordered = (row.items ?? []).reduce((sum, item) => sum + item.quantityOrdered, 0)
        const received = (row.items ?? []).reduce((sum, item) => sum + (item.quantityReceived ?? 0), 0)
        return (
          <span className="text-xs text-slate-600">
            {number(received)} / {number(ordered)}
          </span>
        )
      },
    },
    {
      key: 'total',
      header: 'Value',
      align: 'right',
      render: (row) => <span className="font-medium">{money(row.totalAmount)}</span>,
    },
  ]

  return (
    <div>
      <PageHeader
        title="Purchase orders"
        description="Generate, send and close purchase orders, and follow delivery progress."
        actions={
          <Link to="/procurement/requisitions/approved">
            <Button>Create from approved PR</Button>
          </Link>
        }
      />

      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <Tabs
          tabs={[
            { value: 'all', label: 'All orders' },
            { value: 'tracking', label: 'Delivery tracking' },
          ]}
          value={view}
          onChange={setView}
        />
        {view === 'all' ? (
          <Card className="py-2">
            <Field label="Status filter" htmlFor="po-status">
              <Select
                id="po-status"
                value={status}
                onChange={(event) => setStatus(event.target.value as PoStatus | '')}
                className="w-48"
              >
                <option value="">All statuses</option>
                {PO_STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {value.replaceAll('_', ' ')}
                  </option>
                ))}
              </Select>
            </Field>
          </Card>
        ) : null}
      </div>

      <DataTable
        columns={columns}
        rows={list.data?.content ?? []}
        rowKey={(row) => row.poId}
        loading={list.loading}
        error={list.error}
        onRetry={list.reload}
        onRowClick={(row) => navigate(`/procurement/purchase-orders/${row.poId}`)}
        emptyTitle={view === 'tracking' ? 'No open purchase orders' : 'No purchase orders yet'}
        emptyDescription="Create one from an approved requisition."
        meta={list.data}
        onPageChange={list.setPage}
      />
    </div>
  )
}
