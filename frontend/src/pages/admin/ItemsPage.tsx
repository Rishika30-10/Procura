import { useState } from 'react'
import { ApiError } from '../../api/client'
import { createItem, listCategories, listItems, setItemActive, updateItem } from '../../api/masterData'
import type { Item } from '../../api/types'
import { DataTable } from '../../components/DataTable'
import type { Column } from '../../components/DataTable'
import {
  Button,
  Card,
  Field,
  FormError,
  Input,
  Modal,
  PageHeader,
  RowAction,
  Select,
  StatusBadge,
} from '../../components/ui'
import { useToast } from '../../components/Toast'
import { money } from '../../lib/format'
import { useAsync, useDocumentTitle, usePaged } from '../../lib/hooks'

export default function ItemsPage() {
  useDocumentTitle('Items')
  const toast = useToast()
  const categories = useAsync(() => listCategories(), [])

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState<number | ''>('')
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState<Item | null>(null)
  const [name, setName] = useState('')
  const [unit, setUnit] = useState('Nos')
  const [standardPrice, setStandardPrice] = useState('0')
  const [formCategoryId, setFormCategoryId] = useState<number | ''>('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ApiError | null>(null)

  const list = usePaged<Item>(
    (page) => listItems({ search: search || undefined, categoryId: categoryId || undefined, page, size: 10 }),
    [search, categoryId],
  )

  const openCreate = () => {
    setName('')
    setUnit('Nos')
    setStandardPrice('0')
    setFormCategoryId('')
    setError(null)
    setCreating(true)
  }

  const openEdit = (item: Item) => {
    setName(item.name)
    setUnit(item.unit)
    setStandardPrice(String(item.standardPrice))
    setFormCategoryId(item.category?.categoryId ?? '')
    setError(null)
    setEditing(item)
  }

  const save = async () => {
    if (!name.trim() || formCategoryId === '' || !unit.trim()) {
      setError(new ApiError('Name, category and unit are required.', 400))
      return
    }
    if (Number(standardPrice) < 0 || Number.isNaN(Number(standardPrice))) {
      setError(new ApiError('Standard price must be a non-negative number.', 400))
      return
    }
    setBusy(true)
    setError(null)
    const payload = {
      name: name.trim(),
      categoryId: Number(formCategoryId),
      unit: unit.trim(),
      standardPrice: Number(standardPrice),
    }
    try {
      if (editing) {
        await updateItem(editing.itemId, payload)
        toast.success('Item updated', payload.name)
        setEditing(null)
      } else {
        await createItem(payload)
        toast.success('Item created', payload.name)
        setCreating(false)
      }
      list.reload()
    } catch (caught) {
      const apiError = caught instanceof ApiError ? caught : new ApiError('Could not save the item.', 0)
      setError(apiError)
      toast.error('Could not save item', apiError.message)
    } finally {
      setBusy(false)
    }
  }

  const toggleActive = async (item: Item) => {
    try {
      await setItemActive(item.itemId, !item.isActive)
      toast.success('Item status updated', `${item.name} is now ${item.isActive ? 'inactive' : 'active'}.`)
      list.reload()
    } catch (caught) {
      toast.error('Could not change item status', caught instanceof ApiError ? caught.message : undefined)
    }
  }

  const columns: Column<Item>[] = [
    {
      key: 'name',
      header: 'Item',
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900">{row.name}</p>
          <p className="text-[11px] text-slate-500">{row.category?.name ?? 'Uncategorised'}</p>
        </div>
      ),
    },
    { key: 'unit', header: 'Unit', render: (row) => row.unit },
    { key: 'price', header: 'Standard price', align: 'right', render: (row) => money(row.standardPrice) },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.isActive ? 'Active' : 'Inactive'} />,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <div className="flex justify-end gap-2">
          <RowAction kind="edit" onClick={() => openEdit(row)}>
            Edit
          </RowAction>
          <RowAction kind={row.isActive ? 'danger' : 'activate'} onClick={() => toggleActive(row)}>
            {row.isActive ? 'Deactivate' : 'Activate'}
          </RowAction>
        </div>
      ),
    },
  ]

  const form = (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Name" htmlFor="item-name" required className="sm:col-span-2">
        <Input id="item-name" value={name} onChange={(event) => setName(event.target.value)} />
      </Field>
      <Field label="Category" htmlFor="item-category" required>
        <Select
          id="item-category"
          value={formCategoryId}
          onChange={(event) => setFormCategoryId(event.target.value ? Number(event.target.value) : '')}
        >
          <option value="">Select a category…</option>
          {(categories.data ?? []).map((category) => (
            <option key={category.categoryId} value={category.categoryId}>
              {category.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Unit" htmlFor="item-unit" required hint="e.g. Nos, Ream, Licence">
        <Input id="item-unit" value={unit} onChange={(event) => setUnit(event.target.value)} />
      </Field>
      <Field label="Standard price" htmlFor="item-price" required>
        <Input
          id="item-price"
          type="number"
          min={0}
          step="0.01"
          value={standardPrice}
          onChange={(event) => setStandardPrice(event.target.value)}
        />
      </Field>
      {error ? (
        <div className="sm:col-span-2">
          <FormError error={error} />
        </div>
      ) : null}
    </div>
  )

  return (
    <div>
      <PageHeader
        title="Items"
        description="Catalog items and their standard prices. Inactive items stay searchable but cannot be requested."
        actions={<Button onClick={openCreate}>New item</Button>}
      />

      <Card className="mb-4">
        <form
          className="grid gap-3 sm:grid-cols-[2fr_1fr_auto]"
          onSubmit={(event) => {
            event.preventDefault()
            setSearch(searchInput.trim())
          }}
        >
          <Field label="Search" htmlFor="items-search">
            <Input
              id="items-search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Item name…"
            />
          </Field>
          <Field label="Category" htmlFor="items-category">
            <Select
              id="items-category"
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
        rows={list.data?.content ?? []}
        rowKey={(row) => row.itemId}
        loading={list.loading}
        error={list.error}
        onRetry={list.reload}
        emptyTitle="No items match this filter"
        emptyAction={<Button onClick={openCreate}>New item</Button>}
        meta={list.data}
        onPageChange={list.setPage}
      />

      <Modal
        open={creating}
        title="Create item"
        onClose={() => setCreating(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreating(false)}>
              Cancel
            </Button>
            <Button loading={busy} onClick={save}>
              Create
            </Button>
          </>
        }
      >
        {form}
      </Modal>

      <Modal
        open={editing !== null}
        title={editing ? `Edit ${editing.name}` : 'Edit item'}
        onClose={() => setEditing(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button loading={busy} onClick={save}>
              Save changes
            </Button>
          </>
        }
      >
        {form}
      </Modal>
    </div>
  )
}
