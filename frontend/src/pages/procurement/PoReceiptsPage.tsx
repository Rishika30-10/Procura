import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ApiError } from '../../api/client'
import { getPurchaseOrder } from '../../api/purchaseOrders'
import { createReceipt, receiptsForPo } from '../../api/receipts'
import { ReceiptsTable } from '../../components/ReceiptsTable'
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
  StatusBadge,
  Textarea,
} from '../../components/ui'
import { money, number, today } from '../../lib/format'
import { useAsync, useDocumentTitle } from '../../lib/hooks'

export default function PoReceiptsPage() {
  const { poId } = useParams<{ poId: string }>()
  useDocumentTitle('Goods receipts')
  const toast = useToast()

  const [receivedDate, setReceivedDate] = useState(today())
  const [deliveryNoteNo, setDeliveryNoteNo] = useState('')
  const [remarks, setRemarks] = useState('')
  const [quantities, setQuantities] = useState<Record<number, number>>({})
  const [error, setError] = useState<ApiError | null>(null)
  const [busy, setBusy] = useState(false)

  const order = useAsync(async () => (poId ? getPurchaseOrder(poId) : null), [poId])
  const receipts = useAsync(async () => (poId ? receiptsForPo(poId) : []), [poId])

  if (!poId) return null
  if (order.loading) return <LoadingBlock label="Loading purchase order…" />
  if (order.error) return <ErrorState error={order.error} onRetry={order.reload} />
  if (!order.data) return null

  const po = order.data
  const lines = (po.items ?? []).filter((item) => item.quantityOrdered - (item.quantityReceived ?? 0) > 0)
  const canReceive = ['ACKNOWLEDGED', 'PARTIALLY_RECEIVED', 'SENT_TO_SUPPLIER'].includes(po.status)

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    const items = Object.entries(quantities)
      .map(([poItemId, quantity]) => ({ poItemId: Number(poItemId), quantityReceived: Number(quantity) }))
      .filter((item) => item.quantityReceived > 0)

    if (items.length === 0) {
      setError(new ApiError('Enter a received quantity on at least one line.', 400))
      return
    }
    for (const item of items) {
      const line = po.items.find((entry) => entry.poItemId === item.poItemId)
      const outstanding = line ? line.quantityOrdered - (line.quantityReceived ?? 0) : 0
      if (item.quantityReceived > outstanding) {
        setError(new ApiError('A received quantity exceeds the outstanding quantity for its line.', 400))
        return
      }
    }

    setBusy(true)
    try {
      const receipt = await createReceipt(po.poId, {
        receivedDate,
        deliveryNoteNo: deliveryNoteNo.trim(),
        remarks: remarks.trim(),
        items,
      })
      toast.success('Goods receipt recorded', receipt.receiptNumber)
      setQuantities({})
      setDeliveryNoteNo('')
      setRemarks('')
      order.reload()
      receipts.reload()
    } catch (caught) {
      const apiError = caught instanceof ApiError ? caught : new ApiError('Could not record the receipt.', 0)
      setError(apiError)
      toast.error('Could not record receipt', apiError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <div className="mb-4">
        <Link
          to={`/procurement/purchase-orders/${po.poId}`}
          className="text-xs font-medium text-slate-500 hover:text-slate-800"
        >
          ← {po.poNumber}
        </Link>
      </div>

      <PageHeader
        title="Goods receipts"
        description={`${po.poNumber} · ${po.supplier?.name} · ${money(po.totalAmount)}`}
        actions={<StatusBadge status={po.status} />}
      />

      {!canReceive ? (
        <Alert tone="amber" title="Receiving is closed for this order">
          Receipts are accepted while the order is acknowledged, partially received, or sent to the supplier.
        </Alert>
      ) : lines.length === 0 ? (
        <Alert tone="green" title="Every line is fully received">
          No outstanding quantities remain. The order can be closed from its detail page.
        </Alert>
      ) : (
        <Card className="mb-4">
          <h2 className="text-sm font-semibold text-slate-900">Record a delivery</h2>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Partial deliveries are supported: enter only what arrived now. Outstanding quantities are tracked per line.
          </p>
          <form onSubmit={submit} className="mt-3 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Received date" htmlFor="gr-date" required>
                <Input
                  id="gr-date"
                  type="date"
                  value={receivedDate}
                  onChange={(event) => setReceivedDate(event.target.value)}
                  required
                />
              </Field>
              <Field label="Delivery note number" htmlFor="gr-note">
                <Input id="gr-note" value={deliveryNoteNo} onChange={(event) => setDeliveryNoteNo(event.target.value)} />
              </Field>
            </div>

            <div className="space-y-2">
              {lines.map((line) => {
                const outstanding = line.quantityOrdered - (line.quantityReceived ?? 0)
                return (
                  <div
                    key={line.poItemId}
                    className="grid items-end gap-2 rounded-lg border border-slate-200 p-3 sm:grid-cols-12"
                  >
                    <div className="sm:col-span-7">
                      <p className="text-sm font-medium text-slate-800">{line.itemDescription}</p>
                      <p className="text-[11px] text-slate-500">
                        Ordered {number(line.quantityOrdered)} · already received {number(line.quantityReceived ?? 0)} ·
                        outstanding {number(outstanding)} {line.unitOfMeasure}
                      </p>
                    </div>
                    <div className="sm:col-span-3">
                      <Field label="Received now" htmlFor={`gr-qty-${line.poItemId}`}>
                        <Input
                          id={`gr-qty-${line.poItemId}`}
                          type="number"
                          min={0}
                          max={outstanding}
                          step={1}
                          value={quantities[line.poItemId] ?? 0}
                          onChange={(event) =>
                            setQuantities((current) => ({
                              ...current,
                              [line.poItemId]: Number(event.target.value),
                            }))
                          }
                        />
                      </Field>
                    </div>
                    <div className="sm:col-span-2 pb-2 text-right text-xs text-slate-500">
                      max {number(outstanding)}
                    </div>
                  </div>
                )
              })}
            </div>

            <Field label="Remarks" htmlFor="gr-remarks">
              <Textarea id="gr-remarks" value={remarks} onChange={(event) => setRemarks(event.target.value)} />
            </Field>

            {error ? <FormError error={error} /> : null}

            <div className="flex justify-end">
              <Button type="submit" loading={busy}>
                Record receipt
              </Button>
            </div>
          </form>
        </Card>
      )}

      <ReceiptsTable
        receipts={receipts.data ?? []}
        loading={receipts.loading}
        error={receipts.error}
        onRetry={receipts.reload}
        showPo={false}
      />
    </div>
  )
}
