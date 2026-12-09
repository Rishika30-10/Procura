import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { listSuppliers } from '../../api/suppliers'
import type { Supplier, SupplierStatus } from '../../api/types'
import { DataTable } from '../../components/DataTable'
import type { Column } from '../../components/DataTable'
import { Button, Card, Field, Input, PageHeader, Select, StatusBadge } from '../../components/ui'
import { useDocumentTitle, usePaged } from '../../lib/hooks'
import { SUPPLIER_STATUSES } from '../../lib/status'

export default function SuppliersPage({ basePath }: { basePath: string }) {
  useDocumentTitle('Suppliers')
  const navigate = useNavigate()
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<SupplierStatus | ''>('')

  const list = usePaged<Supplier>(
    (page) => listSuppliers({ search: search || undefined, status: status || undefined, page, size: 10 }),
    [search, status],
  )

  const columns: Column<Supplier>[] = [
    {
      key: 'name',
      header: 'Supplier',
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900">{row.name}</p>
          <p className="text-[11px] text-slate-500">{row.contactPerson ?? '—'}</p>
        </div>
      ),
    },
    {
      key: 'contact',
      header: 'Contact',
      render: (row) => (
        <div>
          <p className="text-xs text-slate-700">{row.email ?? '—'}</p>
          <p className="text-[11px] text-slate-400">{row.phone ?? ''}</p>
        </div>
      ),
    },
    {
      key: 'categories',
      header: 'Categories',
      render: (row) => (
        <div className="flex flex-wrap gap-1">
          {(row.categories ?? []).length === 0 ? '—' : null}
          {(row.categories ?? []).map((category) => (
            <span key={category.categoryId} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
              {category.name}
            </span>
          ))}
        </div>
      ),
    },
    {
      key: 'taxId',
      header: 'Tax ID',
      render: (row) => <span className="text-xs text-slate-600">{row.taxId ?? '—'}</span>,
    },
    {
      key: 'rating',
      header: 'Rating',
      align: 'right',
      render: (row) => (row.rating === null || row.rating === undefined ? '—' : row.rating.toFixed(1)),
    },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
  ]

  return (
    <div>
      <PageHeader
        title="Supplier directory"
        description="Onboard suppliers, keep compliance documents current and track performance."
        actions={
          <Link to={`${basePath}/create`}>
            <Button>Add supplier</Button>
          </Link>
        }
      />

      <Card className="mb-4">
        <form
          className="grid gap-3 sm:grid-cols-[2fr_1fr_auto]"
          onSubmit={(event) => {
            event.preventDefault()
            setSearch(searchInput.trim())
          }}
        >
          <Field label="Search" htmlFor="supplier-search">
            <Input
              id="supplier-search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Name, contact or email…"
            />
          </Field>
          <Field label="Status" htmlFor="supplier-status">
            <Select
              id="supplier-status"
              value={status}
              onChange={(event) => setStatus(event.target.value as SupplierStatus | '')}
            >
              <option value="">All statuses</option>
              {SUPPLIER_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {value.charAt(0) + value.slice(1).toLowerCase()}
                </option>
              ))}
            </Select>
          </Field>
          <div className="flex items-end">
            <Button type="submit" variant="secondary">
              Apply
            </Button>
          </div>
        </form>
      </Card>

      <DataTable
        columns={columns}
        rows={list.data?.content ?? []}
        rowKey={(row) => row.supplierId}
        loading={list.loading}
        error={list.error}
        onRetry={list.reload}
        onRowClick={(row) => navigate(`${basePath}/${row.supplierId}`)}
        emptyTitle="No suppliers match this filter"
        emptyDescription="Add a supplier, or clear the search and status filters."
        meta={list.data}
        onPageChange={list.setPage}
      />
    </div>
  )
}
