import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError } from '../api/client'
import { cancelRequisition, getRequisition, submitRequisition } from '../api/requisitions'
import { myPurchaseOrders, downloadPoPdf } from '../api/purchaseOrders'
import { useToast } from './Toast'
import { ApprovalTimeline } from './ApprovalTimeline'
import { RequisitionSummary } from './RequisitionSummary'
import { Alert, Button, Card, ConfirmDialog, ErrorState, LoadingBlock, StatusBadge } from './ui'
import { formatDate, money } from '../lib/format'
import { useAsync } from '../lib/hooks'

function LinkedPurchaseOrder({ prId }: { prId: number }) {
  const toast = useToast()
  const [downloading, setDownloading] = useState(false)
  const order = useAsync(async () => {
    try {
      const orders = await myPurchaseOrders()
      return orders.find((po) => po.prId === prId) ?? null
    } catch {
      return null
    }
  }, [prId])

  if (order.loading || !order.data) return null
  const po = order.data

  const download = async () => {
    setDownloading(true)
    try {
      await downloadPoPdf(po.poId, po.poNumber)
    } catch (caught) {
      toast.error('Download failed', caught instanceof ApiError ? caught.message : undefined)
    } finally {
      setDownloading(false)
    }
  }

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Purchase order</p>
          <p className="mt-0.5 text-sm font-semibold text-slate-900">{po.poNumber}</p>
          <p className="text-xs text-slate-500">
            {po.supplier?.name} · {formatDate(po.orderDate)} · {money(po.totalAmount)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={po.status} />
          <Button variant="secondary" size="sm" loading={downloading} onClick={download}>
            Download PDF
          </Button>
        </div>
      </div>
    </Card>
  )
}

export function RequisitionDetail({
  prId,
  backTo,
  backLabel,
  allowOwnerActions = true,
}: {
  prId: string | number
  backTo: string
  backLabel: string
  allowOwnerActions?: boolean
}) {
  const toast = useToast()
  const [busy, setBusy] = useState<'submit' | 'cancel' | null>(null)
  const [confirming, setConfirming] = useState<'submit' | 'cancel' | null>(null)

  const detail = useAsync(() => getRequisition(prId), [prId])

  if (detail.loading) return <LoadingBlock label="Loading requisition…" />
  if (detail.error) return <ErrorState error={detail.error} onRetry={detail.reload} />
  if (!detail.data) return null

  const requisition = detail.data
  const isDraft = requisition.status === 'DRAFT'

  const act = async (action: 'submit' | 'cancel') => {
    setBusy(action)
    try {
      if (action === 'submit') await submitRequisition(requisition.prId)
      else await cancelRequisition(requisition.prId)
      toast.success(action === 'submit' ? 'Requisition submitted' : 'Requisition cancelled')
      setConfirming(null)
      detail.reload()
    } catch (caught) {
      toast.error(
        action === 'submit' ? 'Could not submit' : 'Could not cancel',
        caught instanceof ApiError ? caught.message : undefined,
      )
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link to={backTo} className="text-xs font-medium text-slate-500 hover:text-slate-800">
          ← {backLabel}
        </Link>
        {allowOwnerActions && isDraft ? (
          <div className="flex gap-2">
            <Link to={`/employee/requisitions/create?edit=${requisition.prId}`}>
              <Button variant="edit" size="sm">
                Edit draft
              </Button>
            </Link>
            <Button size="sm" onClick={() => setConfirming('submit')}>
              Submit for approval
            </Button>
            <Button size="sm" variant="danger" onClick={() => setConfirming('cancel')}>
              Cancel
            </Button>
          </div>
        ) : allowOwnerActions && (requisition.status === 'IN_APPROVAL' || requisition.status === 'APPROVED') ? (
          <Button size="sm" variant="danger" onClick={() => setConfirming('cancel')}>
            Cancel requisition
          </Button>
        ) : null}
      </div>

      <RequisitionSummary requisition={requisition} />
      <ApprovalTimeline steps={requisition.approvalSteps ?? []} />

      {requisition.status === 'PO_CREATED' ? <LinkedPurchaseOrder prId={requisition.prId} /> : null}

      {requisition.status === 'REJECTED' ? (
        <Alert tone="red" title="Rejected">
          This requisition was rejected. The rejection reason is shown against the step in the timeline above.
        </Alert>
      ) : null}

      <ConfirmDialog
        open={confirming === 'submit'}
        title="Submit for approval"
        description="The requisition becomes locked for editing and enters the approval workflow defined by the active rule."
        confirmLabel="Submit"
        busy={busy === 'submit'}
        onConfirm={() => act('submit')}
        onClose={() => setConfirming(null)}
      />
      <ConfirmDialog
        open={confirming === 'cancel'}
        title="Cancel requisition"
        description="This cannot be undone. Pending approval steps are skipped."
        confirmLabel="Cancel requisition"
        danger
        busy={busy === 'cancel'}
        onConfirm={() => act('cancel')}
        onClose={() => setConfirming(null)}
      />
    </div>
  )
}
