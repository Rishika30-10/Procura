import { useState } from 'react'
import { ApiError } from '../../api/client'
import { createApprovalRule, listApprovalRules, setApprovalRuleActive, updateApprovalRule } from '../../api/approvalRules'
import { listCategories, listDepartments } from '../../api/masterData'
import type { ApprovalRule, Role } from '../../api/types'
import { DataTable } from '../../components/DataTable'
import type { Column } from '../../components/DataTable'
import { Button, Field, FormError, Input, Modal, PageHeader, RowAction, Select, StatusBadge } from '../../components/ui'
import { useToast } from '../../components/Toast'
import { money } from '../../lib/format'
import { useAsync, useDocumentTitle, usePaged } from '../../lib/hooks'
import { APPROVER_ROLES } from '../../lib/status'

interface LevelDraft {
  levelNo: number
  approverRole: Role
}

export default function ApprovalRulesPage() {
  useDocumentTitle('Approval rules')
  const toast = useToast()
  const departments = useAsync(() => listDepartments(), [])
  const categories = useAsync(() => listCategories(), [])
  const list = usePaged<ApprovalRule>((page) => listApprovalRules(page, 10), [])

  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState<ApprovalRule | null>(null)
  const [name, setName] = useState('')
  const [minAmount, setMinAmount] = useState('0')
  const [maxAmount, setMaxAmount] = useState('100000')
  const [departmentId, setDepartmentId] = useState<number | ''>('')
  const [categoryId, setCategoryId] = useState<number | ''>('')
  const [levels, setLevels] = useState<LevelDraft[]>([{ levelNo: 1, approverRole: 'MANAGER' }])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ApiError | null>(null)

  const openCreate = () => {
    setName('')
    setMinAmount('0')
    setMaxAmount('100000')
    setDepartmentId('')
    setCategoryId('')
    setLevels([{ levelNo: 1, approverRole: 'MANAGER' }])
    setError(null)
    setCreating(true)
  }

  const openEdit = (rule: ApprovalRule) => {
    setName(rule.name)
    setMinAmount(String(rule.minAmount))
    setMaxAmount(String(rule.maxAmount ?? 0))
    setDepartmentId(rule.department?.departmentId ?? '')
    setCategoryId(rule.category?.categoryId ?? '')
    setLevels(
      rule.levels.length > 0
        ? rule.levels.map((level) => ({ levelNo: level.levelNo, approverRole: level.approverRole }))
        : [{ levelNo: 1, approverRole: 'MANAGER' }],
    )
    setError(null)
    setEditing(rule)
  }

  const save = async () => {
    if (!name.trim()) {
      setError(new ApiError('Rule name is required.', 400))
      return
    }
    if (Number(minAmount) < 0 || Number(maxAmount) <= Number(minAmount)) {
      setError(new ApiError('The amount band must be valid: max amount greater than min amount.', 400))
      return
    }
    if (levels.length === 0) {
      setError(new ApiError('Add at least one approval level.', 400))
      return
    }
    setBusy(true)
    setError(null)
    const payload = {
      name: name.trim(),
      minAmount: Number(minAmount),
      maxAmount: Number(maxAmount),
      departmentId: departmentId === '' ? null : Number(departmentId),
      categoryId: categoryId === '' ? null : Number(categoryId),
      levels: levels.map((level, index) => ({ levelNo: index + 1, approverRole: level.approverRole })),
    }
    try {
      if (editing) {
        await updateApprovalRule(editing.ruleId, payload)
        toast.success('Approval rule updated', payload.name)
        setEditing(null)
      } else {
        await createApprovalRule(payload)
        toast.success('Approval rule created', payload.name)
        setCreating(false)
      }
      list.reload()
    } catch (caught) {
      const apiError = caught instanceof ApiError ? caught : new ApiError('Could not save the rule.', 0)
      setError(apiError)
      toast.error('Could not save rule', apiError.message)
    } finally {
      setBusy(false)
    }
  }

  const toggleActive = async (rule: ApprovalRule) => {
    try {
      await setApprovalRuleActive(rule.ruleId, !rule.isActive)
      toast.success('Rule updated', `${rule.name} is now ${rule.isActive ? 'inactive' : 'active'}.`)
      list.reload()
    } catch (caught) {
      toast.error('Could not change rule', caught instanceof ApiError ? caught.message : undefined)
    }
  }

  const columns: Column<ApprovalRule>[] = [
    {
      key: 'name',
      header: 'Rule',
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900">{row.name}</p>
          <p className="text-[11px] text-slate-500">
            {row.department?.name ?? 'Any department'} · {row.category?.name ?? 'Any category'}
          </p>
        </div>
      ),
    },
    {
      key: 'band',
      header: 'Amount band',
      align: 'right',
      render: (row) => (
        <span className="text-xs text-slate-700">
          {money(row.minAmount)} – {row.maxAmount === null ? '∞' : money(row.maxAmount)}
        </span>
      ),
    },
    {
      key: 'levels',
      header: 'Levels',
      render: (row) => (
        <div className="flex flex-wrap gap-1">
          {[...row.levels]
            .sort((left, right) => left.levelNo - right.levelNo)
            .map((level) => (
              <span key={`${row.ruleId}-${level.levelNo}`} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                {level.levelNo}. {level.approverRole}
              </span>
            ))}
        </div>
      ),
    },
    {
      key: 'active',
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
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Rule name" htmlFor="rule-name" required className="sm:col-span-2">
          <Input id="rule-name" value={name} onChange={(event) => setName(event.target.value)} />
        </Field>
        <Field label="Minimum amount" htmlFor="rule-min" required>
          <Input
            id="rule-min"
            type="number"
            min={0}
            step="0.01"
            value={minAmount}
            onChange={(event) => setMinAmount(event.target.value)}
          />
        </Field>
        <Field label="Maximum amount" htmlFor="rule-max" required>
          <Input
            id="rule-max"
            type="number"
            min={0}
            step="0.01"
            value={maxAmount}
            onChange={(event) => setMaxAmount(event.target.value)}
          />
        </Field>
        <Field label="Department" htmlFor="rule-department" hint="Blank applies to every department.">
          <Select
            id="rule-department"
            value={departmentId}
            onChange={(event) => setDepartmentId(event.target.value ? Number(event.target.value) : '')}
          >
            <option value="">Any department</option>
            {(departments.data ?? []).map((department) => (
              <option key={department.departmentId} value={department.departmentId}>
                {department.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Category" htmlFor="rule-category" hint="Department match is weighted above category.">
          <Select
            id="rule-category"
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value ? Number(event.target.value) : '')}
          >
            <option value="">Any category</option>
            {(categories.data ?? []).map((category) => (
              <option key={category.categoryId} value={category.categoryId}>
                {category.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <div>
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-slate-700">Approval levels</p>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setLevels((current) => [...current, { levelNo: current.length + 1, approverRole: 'FINANCE' }])}
          >
            Add level
          </Button>
        </div>
        <div className="mt-2 space-y-2">
          {levels.map((level, index) => (
            <div key={`level-${index}`} className="flex items-center gap-2">
              <span className="w-14 text-xs text-slate-500">Level {index + 1}</span>
              <Select
                value={level.approverRole}
                onChange={(event) => {
                  const next = [...levels]
                  next[index] = { ...level, approverRole: event.target.value as Role }
                  setLevels(next)
                }}
                className="w-48"
              >
                {APPROVER_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </Select>
              {levels.length > 1 ? (
                <RowAction
                  kind="danger"
                  onClick={() => setLevels((current) => current.filter((_, position) => position !== index))}
                >
                  Remove
                </RowAction>
              ) : null}
            </div>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-slate-500">
          The backend creates exactly these levels for matching requisitions — there is no fixed three-level chain.
        </p>
      </div>

      {error ? <FormError error={error} /> : null}
    </div>
  )

  return (
    <div>
      <PageHeader
        title="Approval rules"
        description="Amount bands that decide how many approval levels a requisition needs. The first active match wins."
        actions={<Button onClick={openCreate}>New rule</Button>}
      />
      <DataTable
        columns={columns}
        rows={list.data?.content ?? []}
        rowKey={(row) => row.ruleId}
        loading={list.loading}
        error={list.error}
        onRetry={list.reload}
        emptyTitle="No approval rules"
        emptyAction={<Button onClick={openCreate}>New rule</Button>}
        emptyDescription="Without an active rule, submitted requisitions cannot be routed for approval."
        meta={list.data}
        onPageChange={list.setPage}
      />

      <Modal
        open={creating}
        title="Create approval rule"
        onClose={() => setCreating(false)}
        width="max-w-2xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreating(false)}>
              Cancel
            </Button>
            <Button loading={busy} onClick={save}>
              Create rule
            </Button>
          </>
        }
      >
        {form}
      </Modal>

      <Modal
        open={editing !== null}
        title={editing ? `Edit ${editing.name}` : 'Edit approval rule'}
        onClose={() => setEditing(null)}
        width="max-w-2xl"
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
