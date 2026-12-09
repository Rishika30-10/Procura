import { useState } from 'react'
import { Link } from 'react-router-dom'
import { listCategories, listItems } from '../../api/masterData'
import { DataTable } from '../../components/DataTable'
import type { Column } from '../../components/DataTable'
import { Button, Card, Field, Input, PageHeader, Select, StatusBadge } from '../../components/ui'
import { money } from '../../lib/format'
import { useAsync, useDocumentTitle, usePaged } from '../../lib/hooks'
import type { Item } from '../../api/types'

export default function BrowseItemsPage() {
  useDocumentTitle('Browse items')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState<number | ''>('')

  const categories = useAsync(() => listCategories(), [])
  const items = usePaged<Item>(
    (page) => listItems({ search: search || undefined, categoryId: categoryId || undefined, page, size: 10 }),
    [search, categoryId],
  )

  const columns: Column<Item>[] = [
    {
      key: 'name',
      header: 'Item',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-800">{row.name}</p>
          <p className="text-[11px] text-slate-400">
            {row.category?.name ?? 'Uncategorised'} · {row.unit}
          </p>
        </div>
      ),
    },
    {
      key: 'standardPrice',
      header: 'Standard price',
      align: 'right',
      render: (row) => money(row.standardPrice),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.isActive ? 'Active' : 'Inactive'} />,
    },
    {
      key: 'action',
      header: '',
      align: 'right',
      render: (row) =>
        row.isActive ? (
          <Link to={`/employee/requisitions/create?itemId=${row.itemId}`}>
            <Button size="sm" variant="secondary">
              Request
            </Button>
          </Link>
        ) : null,
    },
  ]

  return (
    <div>
      <PageHeader
        title="Browse items"
        description="Catalog items with a standard price. Pick one to start a requisition, or enter a free-text item there."
        actions={
          <Link to="/employee/requisitions/create">
            <Button>New requisition</Button>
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
          <Field label="Search" htmlFor="item-search">
            <Input
              id="item-search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Item name…"
            />
          </Field>
          <Field label="Category" htmlFor="item-category">
            <Select
              id="item-category"
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value ? Number(event.target.value) : '')}
            >
              <option value="">All categories</option>
              {(categories.data ?? []).map((category) => (
                <option key={category.categoryId} value={category.categoryId}>
                  {category.name}
                </option>
              ))}
            </Select>
          </Field>
          <div className="flex items-end">
            <Button type="submit" variant="secondary">
              Search
            </Button>
          </div>
        </form>
      </Card>

      <DataTable
        columns={columns}
        rows={items.data?.content ?? []}
        rowKey={(row) => row.itemId}
        loading={items.loading}
        error={items.error}
        onRetry={items.reload}
        emptyTitle="No items match this filter"
        emptyDescription="Try a different search term, or ask an administrator to add the item to the catalog."
        meta={items.data}
        onPageChange={items.setPage}
      />
    </div>
  )
}
