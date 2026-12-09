import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ApiError } from '../../api/client'
import { createPurchaseOrder, sendPo } from '../../api/purchaseOrders'
import { getRequisition } from '../../api/requisitions'
import { listSuppliers } from '../../api/suppliers'
import type { Requisition } from '../../api/types'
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
  Select,
  StatusBadge,
  Textarea,
} from '../../components/ui'
import { addDays, money, number, today } from '../../lib/format'

interface LineState {
  prItemId: number
  itemDescription: string
  unitOfMeasure: string
  quantityOrdered: number
  unitPrice: number
  requested: number
}

export default function PoCreatePage() {
  useDocumentTitle('Create purchase order')
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const toast = useToast()
  const prId = params.get('prId')

  const [supplierId, setSupplierId] = useState<number | ''>('')
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState(addDays(14))
  const [paymentTerms, setPaymentTerms] = useState('Net 30')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [notes, setNotes] = useState('')
  const [lines, setLines] = useState<LineState[]>([])
  const [error, setError] = useState<ApiError | null>(null)
  const [busy, setBusy] = useState<'create' | 'send' | null>(null)
  const seeded = useRef(false)

  const requisition = useAsync<Requisition | null>(async () => (prId ? getRequisition(prId) : null), [prId])
  const suppliers = useAsync(() => listSuppliers({ status: 'ACTIVE', page: 0, size: 200 }), [])

  useEffect(() => {
    if (!requisition.data || seeded.current) return
    seeded.current = true
    setLines(
      (requisition.data.items ?? []).map((item) => ({
        prItemId: item.prItemId,
        itemDescription: item.itemDescription,
        unitOfMeasure: item.unitOfMeasure,
        quantityOrdered: item.quantity,
        unitPrice: item.estimatedUnitPrice,
        requested: item.quantity,
      })),
    )
    setDeliveryAddress(`${requisition.data.department.name} department delivery point`)
  }, [requisition.data])

  const total = useMemo(
    () => lines.reduce((sum, line) => sum + Number(line.quantityOrdered || 0) * Number(line.unitPrice || 0), 0),
    [lines],
  )

  const save = async (thenSend: boolean) => {
    if (!requisition.data) return
    if (!supplierId) {
      setError(new ApiError('Choose an ACTIVE supplier for this purchase order.', 400))
      return
    }
    if (!expectedDeliveryDate) {
      setError(new ApiError('Choose the expected delivery date.', 400))
      return
    }
    if (lines.some((line) => line.quantityOrdered < 1 || line.unitPrice < 0)) {
      setError(new ApiError('Every line needs a quantity of at least 1 and a non-negative price.', 400))
      return
    }

    setBusy(thenSend ? 'send' : 'create')
    setError(null)
    try {
      const po = await createPurchaseOrder({
        prId: requisition.data.prId,
        supplierId: Number(supplierId),
        expectedDeliveryDate,
        paymentTerms,
        deliveryAddress,
        notes,
        items: lines.map((line) => ({
          prItemId: line.prItemId,
          quantityOrdered: line.quantityOrdered,
          unitPrice: line.unitPrice,
        })),
      })
      if (thenSend) {
        await sendPo(po.poId)
        toast.success('Purchase order created and sent', po.poNumber)
      } else {
        toast.success('Purchase order created', `${po.poNumber} is in CREATED status.`)
      }
      navigate(`/procurement/purchase-orders/${po.poId}`)
    } catch (caught) {
      const apiError = caught instanceof ApiError ? caught : new ApiError('Could not create the purchase order.', 0)
      setError(apiError)
      toast.error('Could not create purchase order', apiError.message)
    } finally {
      setBusy(null)
    }
  }

  if (!prId) {
    return (
      <div className="mx-auto max-w-2xl">
        <PageHeader title="Create purchase order" />
        <Alert tone="amber" title="Pick a requisition first">
          A purchase order is always generated from an approved requisition.{' '}
          <Link to="/procurement/requisitions/approved" className="font-semibold underline">
            Open approved requisitions
          </Link>
          .
        </Alert>
      </div>
    )
  }

  if (requisition.loading) return <LoadingBlock label="Loading requisition…" />
  if (requisition.error) return <ErrorState error={requisition.error} onRetry={requisition.reload} />
  if (!requisition.data) return null

  const pr = requisition.data
  const alreadyOrdered = pr.status === 'PO_CREATED'

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Create purchase order"
        description={`From ${pr.prNumber} · ${pr.title} · ${pr.department.name}`}
        actions={
          <Link to="/procurement/requisitions/approved">
            <Button variant="secondary">Cancel</Button>
          </Link>
        }
      />

      {alreadyOrdered ? (
        <Alert tone="amber" title="This requisition already has a purchase order">
          The backend allows one live purchase order per requisition. Open the existing order from the purchase order
          list instead.
        </Alert>
      ) : null}

      <Card className="mb-4">
        <dl className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
          <div className="flex justify-between border-b border-slate-100 py-2 text-sm">
            <dt className="text-slate-500">Requester</dt>
            <dd className="text-slate-900">{pr.requester.fullName}</dd>
          </div>
          <div className="flex justify-between border-b border-slate-100 py-2 text-sm">
            <dt className="text-slate-500">Status</dt>
            <dd>
              <StatusBadge status={pr.status} />
            </dd>
          </div>
          <div className="flex justify-between border-b border-slate-100 py-2 text-sm">
            <dt className="text-slate-500">Approved value</dt>
            <dd className="font-semibold text-slate-900">{money(pr.totalAmount)}</dd>
          </div>
          <div className="flex justify-between border-b border-slate-100 py-2 text-sm">
            <dt className="text-slate-500">Required by</dt>
            <dd className="text-slate-900">{pr.requiredByDate}</dd>
          </div>
        </dl>
      </Card>

      <Card className="mb-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Supplier" htmlFor="po-supplier" hint="Only ACTIVE suppliers can be ordered from." required>
            <Select
              id="po-supplier"
              value={supplierId}
              onChange={(event) => setSupplierId(event.target.value ? Number(event.target.value) : '')}
            >
              <option value="">Select a supplier…</option>
              {(suppliers.data?.content ?? []).map((supplier) => (
                <option key={supplier.supplierId} value={supplier.supplierId}>
                  {supplier.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Expected delivery" htmlFor="po-expected" required>
            <Input
              id="po-expected"
              type="date"
              min={today()}
              value={expectedDeliveryDate}
              onChange={(event) => setExpectedDeliveryDate(event.target.value)}
            />
          </Field>
          <Field label="Payment terms" htmlFor="po-terms">
            <Input id="po-terms" value={paymentTerms} onChange={(event) => setPaymentTerms(event.target.value)} />
          </Field>
          <Field label="Delivery address" htmlFor="po-address">
            <Input
              id="po-address"
              value={deliveryAddress}
              onChange={(event) => setDeliveryAddress(event.target.value)}
            />
          </Field>
          <Field label="Notes" htmlFor="po-notes" className="sm:col-span-2">
            <Textarea id="po-notes" value={notes} onChange={(event) => setNotes(event.target.value)} />
          </Field>
        </div>
      </Card>

      <Card padded={false} className="mb-4">
        <div className="border-b border-slate-200 px-5 py-3">
          <h2 className="text-sm font-semibold text-slate-900">Order lines</h2>
          <p className="text-[11px] text-slate-500">
            Quantities default to the approved requisition. Ordered quantity may not exceed the requested quantity per
            line without a new requisition.
          </p>
        </div>
        <div className="space-y-2 p-4">
          {lines.map((line, index) => (
            <div key={line.prItemId} className="grid items-end gap-2 rounded-lg border border-slate-200 p-3 sm:grid-cols-12">
              <div className="sm:col-span-6">
                <p className="text-sm font-medium text-slate-800">{line.itemDescription}</p>
                <p className="text-[11px] text-slate-500">
                  Requested {number(line.requested)} {line.unitOfMeasure}
                </p>
              </div>
              <div className="sm:col-span-2">
                <Field label="Ordered qty" htmlFor={`po-qty-${line.prItemId}`}>
                  <Input
                    id={`po-qty-${line.prItemId}`}
                    type="number"
                    min={1}
                    step={1}
                    value={line.quantityOrdered}
                    onChange={(event) => {
                      const next = [...lines]
                      next[index] = { ...line, quantityOrdered: Number(event.target.value) }
                      setLines(next)
                    }}
                  />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label="Unit price" htmlFor={`po-price-${line.prItemId}`}>
                  <Input
                    id={`po-price-${line.prItemId}`}
                    type="number"
                    min={0}
                    step="0.01"
                    value={line.unitPrice}
                    onChange={(event) => {
                      const next = [...lines]
                      next[index] = { ...line, unitPrice: Number(event.target.value) }
                      setLines(next)
                    }}
                  />
                </Field>
              </div>
              <div className="sm:col-span-2 text-right text-sm font-semibold text-slate-900">
                {money(Number(line.quantityOrdered || 0) * Number(line.unitPrice || 0))}
              </div>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-5 py-3">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">PO total</span>
          <span className="text-lg font-semibold text-slate-900">{money(total)}</span>
        </div>
      </Card>

      {error ? <div className="mb-4"><FormError error={error} /></div> : null}

      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="secondary" loading={busy === 'create'} disabled={alreadyOrdered} onClick={() => save(false)}>
          Create as draft
        </Button>
        <Button loading={busy === 'send'} disabled={alreadyOrdered} onClick={() => save(true)}>
          Create and send
        </Button>
      </div>
    </div>
  )
}
