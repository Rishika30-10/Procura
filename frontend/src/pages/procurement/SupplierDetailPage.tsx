import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ApiError } from '../../api/client'
import { getSupplier, listPerformance, setSupplierStatus } from '../../api/suppliers'
import type { SupplierStatus } from '../../api/types'
import { DocumentList } from '../../components/DocumentList'
import { DataTable } from '../../components/DataTable'
import {
  Button,
  Card,
  DetailRow,
  ErrorState,
  Field,
  LoadingBlock,
  PageHeader,
  Select,
  StatusBadge,
  Tabs,
} from '../../components/ui'
import { useToast } from '../../components/Toast'
import { formatDate } from '../../lib/format'
import { useAsync, useDocumentTitle, usePaged } from '../../lib/hooks'
import { SUPPLIER_STATUSES } from '../../lib/status'

type Tab = 'overview' | 'documents' | 'performance'

function PerformanceTab({ supplierId }: { supplierId: number }) {
  const performance = usePaged<Record<string, unknown>>(
    (page) => listPerformance(supplierId, page, 10),
    [supplierId],
  )
  const rows = performance.data?.content ?? []
  const keys = rows.length > 0 ? Object.keys(rows[0]).slice(0, 8) : []

  if (!performance.loading && !performance.error && rows.length === 0) {
    return (
      <Card>
        <p className="text-sm font-semibold text-slate-900">No performance reviews</p>
        <p className="mt-1 text-xs leading-5 text-slate-500">
          Reviews recorded against this supplier appear here. The API contract does not define the request body for
          creating a review, so this screen only reads them.
        </p>
      </Card>
    )
  }

  return (
    <DataTable
      columns={keys.map((key) => ({
        key,
        header: key.replaceAll('_', ' '),
        render: (row: Record<string, unknown>) => {
          const value = row[key]
          if (value === null || value === undefined) return '—'
          if (typeof value === 'object') return JSON.stringify(value)
          return String(value)
        },
      }))}
      rows={rows}
      rowKey={(row) => String(row.reviewId ?? row.performanceId ?? JSON.stringify(row))}
      loading={performance.loading}
      error={performance.error}
      onRetry={performance.reload}
      emptyTitle="No performance reviews"
      meta={performance.data}
      onPageChange={performance.setPage}
    />
  )
}

export default function SupplierDetailPage({ basePath }: { basePath: string }) {
  const { supplierId } = useParams<{ supplierId: string }>()
  useDocumentTitle('Supplier detail')
  const toast = useToast()
  const [tab, setTab] = useState<Tab>('overview')
  const [status, setStatus] = useState<SupplierStatus | ''>('')
  const [busy, setBusy] = useState(false)

  const supplier = useAsync(async () => {
    if (!supplierId) return null
    const data = await getSupplier(supplierId)
    setStatus(data.status)
    return data
  }, [supplierId])

  if (supplier.loading) return <LoadingBlock label="Loading supplier…" />
  if (supplier.error) return <ErrorState error={supplier.error} onRetry={supplier.reload} />
  if (!supplier.data) return null

  const record = supplier.data

  const changeStatus = async () => {
    if (!status || status === record.status) return
    setBusy(true)
    try {
      await setSupplierStatus(record.supplierId, status)
      toast.success('Supplier status updated', `${record.name} is now ${status}.`)
      supplier.reload()
    } catch (caught) {
      toast.error('Could not update status', caught instanceof ApiError ? caught.message : undefined)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <div className="mb-4">
        <Link to={basePath} className="text-xs font-medium text-slate-500 hover:text-slate-800">
          ← Supplier directory
        </Link>
      </div>

      <PageHeader
        title={record.name}
        description={`${record.contactPerson ?? 'No contact'} · registered ${formatDate(record.registeredOn)}`}
        actions={
          <div className="flex items-end gap-2">
            <Field label="Status" htmlFor="supplier-status-change">
              <Select
                id="supplier-status-change"
                value={status}
                onChange={(event) => setStatus(event.target.value as SupplierStatus)}
              >
                {SUPPLIER_STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </Select>
            </Field>
            <Button variant="edit" loading={busy} disabled={status === record.status} onClick={changeStatus}>
              Update
            </Button>
          </div>
        }
      />

      <div className="mb-4 flex items-center gap-2">
        <StatusBadge status={record.status} />
        <span className="text-xs text-slate-500">
          Only ACTIVE suppliers can be used on a purchase order.
        </span>
      </div>

      <div className="mb-4">
        <Tabs
          tabs={[
            { value: 'overview', label: 'Overview' },
            { value: 'documents', label: 'Documents' },
            { value: 'performance', label: 'Performance' },
          ]}
          value={tab}
          onChange={setTab}
        />
      </div>

      {tab === 'overview' ? (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <h2 className="mb-2 text-sm font-semibold text-slate-900">Contact</h2>
            <dl>
              <DetailRow label="Contact person">{record.contactPerson ?? '—'}</DetailRow>
              <DetailRow label="Email">{record.email ?? '—'}</DetailRow>
              <DetailRow label="Phone">{record.phone ?? '—'}</DetailRow>
              <DetailRow label="Address">{record.address ?? '—'}</DetailRow>
              <DetailRow label="Tax ID">{record.taxId ?? '—'}</DetailRow>
              <DetailRow label="Rating">
                {record.rating === null || record.rating === undefined ? '—' : record.rating.toFixed(1)}
              </DetailRow>
            </dl>
          </Card>
          <Card>
            <h2 className="mb-2 text-sm font-semibold text-slate-900">Supply categories</h2>
            <div className="flex flex-wrap gap-1.5">
              {(record.categories ?? []).length === 0 ? (
                <p className="text-xs text-slate-500">No categories linked.</p>
              ) : null}
              {(record.categories ?? []).map((category) => (
                <span
                  key={category.categoryId}
                  className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700"
                >
                  {category.name}
                </span>
              ))}
            </div>
          </Card>
        </div>
      ) : null}

      {tab === 'documents' ? <DocumentList supplierId={record.supplierId} canEdit /> : null}
      {tab === 'performance' ? <PerformanceTab supplierId={record.supplierId} /> : null}
    </div>
  )
}
