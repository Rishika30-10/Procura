import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError } from '../api/client'
import {
  acknowledgePo,
  cancelPo,
  closePo,
  downloadPoPdf,
  getPurchaseOrder,
  sendPo,
  updatePurchaseOrder,
} from '../api/purchaseOrders'
import type { PoItemInput } from '../api/purchaseOrders'
import { receiptsForPo } from '../api/receipts'
import type { PurchaseOrder } from '../api/types'
import { formatDate, formatDateTime, money, number } from '../lib/format'
import { useAsync } from '../lib/hooks'
import { useToast } from './Toast'
import { ReceiptsTable } from './ReceiptsTable'
import {
  Alert,
  Button,
  Card,
  ConfirmDialog,
  DetailRow,
  ErrorState,
  Field,
  Input,
  LoadingBlock,
  Modal,
  StatusBadge,
  Textarea,
} from './ui'

interface EditLine extends PoItemInput {
  itemDescription: string
  unitOfMeasure: string
}

export function PoDetail({ poId }: { poId: string | number }) {
  const toast = useToast()
  const [busy, setBusy] = useState<string | null>(null)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [editing, setEditing] = useState(false)
  const [editState, setEditState] = useState<{
    expectedDeliveryDate: string
    paymentTerms: string
    deliveryAddress: string
    notes: string
    items: EditLine[]
  } | null>(null)

  const order = useAsync(() => getPurchaseOrder(poId), [poId])
  const receipts = useAsync(() => receiptsForPo(poId), [poId])

  if (order.loading) return <LoadingBlock label="Loading purchase order…" />
  if (order.error) return <ErrorState error={order.error} onRetry={order.reload} />
  if (!order.data) return null

  const po: PurchaseOrder = order.data

  const run = async (label: string, action: () => Promise<unknown>) => {
    setBusy(label)
    try {
      await action()
      toast.success(`${label} completed`)
      order.reload()
      receipts.reload()
    } catch (caught) {
      toast.error(`${label} failed`, caught instanceof ApiError ? caught.message : undefined)
    } finally {
      setBusy(null)
    }
  }

  const openEdit = () => {
    setEditState({
      expectedDeliveryDate: po.expectedDeliveryDate ?? '',
      paymentTerms: po.paymentTerms ?? '',
      deliveryAddress: po.deliveryAddress ?? '',
      notes: po.notes ?? '',
      items: (po.items ?? []).map((item) => ({
        prItemId: item.prItemId,
        quantityOrdered: item.quantityOrdered,
        unitPrice: item.unitPrice,
        itemDescription: item.itemDescription,
        unitOfMeasure: item.unitOfMeasure,
      })),
    })
    setEditing(true)
  }

  const saveEdit = async () => {
    if (!editState) return
    setBusy('Save changes')
    try {
      await updatePurchaseOrder(po.poId, {
        supplierId: po.supplier.supplierId,
        expectedDeliveryDate: editState.expectedDeliveryDate,
        paymentTerms: editState.paymentTerms,
        deliveryAddress: editState.deliveryAddress,
        notes: editState.notes,
        items: editState.items.map((item) => ({
          prItemId: item.prItemId,
          quantityOrdered: item.quantityOrdered,
          unitPrice: item.unitPrice,
        })),
      })
      toast.success('Purchase order updated')
      setEditing(false)
      order.reload()
    } catch (caught) {
      toast.error('Could not update purchase order', caught instanceof ApiError ? caught.message : undefined)
    } finally {
      setBusy(null)
    }
  }

  const canEdit = po.status === 'CREATED'
  const canSend = po.status === 'CREATED'
  const canAcknowledge = po.status === 'SENT_TO_SUPPLIER'
  const canClose = po.status === 'RECEIVED'
  const canCancel = ['CREATED', 'SENT_TO_SUPPLIER', 'ACKNOWLEDGED'].includes(po.status)
  const canReceive = ['ACKNOWLEDGED', 'PARTIALLY_RECEIVED', 'SENT_TO_SUPPLIER'].includes(po.status)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link to="/procurement/purchase-orders" className="text-xs font-medium text-slate-500 hover:text-slate-800">
          ← Purchase orders
        </Link>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            loading={busy === 'Download PDF'}
            onClick={() => run('Download PDF', () => downloadPoPdf(po.poId, po.poNumber))}
          >
            Download PDF
          </Button>
          {canEdit ? (
            <Button variant="edit" size="sm" onClick={openEdit}>
              Edit
            </Button>
          ) : null}
          {canSend ? (
            <Button size="sm" loading={busy === 'Send to supplier'} onClick={() => run('Send to supplier', () => sendPo(po.poId))}>
              Send to supplier
            </Button>
          ) : null}
          {canAcknowledge ? (
            <Button size="sm" loading={busy === 'Acknowledge'} onClick={() => run('Acknowledge', () => acknowledgePo(po.poId))}>
              Mark acknowledged
            </Button>
          ) : null}
          {canReceive ? (
            <Link to={`/procurement/purchase-orders/${po.poId}/receipts`}>
              <Button size="sm" variant="secondary">
                Record receipt
              </Button>
            </Link>
          ) : null}
          {canClose ? (
            <Button size="sm" loading={busy === 'Close order'} onClick={() => run('Close order', () => closePo(po.poId))}>
              Close order
            </Button>
          ) : null}
          {canCancel ? (
            <Button size="sm" variant="danger" onClick={() => setCancelOpen(true)}>
              Cancel
            </Button>
          ) : null}
        </div>
      </div>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <p className="text-xs font-semibold tracking-wide text-[#059669]">{po.poNumber}</p>
              <StatusBadge status={po.status} />
            </div>
            <h1 className="mt-1 text-xl font-semibold tracking-tight text-slate-900">{po.supplier?.name}</h1>
            <p className="mt-0.5 text-xs text-slate-500">
              Created by {po.createdBy?.fullName ?? '—'} · {formatDateTime(po.createdAt)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Order value</p>
            <p className="text-xl font-semibold text-slate-900">{money(po.totalAmount)}</p>
          </div>
        </div>

        <dl className="mt-4 grid gap-x-8 sm:grid-cols-2">
          <DetailRow label="Requisition">{po.prNumber ?? `PR #${po.prId}`}</DetailRow>
          <DetailRow label="Order date">{formatDate(po.orderDate)}</DetailRow>
          <DetailRow label="Expected delivery">{formatDate(po.expectedDeliveryDate)}</DetailRow>
          <DetailRow label="Payment terms">{po.paymentTerms || '—'}</DetailRow>
          <DetailRow label="Delivery address">{po.deliveryAddress || '—'}</DetailRow>
          <DetailRow label="Acknowledged">{formatDateTime(po.acknowledgedAt)}</DetailRow>
          {po.notes ? <DetailRow label="Notes">{po.notes}</DetailRow> : null}
          {po.cancelReason ? <DetailRow label="Cancellation reason">{po.cancelReason}</DetailRow> : null}
        </dl>
      </Card>

      <Card padded={false}>
        <div className="border-b border-slate-200 px-5 py-3">
          <h2 className="text-sm font-semibold text-slate-900">Order lines and receipt progress</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-thead">
              <tr>
                {['Item', 'Ordered', 'Unit price', 'Line total', 'Received', 'Outstanding'].map((header, index) => (
                  <th
                    key={header}
                    className={`sticky top-0 z-10 bg-thead px-4 py-3 text-xs font-semibold uppercase tracking-[0.04em] text-slate-600 ${
                      index === 0 ? 'text-left' : 'text-right'
                    }`}
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {(po.items ?? []).map((item) => {
                const outstanding = Math.max(item.quantityOrdered - (item.quantityReceived ?? 0), 0)
                return (
                  <tr key={item.poItemId} className="transition-colors duration-150 hover:bg-emerald-50">
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-slate-800">{item.itemDescription}</p>
                      <p className="text-[11px] text-slate-400">PO line #{item.poItemId}</p>
                    </td>
                    <td className="px-4 py-3.5 text-right text-sm text-slate-700 tabular-nums">
                      {number(item.quantityOrdered)} {item.unitOfMeasure}
                    </td>
                    <td className="px-4 py-3.5 text-right text-sm text-slate-700 tabular-nums">{money(item.unitPrice)}</td>
                    <td className="px-4 py-3.5 text-right text-sm font-semibold text-slate-900 tabular-nums">
                      {money(item.lineTotal)}
                    </td>
                    <td className="px-4 py-3.5 text-right text-sm text-slate-700 tabular-nums">{number(item.quantityReceived ?? 0)}</td>
                    <td className={`px-4 py-3.5 text-right text-sm font-semibold tabular-nums ${outstanding > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                      {number(outstanding)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
            <tfoot>
              <tr className="border-t border-[#CBD5E1] bg-thead font-semibold">
                <td colSpan={3} className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-[0.04em] text-slate-600">
                  Total
                </td>
                <td className="px-4 py-3 text-right text-sm font-semibold text-slate-900 tabular-nums">
                  {money(po.totalAmount)}
                </td>
                <td colSpan={2} />
              </tr>
            </tfoot>
          </table>
        </div>
      </Card>

      <Card>
        <h2 className="mb-3 text-sm font-semibold text-slate-900">Status history</h2>
        <ol className="space-y-3">
          {(po.statusHistory ?? []).map((entry) => (
            <li key={entry.historyId} className="flex items-start gap-3">
              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#059669]" />
              <div>
                <p className="text-xs font-medium text-slate-800">
                  {entry.fromStatus ? `${entry.fromStatus} → ` : ''}
                  {entry.toStatus}
                </p>
                <p className="text-[11px] text-slate-500">
                  {formatDateTime(entry.createdAt)} · {entry.changedBy?.fullName ?? 'System'}
                  {entry.remarks ? ` · ${entry.remarks}` : ''}
                </p>
              </div>
            </li>
          ))}
          {(po.statusHistory ?? []).length === 0 ? <li className="text-xs text-slate-500">No history recorded.</li> : null}
        </ol>
      </Card>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Goods receipts</h2>
          {canReceive ? (
            <Link to={`/procurement/purchase-orders/${po.poId}/receipts`} className="text-xs font-medium text-[#059669] hover:underline">
              Record a receipt
            </Link>
          ) : null}
        </div>
        <ReceiptsTable
          receipts={receipts.data ?? []}
          loading={receipts.loading}
          error={receipts.error}
          onRetry={receipts.reload}
          showPo={false}
        />
      </div>

      <ConfirmDialog
        open={cancelOpen}
        title="Cancel purchase order"
        description="Provide a reason. The order stops at a terminal state and cannot be reopened."
        confirmLabel="Cancel order"
        danger
        busy={busy === 'Cancel order'}
        confirmDisabled={reason.trim().length === 0}
        onConfirm={() => {
          run('Cancel order', () => cancelPo(po.poId, reason.trim()))
          setCancelOpen(false)
          setReason('')
        }}
        onClose={() => setCancelOpen(false)}
      >
        <Field label="Reason" htmlFor="cancel-reason" required>
          <Textarea
            id="cancel-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Explain why this order is being cancelled…"
          />
        </Field>
      </ConfirmDialog>

      <Modal
        open={editing && editState !== null}
        title="Edit purchase order"
        description="Only orders still in CREATED can be edited."
        onClose={() => setEditing(false)}
        width="max-w-3xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(false)}>
              Cancel
            </Button>
            <Button loading={busy === 'Save changes'} onClick={saveEdit}>
              Save changes
            </Button>
          </>
        }
      >
        {editState ? (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Expected delivery" htmlFor="edit-delivery">
                <Input
                  id="edit-delivery"
                  type="date"
                  value={editState.expectedDeliveryDate}
                  onChange={(event) =>
                    setEditState({ ...editState, expectedDeliveryDate: event.target.value })
                  }
                />
              </Field>
              <Field label="Payment terms" htmlFor="edit-terms">
                <Input
                  id="edit-terms"
                  value={editState.paymentTerms}
                  onChange={(event) => setEditState({ ...editState, paymentTerms: event.target.value })}
                />
              </Field>
              <Field label="Delivery address" htmlFor="edit-address">
                <Input
                  id="edit-address"
                  value={editState.deliveryAddress}
                  onChange={(event) => setEditState({ ...editState, deliveryAddress: event.target.value })}
                />
              </Field>
              <Field label="Notes" htmlFor="edit-notes">
                <Input
                  id="edit-notes"
                  value={editState.notes}
                  onChange={(event) => setEditState({ ...editState, notes: event.target.value })}
                />
              </Field>
            </div>

            <div>
              <p className="mb-1.5 text-xs font-semibold text-slate-700">Lines</p>
              <div className="space-y-2">
                {editState.items.map((item, index) => (
                  <div key={item.prItemId} className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 p-2">
                    <p className="min-w-[160px] flex-1 text-xs text-slate-700">{item.itemDescription}</p>
                    <label className="text-[11px] text-slate-500">
                      Qty
                      <Input
                        type="number"
                        min={1}
                        step={1}
                        value={item.quantityOrdered}
                        onChange={(event) => {
                          const items = [...editState.items]
                          items[index] = { ...item, quantityOrdered: Number(event.target.value) }
                          setEditState({ ...editState, items })
                        }}
                        className="mt-0.5 w-24"
                      />
                    </label>
                    <label className="text-[11px] text-slate-500">
                      Unit price
                      <Input
                        type="number"
                        min={0}
                        step="0.01"
                        value={item.unitPrice}
                        onChange={(event) => {
                          const items = [...editState.items]
                          items[index] = { ...item, unitPrice: Number(event.target.value) }
                          setEditState({ ...editState, items })
                        }}
                        className="mt-0.5 w-32"
                      />
                    </label>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </Modal>

      {po.status === 'PARTIALLY_RECEIVED' ? (
        <Alert tone="amber" title="Partial delivery in progress">
          Some lines are still outstanding. Record further receipts until every line is complete, then close the order.
        </Alert>
      ) : null}
    </div>
  )
}
