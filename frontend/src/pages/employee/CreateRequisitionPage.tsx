import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ApiError } from '../../api/client'
import { listItems } from '../../api/masterData'
import { createRequisition, getRequisition, submitRequisition, updateRequisition } from '../../api/requisitions'
import type { Priority } from '../../api/types'
import { useAsync, useDocumentTitle } from '../../lib/hooks'
import { useToast } from '../../components/Toast'
import {
  Alert,
  Button,
  Card,
  ErrorState,
  Field,
  FormError,
  Input,
  LoadingBlock,
  PageHeader,
  RowAction,
  Select,
  Textarea,
} from '../../components/ui'
import { addDays, money } from '../../lib/format'
import { PRIORITIES } from '../../lib/status'

interface Line {
  key: string
  itemId: number | ''
  itemDescription: string
  unitOfMeasure: string
  quantity: number
  estimatedUnitPrice: number
}

function blankLine(): Line {
  return {
    key: Math.random().toString(36).slice(2),
    itemId: '',
    itemDescription: '',
    unitOfMeasure: 'Nos',
    quantity: 1,
    estimatedUnitPrice: 0,
  }
}

export default function CreateRequisitionPage() {
  useDocumentTitle('Create requisition')
  const navigate = useNavigate()
  const toast = useToast()
  const [params] = useSearchParams()
  const editParam = params.get('edit')
  const itemParam = params.get('itemId')
  const editId = editParam ? Number(editParam) : null

  const [title, setTitle] = useState('')
  const [justification, setJustification] = useState('')
  const [priority, setPriority] = useState<Priority>('MEDIUM')
  const [requiredByDate, setRequiredByDate] = useState(addDays(14))
  const [lines, setLines] = useState<Line[]>([blankLine()])
  const [error, setError] = useState<ApiError | null>(null)
  const [busy, setBusy] = useState<'draft' | 'submit' | null>(null)

  const items = useAsync(() => listItems({ page: 0, size: 300 }), [])
  const existing = useAsync(async () => (editId ? getRequisition(editId) : null), [editId])
  const loadedExisting = useRef(false)
  const appliedItemParam = useRef(false)

  useEffect(() => {
    const requisition = existing.data
    if (!requisition || loadedExisting.current) return
    loadedExisting.current = true
    setTitle(requisition.title)
    setJustification(requisition.justification)
    setPriority(requisition.priority)
    setRequiredByDate(requisition.requiredByDate)
    setLines(
      (requisition.items ?? []).map((item) => ({
        key: `pr-${item.prItemId}`,
        itemId: item.masterItemId ?? '',
        itemDescription: item.itemDescription,
        unitOfMeasure: item.unitOfMeasure,
        quantity: item.quantity,
        estimatedUnitPrice: item.estimatedUnitPrice,
      })),
    )
  }, [existing.data])

  useEffect(() => {
    if (!itemParam || appliedItemParam.current) return
    const catalogItem = items.data?.content.find((item) => item.itemId === Number(itemParam))
    if (!catalogItem) return
    appliedItemParam.current = true
    setLines([
      {
        key: Math.random().toString(36).slice(2),
        itemId: catalogItem.itemId,
        itemDescription: catalogItem.name,
        unitOfMeasure: catalogItem.unit,
        quantity: 1,
        estimatedUnitPrice: catalogItem.standardPrice,
      },
    ])
  }, [itemParam, items.data])

  const total = useMemo(
    () => lines.reduce((sum, line) => sum + Number(line.quantity || 0) * Number(line.estimatedUnitPrice || 0), 0),
    [lines],
  )

  const updateLine = (key: string, patch: Partial<Line>) => {
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)))
  }

  const chooseItem = (key: string, value: string) => {
    if (!value) {
      updateLine(key, { itemId: '' })
      return
    }
    const catalogItem = items.data?.content.find((item) => item.itemId === Number(value))
    if (!catalogItem) return
    updateLine(key, {
      itemId: catalogItem.itemId,
      itemDescription: catalogItem.name,
      unitOfMeasure: catalogItem.unit,
      estimatedUnitPrice: catalogItem.standardPrice,
    })
  }

  const validate = (): string | null => {
    if (!title.trim()) return 'Give the requisition a title.'
    if (!justification.trim()) return 'Add a justification for the spend.'
    if (!requiredByDate) return 'Choose the date the items are required by.'
    if (lines.length === 0) return 'Add at least one line item.'
    for (const [index, line] of lines.entries()) {
      if (!line.itemDescription.trim()) return `Line ${index + 1} needs an item description.`
      if (!Number.isInteger(Number(line.quantity)) || Number(line.quantity) < 1)
        return `Line ${index + 1} needs a whole-number quantity of at least 1.`
      if (Number(line.estimatedUnitPrice) <= 0) return `Line ${index + 1} needs an estimated unit price.`
    }
    return null
  }

  const save = async (mode: 'draft' | 'submit') => {
    const problem = validate()
    if (problem) {
      setError(new ApiError(problem, 400))
      return
    }
    setBusy(mode)
    setError(null)
    const payload = {
      title: title.trim(),
      justification: justification.trim(),
      priority,
      requiredByDate,
      items: lines.map((line) => ({
        itemId: line.itemId === '' ? null : Number(line.itemId),
        itemDescription: line.itemDescription.trim(),
        quantity: Number(line.quantity),
        estimatedUnitPrice: Number(line.estimatedUnitPrice),
      })),
    }

    try {
      let prId: number
      if (editId) {
        const updated = await updateRequisition(editId, payload)
        prId = updated.prId
        toast.success('Draft updated', updated.prNumber)
      } else {
        const created = await createRequisition(payload)
        prId = created.prId
        toast.success('Requisition created', `${created.prNumber} saved as a draft.`)
      }

      if (mode === 'submit') {
        await submitRequisition(prId)
        toast.success('Submitted for approval', 'The approval chain for this amount band has started.')
      }
      navigate(`/employee/requisitions/${prId}`)
    } catch (caught) {
      const apiError = caught instanceof ApiError ? caught : new ApiError('Could not save the requisition.', 0)
      setError(apiError)
      toast.error('Could not save requisition', apiError.message)
    } finally {
      setBusy(null)
    }
  }

  if (editId && existing.loading) return <LoadingBlock label="Loading draft…" />
  if (editId && existing.error) return <ErrorState error={existing.error} onRetry={existing.reload} />

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title={editId ? 'Edit draft requisition' : 'Create requisition'}
        description="Department and budget are taken from your profile — only the requirement itself is entered here."
        actions={
          <Link to="/employee/requisitions">
            <Button variant="secondary">Cancel</Button>
          </Link>
        }
      />

      <div className="space-y-5">
        <Card>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title" htmlFor="pr-title" required className="sm:col-span-2">
              <Input
                id="pr-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Laptops for the new analytics team"
              />
            </Field>
            <Field label="Priority" htmlFor="pr-priority" required>
              <Select id="pr-priority" value={priority} onChange={(event) => setPriority(event.target.value as Priority)}>
                {PRIORITIES.map((value) => (
                  <option key={value} value={value}>
                    {value.charAt(0) + value.slice(1).toLowerCase()}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Required by" htmlFor="pr-date" required>
              <Input
                id="pr-date"
                type="date"
                value={requiredByDate}
                onChange={(event) => setRequiredByDate(event.target.value)}
              />
            </Field>
            <Field label="Justification" htmlFor="pr-justification" required className="sm:col-span-2">
              <Textarea
                id="pr-justification"
                value={justification}
                onChange={(event) => setJustification(event.target.value)}
                placeholder="Why is this spend needed?"
              />
            </Field>
          </div>
        </Card>

        <Card padded={false}>
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
            <h2 className="text-sm font-semibold text-slate-900">Line items</h2>
            <Button size="sm" variant="secondary" onClick={() => setLines((current) => [...current, blankLine()])}>
              Add line
            </Button>
          </div>

          <div className="space-y-3 p-4">
            {lines.map((line, index) => (
              <div key={line.key} className="rounded-lg border border-slate-200 p-3">
                <div className="grid gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-5">
                    <Field label="Catalog item" htmlFor={`line-item-${line.key}`} hint="Optional — free text is allowed.">
                      <Select
                        id={`line-item-${line.key}`}
                        value={line.itemId}
                        onChange={(event) => chooseItem(line.key, event.target.value)}
                      >
                        <option value="">Free-text / not in catalog</option>
                        {(items.data?.content ?? []).map((item) => (
                          <option key={item.itemId} value={item.itemId}>
                            {item.name}
                          </option>
                        ))}
                      </Select>
                    </Field>
                  </div>
                  <div className="sm:col-span-4">
                    <Field label="Description" htmlFor={`line-desc-${line.key}`} required>
                      <Input
                        id={`line-desc-${line.key}`}
                        value={line.itemDescription}
                        onChange={(event) => updateLine(line.key, { itemDescription: event.target.value })}
                        placeholder="Laptop 14 inch"
                      />
                    </Field>
                  </div>
                  <div className="sm:col-span-1">
                    <Field label="Qty" htmlFor={`line-qty-${line.key}`} required>
                      <Input
                        id={`line-qty-${line.key}`}
                        type="number"
                        min={1}
                        step={1}
                        value={line.quantity}
                        onChange={(event) => updateLine(line.key, { quantity: Number(event.target.value) })}
                      />
                    </Field>
                  </div>
                  <div className="sm:col-span-2">
                    <Field label="Unit price" htmlFor={`line-price-${line.key}`} required>
                      <Input
                        id={`line-price-${line.key}`}
                        type="number"
                        min={0}
                        step="0.01"
                        value={line.estimatedUnitPrice}
                        onChange={(event) => updateLine(line.key, { estimatedUnitPrice: Number(event.target.value) })}
                      />
                    </Field>
                  </div>
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                  <span>
                    Line {index + 1} · {line.unitOfMeasure} · line total{' '}
                    <span className="font-semibold text-slate-800">
                      {money(Number(line.quantity || 0) * Number(line.estimatedUnitPrice || 0))}
                    </span>
                  </span>
                  {lines.length > 1 ? (
                    <RowAction
                      kind="danger"
                      onClick={() => setLines((current) => current.filter((entry) => entry.key !== line.key))}
                    >
                      Remove
                    </RowAction>
                  ) : null}
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-5 py-3">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Estimated total</span>
            <span className="text-lg font-semibold text-slate-900">{money(total)}</span>
          </div>
        </Card>

        {error ? <FormError error={error} /> : null}

        <Alert tone="blue">
          Drafts can be edited freely. Submitting locks the lines and routes the requisition through the active approval
          rule for its amount band — the number of levels is decided by the backend.
        </Alert>

        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" loading={busy === 'draft'} onClick={() => save('draft')}>
            {editId ? 'Save draft' : 'Create draft'}
          </Button>
          <Button loading={busy === 'submit'} onClick={() => save('submit')}>
            {editId ? 'Save and submit' : 'Create and submit'}
          </Button>
        </div>
      </div>
    </div>
  )
}
