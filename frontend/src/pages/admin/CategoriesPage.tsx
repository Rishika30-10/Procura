import { useState } from 'react'
import { ApiError } from '../../api/client'
import { createCategory, listCategories, updateCategory } from '../../api/masterData'
import type { Category } from '../../api/types'
import { DataTable } from '../../components/DataTable'
import type { Column } from '../../components/DataTable'
import { Button, Field, FormError, Input, Modal, PageHeader, RowAction, Select, Textarea } from '../../components/ui'
import { useToast } from '../../components/Toast'
import { useAsync, useDocumentTitle } from '../../lib/hooks'

export default function CategoriesPage() {
  useDocumentTitle('Categories')
  const toast = useToast()
  const categories = useAsync(() => listCategories(), [])

  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [parentCategoryId, setParentCategoryId] = useState<number | ''>('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ApiError | null>(null)

  const openCreate = () => {
    setName('')
    setDescription('')
    setParentCategoryId('')
    setError(null)
    setCreating(true)
  }

  const openEdit = (category: Category) => {
    setName(category.name)
    setDescription(category.description ?? '')
    setParentCategoryId(category.parentCategoryId ?? '')
    setError(null)
    setEditing(category)
  }

  const save = async () => {
    if (!name.trim()) {
      setError(new ApiError('Category name is required.', 400))
      return
    }
    setBusy(true)
    setError(null)
    const payload = {
      name: name.trim(),
      description: description.trim(),
      parentCategoryId: parentCategoryId === '' ? null : Number(parentCategoryId),
    }
    try {
      if (editing) {
        await updateCategory(editing.categoryId, payload)
        toast.success('Category updated', payload.name)
        setEditing(null)
      } else {
        await createCategory(payload)
        toast.success('Category created', payload.name)
        setCreating(false)
      }
      categories.reload()
    } catch (caught) {
      const apiError = caught instanceof ApiError ? caught : new ApiError('Could not save the category.', 0)
      setError(apiError)
      toast.error('Could not save category', apiError.message)
    } finally {
      setBusy(false)
    }
  }

  const nameFor = (categoryId: number | null) =>
    categories.data?.find((category) => category.categoryId === categoryId)?.name ?? '—'

  const columns: Column<Category>[] = [
    { key: 'name', header: 'Category', render: (row) => <span className="font-semibold text-slate-900">{row.name}</span> },
    { key: 'description', header: 'Description', render: (row) => row.description ?? '—' },
    { key: 'parent', header: 'Parent', render: (row) => nameFor(row.parentCategoryId) },
    {
      key: 'action',
      header: '',
      align: 'right',
      render: (row) => (
        <RowAction kind="edit" onClick={() => openEdit(row)}>
          Edit
        </RowAction>
      ),
    },
  ]

  const form = (
    <div className="grid gap-3">
      <Field label="Name" htmlFor="category-name" required>
        <Input id="category-name" value={name} onChange={(event) => setName(event.target.value)} />
      </Field>
      <Field label="Parent category" htmlFor="category-parent" hint="Optional — use for sub-categories.">
        <Select
          id="category-parent"
          value={parentCategoryId}
          onChange={(event) => setParentCategoryId(event.target.value ? Number(event.target.value) : '')}
        >
          <option value="">Top level</option>
          {(categories.data ?? [])
            .filter((category) => category.categoryId !== editing?.categoryId)
            .map((category) => (
              <option key={category.categoryId} value={category.categoryId}>
                {category.name}
              </option>
            ))}
        </Select>
      </Field>
      <Field label="Description" htmlFor="category-description">
        <Textarea
          id="category-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
      </Field>
      {error ? <FormError error={error} /> : null}
    </div>
  )

  return (
    <div>
      <PageHeader
        title="Categories"
        description="Item categories drive catalog grouping and can take part in approval routing."
        actions={<Button onClick={openCreate}>New category</Button>}
      />
      <DataTable
        columns={columns}
        rows={categories.data ?? []}
        rowKey={(row) => row.categoryId}
        loading={categories.loading}
        error={categories.error}
        onRetry={categories.reload}
        emptyTitle="No categories"
        emptyAction={<Button onClick={openCreate}>New category</Button>}
      />

      <Modal
        open={creating}
        title="Create category"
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
        title={editing ? `Edit ${editing.name}` : 'Edit category'}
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
