import { useState } from 'react'
import { ApiError } from '../../api/client'
import { createDepartment, listDepartments, updateDepartment } from '../../api/masterData'
import { listUsers } from '../../api/users'
import type { Department } from '../../api/types'
import { DataTable } from '../../components/DataTable'
import type { Column } from '../../components/DataTable'
import { Button, Field, FormError, Input, Modal, PageHeader, RowAction, Select, StatusBadge } from '../../components/ui'
import { useToast } from '../../components/Toast'
import { money } from '../../lib/format'
import { useAsync, useDocumentTitle } from '../../lib/hooks'

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')
}

export default function DepartmentsPage() {
  useDocumentTitle('Departments')
  const toast = useToast()
  const departments = useAsync(() => listDepartments(), [])
  const users = useAsync(() => listUsers(0, 200), [])

  const [editing, setEditing] = useState<Department | null>(null)
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [budgetLimit, setBudgetLimit] = useState('0')
  const [headUserId, setHeadUserId] = useState<number | ''>('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ApiError | null>(null)

  const openCreate = () => {
    setName('')
    setBudgetLimit('0')
    setHeadUserId('')
    setError(null)
    setCreating(true)
  }

  const openEdit = (department: Department) => {
    setName(department.name)
    setBudgetLimit(String(department.budgetLimit ?? 0))
    setHeadUserId(department.headUser?.userId ?? '')
    setError(null)
    setEditing(department)
  }

  const save = async () => {
    if (!name.trim()) {
      setError(new ApiError('Department name is required.', 400))
      return
    }
    if (Number(budgetLimit) < 0 || Number.isNaN(Number(budgetLimit))) {
      setError(new ApiError('Budget limit must be a non-negative number.', 400))
      return
    }
    setBusy(true)
    setError(null)
    const payload = {
      name: name.trim(),
      budgetLimit: Number(budgetLimit),
      headUserId: headUserId === '' ? null : Number(headUserId),
    }
    try {
      if (editing) {
        await updateDepartment(editing.departmentId, payload)
        toast.success('Department updated', payload.name)
        setEditing(null)
      } else {
        await createDepartment(payload)
        toast.success('Department created', payload.name)
        setCreating(false)
      }
      departments.reload()
    } catch (caught) {
      const apiError = caught instanceof ApiError ? caught : new ApiError('Could not save the department.', 0)
      setError(apiError)
      toast.error('Could not save department', apiError.message)
    } finally {
      setBusy(false)
    }
  }

  const columns: Column<Department>[] = [
    {
      key: 'name',
      header: 'Department',
      width: '30%',
      render: (row) => <span className="font-semibold text-slate-900">{row.name}</span>,
    },
    {
      key: 'budget',
      header: 'Budget limit',
      align: 'right',
      width: '18%',
      render: (row) => <span className="tabular-nums">{money(row.budgetLimit ?? 0)}</span>,
    },
    {
      key: 'head',
      header: 'Head',
      width: '26%',
      render: (row) =>
        row.headUser ? (
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#ECFDF5] text-[11px] font-semibold text-[#047857]">
              {initialsOf(row.headUser.fullName)}
            </span>
            <span className="truncate">{row.headUser.fullName}</span>
          </div>
        ) : (
          '—'
        ),
    },
    {
      key: 'status',
      header: 'Status',
      width: '14%',
      render: (row) => <StatusBadge status={row.isActive ? 'Active' : 'Inactive'} />,
    },
    {
      key: 'action',
      header: '',
      align: 'right',
      width: '120px',
      render: (row) => (
        <RowAction kind="edit" onClick={() => openEdit(row)}>
          Edit
        </RowAction>
      ),
    },
  ]

  const form = (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Name" htmlFor="dept-name" required className="sm:col-span-2">
        <Input id="dept-name" value={name} onChange={(event) => setName(event.target.value)} />
      </Field>
      <Field label="Budget limit" htmlFor="dept-budget" required hint="Used by the budget-variance report.">
        <Input
          id="dept-budget"
          type="number"
          min={0}
          step="0.01"
          value={budgetLimit}
          onChange={(event) => setBudgetLimit(event.target.value)}
        />
      </Field>
      <Field label="Department head" htmlFor="dept-head">
        <Select
          id="dept-head"
          value={headUserId}
          onChange={(event) => setHeadUserId(event.target.value ? Number(event.target.value) : '')}
        >
          <option value="">Not assigned</option>
          {(users.data?.content ?? []).map((user) => (
            <option key={user.userId} value={user.userId}>
              {user.fullName} ({user.email})
            </option>
          ))}
        </Select>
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
        title="Departments"
        description="Budget limits and the head of each department. Requisitions inherit the requester's department."
        actions={<Button onClick={openCreate}>New department</Button>}
      />

      <DataTable
        columns={columns}
        rows={departments.data ?? []}
        rowKey={(row) => row.departmentId}
        loading={departments.loading}
        error={departments.error}
        onRetry={departments.reload}
        emptyTitle="No departments"
        emptyAction={<Button onClick={openCreate}>New department</Button>}
      />

      <Modal
        open={creating}
        title="Create department"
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
        title={editing ? `Edit ${editing.name}` : 'Edit department'}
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
