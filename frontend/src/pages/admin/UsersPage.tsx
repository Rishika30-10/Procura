import { useState } from 'react'
import { ApiError } from '../../api/client'
import { createUser, listUsers, setUserStatus, updateUser } from '../../api/users'
import { getRoles, listDepartments } from '../../api/masterData'
import type { RoleResponse, UserResponse, UserStatus } from '../../api/types'
import { useAsync, useDocumentTitle, usePaged } from '../../lib/hooks'
import { useToast } from '../../components/Toast'
import { DataTable } from '../../components/DataTable'
import type { Column } from '../../components/DataTable'
import {
  Alert,
  Button,
  Field,
  FormError,
  Input,
  Modal,
  PageHeader,
  RowAction,
  Select,
  StatusBadge,
} from '../../components/ui'
import { USER_STATUSES } from '../../lib/status'

interface FormState {
  fullName: string
  email: string
  password: string
  departmentId: number | ''
  managerId: number | ''
  roleId: number | ''
}

const EMPTY: FormState = {
  fullName: '',
  email: '',
  password: '',
  departmentId: '',
  managerId: '',
  roleId: '',
}

export default function UsersPage() {
  useDocumentTitle('Users')
  const toast = useToast()
  const [editing, setEditing] = useState<UserResponse | null>(null)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState<FormState>(EMPTY)
  const [error, setError] = useState<ApiError | null>(null)
  const [busy, setBusy] = useState(false)
  const [statusBusy, setStatusBusy] = useState<number | null>(null)

  const list = usePaged<UserResponse>((page) => listUsers(page, 10), [])
  const departments = useAsync(() => listDepartments(), [])
  const roles = useAsync(() => getRoles(), [])
  const managers = useAsync(() => listUsers(0, 200), [])

  const openCreate = () => {
    setForm(EMPTY)
    setError(null)
    setCreating(true)
  }

  const openEdit = (user: UserResponse) => {
    setForm({
      fullName: user.fullName,
      email: user.email,
      password: '',
      departmentId: user.department?.departmentId ?? '',
      managerId: user.manager?.userId ?? '',
      roleId: '',
    })
    setError(null)
    setEditing(user)
  }

  const submitCreate = async () => {
    if (!form.fullName.trim() || !form.email.trim() || form.password.length < 6 || form.departmentId === '' || form.roleId === '') {
      setError(new ApiError('Name, email, a password of at least 6 characters, department and role are required.', 400))
      return
    }
    setBusy(true)
    setError(null)
    try {
      await createUser({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        departmentId: Number(form.departmentId),
        managerId: form.managerId === '' ? null : Number(form.managerId),
        roleId: Number(form.roleId),
      })
      toast.success('User created', form.email.trim())
      setCreating(false)
      list.reload()
    } catch (caught) {
      const apiError = caught instanceof ApiError ? caught : new ApiError('Could not create the user.', 0)
      setError(apiError)
      toast.error('Could not create user', apiError.message)
    } finally {
      setBusy(false)
    }
  }

  const submitEdit = async () => {
    if (!editing) return
    setBusy(true)
    setError(null)
    try {
      await updateUser(editing.userId, {
        fullName: form.fullName.trim(),
        departmentId: form.departmentId === '' ? null : Number(form.departmentId),
        managerId: form.managerId === '' ? null : Number(form.managerId),
      })
      toast.success('User updated', form.fullName.trim())
      setEditing(null)
      list.reload()
    } catch (caught) {
      const apiError = caught instanceof ApiError ? caught : new ApiError('Could not update the user.', 0)
      setError(apiError)
      toast.error('Could not update user', apiError.message)
    } finally {
      setBusy(false)
    }
  }

  const changeStatus = async (user: UserResponse, status: UserStatus) => {
    setStatusBusy(user.userId)
    try {
      await setUserStatus(user.userId, status)
      toast.success('Status updated', `${user.fullName} is now ${status}.`)
      list.reload()
    } catch (caught) {
      toast.error('Could not change status', caught instanceof ApiError ? caught.message : undefined)
    } finally {
      setStatusBusy(null)
    }
  }

  const columns: Column<UserResponse>[] = [
    {
      key: 'name',
      header: 'User',
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900">{row.fullName}</p>
          <p className="text-[11px] text-slate-500">{row.email}</p>
        </div>
      ),
    },
    {
      key: 'department',
      header: 'Department',
      render: (row) => <span className="text-xs text-slate-600">{row.department?.name ?? '—'}</span>,
    },
    {
      key: 'manager',
      header: 'Manager',
      render: (row) => <span className="text-xs text-slate-600">{row.manager?.fullName ?? '—'}</span>,
    },
    {
      key: 'roles',
      header: 'Roles',
      render: (row) => (
        <div className="flex flex-wrap gap-1">
          {row.roles.map((role) => (
            <span key={role} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
              {role}
            </span>
          ))}
        </div>
      ),
    },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1.5">
          <Select
            value={row.status}
            disabled={statusBusy === row.userId}
            onChange={(event) => changeStatus(row, event.target.value as UserStatus)}
            className="w-32 py-1 text-xs"
            aria-label={`Change status for ${row.fullName}`}
          >
            {USER_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </Select>
          <RowAction kind="edit" onClick={() => openEdit(row)}>
            Edit
          </RowAction>
        </div>
      ),
    },
  ]

  const roleOptions: RoleResponse[] = roles.data ?? []
  const departmentOptions = departments.data ?? []
  const managerOptions = (managers.data?.content ?? []).filter((user) => user.userId !== editing?.userId)

  const formFields = (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Full name" htmlFor="user-name" required className="sm:col-span-2">
        <Input
          id="user-name"
          value={form.fullName}
          onChange={(event) => setForm({ ...form, fullName: event.target.value })}
        />
      </Field>
      {creating ? (
        <>
          <Field label="Email" htmlFor="user-email" required>
            <Input
              id="user-email"
              type="email"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
            />
          </Field>
          <Field label="Initial password" htmlFor="user-password" required hint="At least 6 characters.">
            <Input
              id="user-password"
              type="password"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
            />
          </Field>
        </>
      ) : null}
      <Field label="Department" htmlFor="user-department" required={creating}>
        <Select
          id="user-department"
          value={form.departmentId}
          onChange={(event) =>
            setForm({ ...form, departmentId: event.target.value ? Number(event.target.value) : '' })
          }
        >
          <option value="">No department</option>
          {departmentOptions.map((department) => (
            <option key={department.departmentId} value={department.departmentId}>
              {department.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Manager" htmlFor="user-manager">
        <Select
          id="user-manager"
          value={form.managerId}
          onChange={(event) => setForm({ ...form, managerId: event.target.value ? Number(event.target.value) : '' })}
        >
          <option value="">No manager</option>
          {managerOptions.map((user) => (
            <option key={user.userId} value={user.userId}>
              {user.fullName} ({user.email})
            </option>
          ))}
        </Select>
      </Field>
      {creating ? (
        <Field
          label="Role"
          htmlFor="user-role"
          required
          className="sm:col-span-2"
          hint="Roles are fixed at creation — they cannot be edited afterwards."
        >
          <Select
            id="user-role"
            value={form.roleId}
            onChange={(event) => setForm({ ...form, roleId: event.target.value ? Number(event.target.value) : '' })}
          >
            <option value="">Select a role…</option>
            {roleOptions.map((role) => (
              <option key={role.roleId} value={role.roleId}>
                {role.roleName}
              </option>
            ))}
          </Select>
        </Field>
      ) : null}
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
        title="Users"
        description="Accounts are created here — there is no self-service sign-up. Roles are assigned once, at creation."
        actions={<Button onClick={openCreate}>New user</Button>}
      />

      <div className="mb-4">
        <Alert tone="blue" title="Role assignment">
          The API allows editing name, department and manager only. To change someone's role, deactivate the account and
          create a new one with the correct role.
        </Alert>
      </div>

      <DataTable
        columns={columns}
        rows={list.data?.content ?? []}
        rowKey={(row) => row.userId}
        loading={list.loading}
        error={list.error}
        onRetry={list.reload}
        emptyTitle="No users"
        emptyAction={<Button onClick={openCreate}>New user</Button>}
        meta={list.data}
        onPageChange={list.setPage}
      />

      <Modal
        open={creating}
        title="Create user"
        description="The new account can sign in immediately with the password set here."
        onClose={() => setCreating(false)}
        width="max-w-2xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreating(false)}>
              Cancel
            </Button>
            <Button loading={busy} onClick={submitCreate}>
              Create user
            </Button>
          </>
        }
      >
        {formFields}
      </Modal>

      <Modal
        open={editing !== null}
        title={editing ? `Edit ${editing.fullName}` : 'Edit user'}
        description="Roles and email are not editable through this endpoint."
        onClose={() => setEditing(null)}
        width="max-w-2xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button loading={busy} onClick={submitEdit}>
              Save changes
            </Button>
          </>
        }
      >
        {formFields}
      </Modal>
    </div>
  )
}
