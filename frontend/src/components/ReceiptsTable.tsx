import { Link } from 'react-router-dom'
import type { GoodsReceipt } from '../api/types'
import { formatDate, formatDateTime } from '../lib/format'
import { DataTable } from './DataTable'
import type { Column } from './DataTable'
import type { ApiError } from '../api/client'

export function ReceiptsTable({
  receipts,
  loading = false,
  error = null,
  onRetry,
  poLinkBase,
  showPo = true,
  emptyTitle = 'No goods receipts yet',
  meta,
  onPageChange,
}: {
  receipts: GoodsReceipt[]
  loading?: boolean
  error?: ApiError | null
  onRetry?: () => void
  poLinkBase?: string
  showPo?: boolean
  emptyTitle?: string
  meta?: { page: number; totalPages: number; totalElements: number; size: number } | null
  onPageChange?: (page: number) => void
}) {
  const columns: Column<GoodsReceipt>[] = [
    {
      key: 'receiptNumber',
      header: 'Receipt',
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900">{row.receiptNumber}</p>
          <p className="text-[11px] text-slate-400">{formatDateTime(row.createdAt)}</p>
        </div>
      ),
    },
    ...(showPo
      ? [
          {
            key: 'po',
            header: 'Purchase order',
            render: (row: GoodsReceipt) =>
              poLinkBase ? (
                <Link
                  to={`${poLinkBase}/${row.poId}`}
                  className="font-medium text-[#059669] hover:underline"
                  onClick={(event) => event.stopPropagation()}
                >
                  {row.poNumber ?? `PO #${row.poId}`}
                </Link>
              ) : (
                <span>{row.poNumber ?? `PO #${row.poId}`}</span>
              ),
          },
        ]
      : []),
    {
      key: 'receivedDate',
      header: 'Received',
      render: (row) => formatDate(row.receivedDate),
    },
    {
      key: 'receivedBy',
      header: 'Received by',
      render: (row) => (
        <div>
          <p className="text-slate-800">{row.receivedBy?.fullName ?? '—'}</p>
          <p className="text-[11px] text-slate-400">{row.receivedBy?.email ?? ''}</p>
        </div>
      ),
    },
    {
      key: 'items',
      header: 'Lines',
      align: 'right',
      render: (row) => row.items?.length ?? 0,
    },
    {
      key: 'deliveryNoteNo',
      header: 'Delivery note',
      render: (row) => row.deliveryNoteNo || '—',
    },
    {
      key: 'remarks',
      header: 'Remarks',
      render: (row) => <span className="text-xs text-slate-600">{row.remarks || '—'}</span>,
    },
  ]

  return (
    <DataTable
      columns={columns}
      rows={receipts}
      rowKey={(row) => row.receiptId}
      loading={loading}
      error={error}
      onRetry={onRetry}
      emptyTitle={emptyTitle}
      emptyDescription="Partial deliveries are recorded here; a purchase order only becomes received once every line is complete."
      meta={meta}
      onPageChange={onPageChange}
    />
  )
}
