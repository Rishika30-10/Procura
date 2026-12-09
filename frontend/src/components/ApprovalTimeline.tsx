import type { ApprovalStep } from '../api/types'
import { formatDateTime } from '../lib/format'
import { ROLE_LABEL } from '../nav'
import { Card, StatusBadge, cn } from './ui'

export function ApprovalTimeline({ steps, title = 'Approval timeline' }: { steps: ApprovalStep[]; title?: string }) {
  const ordered = [...steps].sort((left, right) => left.levelNo - right.levelNo)

  return (
    <Card>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
        <span className="text-[11px] text-slate-500">{ordered.length} level(s) from the routing rule</span>
      </div>

      {ordered.length === 0 ? (
        <p className="text-xs text-slate-500">No approval steps yet — the requisition has not been submitted.</p>
      ) : (
        <ol className="space-y-3">
          {ordered.map((step) => {
            const overdue = step.overdue || (step.status === 'PENDING' && step.dueDate && new Date(step.dueDate) < new Date())
            return (
              <li
                key={step.stepId}
                className={cn(
                  'rounded-lg border px-3.5 py-3',
                  overdue ? 'border-rose-200 bg-rose-50/50' : 'border-slate-200 bg-white',
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-[11px] font-semibold text-slate-600">
                      {step.levelNo}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Level {step.levelNo} · {ROLE_LABEL[step.approverRole] ?? step.approverRole}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {step.approver ? `${step.approver.fullName} · ${step.approver.email}` : 'Unassigned approver'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {overdue && step.status === 'PENDING' ? (
                      <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-rose-700">
                        Overdue
                      </span>
                    ) : null}
                    <StatusBadge status={step.status} />
                  </div>
                </div>

                <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-[11px] text-slate-500">
                  <span>Due {formatDateTime(step.dueDate)}</span>
                  <span>{step.actedAt ? `Acted ${formatDateTime(step.actedAt)}` : 'Awaiting action'}</span>
                </div>

                {step.comments ? (
                  <p className="mt-2 rounded bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700">{step.comments}</p>
                ) : null}
              </li>
            )
          })}
        </ol>
      )}
    </Card>
  )
}
