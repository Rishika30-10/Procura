import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError } from '../api/client'
import { approveStep, rejectStep } from '../api/approvals'
import { getRequisition } from '../api/requisitions'
import { useAuth } from '../auth/session'
import { formatDateTime } from '../lib/format'
import { useAsync } from '../lib/hooks'
import { useToast } from './Toast'
import { ApprovalTimeline } from './ApprovalTimeline'
import { RequisitionSummary } from './RequisitionSummary'
import { Alert, Button, Card, ErrorState, Field, LoadingBlock, Textarea } from './ui'

export function ApprovalDetail({
  prId,
  backTo,
  backLabel,
}: {
  prId: string | number
  backTo: string
  backLabel: string
}) {
  const { session } = useAuth()
  const toast = useToast()
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState<'approve' | 'reject' | null>(null)

  const detail = useAsync(() => getRequisition(prId), [prId])

  if (detail.loading) return <LoadingBlock label="Loading requisition…" />
  if (detail.error) return <ErrorState error={detail.error} onRetry={detail.reload} />
  if (!detail.data) return null

  const requisition = detail.data
  const myPendingStep = (requisition.approvalSteps ?? []).find(
    (step) =>
      step.status === 'PENDING' &&
      (step.approver?.userId === session?.userId ||
        (!step.approver && session ? session.roles.includes(step.approverRole) : false)),
  )

  const decide = async (action: 'approve' | 'reject') => {
    if (!myPendingStep) return
    setBusy(action)
    try {
      if (action === 'approve') await approveStep(myPendingStep.stepId, comment.trim() || undefined)
      else await rejectStep(myPendingStep.stepId, comment.trim())
      toast.success(action === 'approve' ? 'Requisition approved' : 'Requisition rejected')
      setComment('')
      detail.reload()
    } catch (caught) {
      toast.error(
        action === 'approve' ? 'Could not approve' : 'Could not reject',
        caught instanceof ApiError ? caught.message : undefined,
      )
    } finally {
      setBusy(null)
    }
  }

  const overdue = myPendingStep?.overdue

  return (
    <div className="space-y-5">
      <Link to={backTo} className="text-xs font-medium text-slate-500 hover:text-slate-800">
        ← {backLabel}
      </Link>

      <RequisitionSummary requisition={requisition} />

      {myPendingStep ? (
        <Card className={overdue ? 'border-rose-200' : undefined}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Your decision</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Level {myPendingStep.levelNo} · Due {formatDateTime(myPendingStep.dueDate)}
                {overdue ? ' · overdue' : ''}
              </p>
            </div>
            {overdue ? (
              <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-rose-700">
                Overdue
              </span>
            ) : null}
          </div>

          <div className="mt-3">
            <Field
              label="Comment"
              htmlFor="approval-comment"
              hint="Optional when approving, required when rejecting."
            >
              <Textarea
                id="approval-comment"
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                placeholder="Add context for the requester and the next approver…"
              />
            </Field>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button loading={busy === 'approve'} onClick={() => decide('approve')}>
              Approve
            </Button>
            <Button
              variant="danger"
              loading={busy === 'reject'}
              disabled={comment.trim().length === 0}
              onClick={() => decide('reject')}
              title={comment.trim().length === 0 ? 'A comment is required to reject' : undefined}
            >
              Reject
            </Button>
            {comment.trim().length === 0 ? (
              <span className="text-[11px] text-slate-500">Rejecting requires a written reason.</span>
            ) : null}
          </div>
        </Card>
      ) : (
        <Alert tone="blue" title="No action needed from you">
          You have no pending approval step on this requisition. The timeline below shows its full routing.
        </Alert>
      )}

      <ApprovalTimeline steps={requisition.approvalSteps ?? []} />
    </div>
  )
}
