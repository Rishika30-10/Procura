import { Link } from 'react-router-dom'
import { getDashboard } from '../../api/dashboard'
import { pendingWithRequisitions } from '../../api/approvals'
import { DashboardStats, StatsSkeleton } from '../../components/DashboardStats'
import { Button, Card, ErrorState, PageHeader, Skeleton, StatusBadge } from '../../components/ui'
import { formatDate, money } from '../../lib/format'
import { useAsync, useDocumentTitle } from '../../lib/hooks'

export default function ManagerDashboard() {
  useDocumentTitle('Manager dashboard')
  const summary = useAsync(() => getDashboard(), [])
  const pending = useAsync(() => pendingWithRequisitions('MANAGER', 0, 5), [])

  return (
    <div>
      <PageHeader
        title="Manager dashboard"
        description="Approvals waiting on you and the requisitions raised by your team."
        actions={
          <Link to="/manager/approvals">
            <Button>Review approvals</Button>
          </Link>
        }
      />

      {summary.loading ? <StatsSkeleton count={4} /> : null}
      {summary.error ? <ErrorState error={summary.error} onRetry={summary.reload} /> : null}
      {summary.data ? (
        <DashboardStats summary={summary.data} keys={['pendingApprovals', 'overdueApprovals', 'inApproval', 'awaitingPo']} />
      ) : null}

      <div className="mt-6 grid gap-5 lg:grid-cols-[2fr_1fr]">
        <Card padded={false}>
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
            <h2 className="text-sm font-semibold text-slate-900">Waiting on your decision</h2>
            <Link to="/manager/approvals" className="text-xs font-medium text-[#059669] hover:underline">
              View all
            </Link>
          </div>
          {pending.loading ? (
            <div className="space-y-3 p-5" role="status" aria-label="Loading approvals">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="flex items-center justify-between gap-4">
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3.5 w-48" />
                    <Skeleton className="h-3 w-32" />
                  </div>
                  <Skeleton className="h-5 w-20 rounded-full" />
                </div>
              ))}
            </div>
          ) : pending.error ? (
            <div className="p-4">
              <ErrorState error={pending.error} onRetry={pending.reload} />
            </div>
          ) : (pending.data?.rows.length ?? 0) === 0 ? (
            <div className="p-5 text-xs text-slate-500">Nothing is waiting on you right now.</div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {(pending.data?.rows ?? []).map(({ step, requisition }) => (
                <li key={step.stepId}>
                  <Link
                    to={requisition ? `/manager/approvals/${requisition.prId}` : '/manager/approvals'}
                    className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 transition-colors duration-150 hover:bg-emerald-50"
                  >
                    <div>
                      <p className="text-sm font-medium text-slate-800">
                        {requisition?.title ?? `Approval step ${step.stepId}`}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {requisition?.prNumber ?? '—'} · {requisition?.requester.fullName ?? '—'} · due{' '}
                        <span className={step.overdue ? 'font-semibold text-rose-600' : ''}>{formatDate(step.dueDate)}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium">{money(requisition?.totalAmount ?? null)}</span>
                      <StatusBadge status={step.status} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <h2 className="text-sm font-semibold text-slate-900">Team shortcuts</h2>
          <div className="mt-3 flex flex-col gap-2">
            <Link to="/manager/team">
              <Button variant="secondary" className="w-full justify-start">
                Team requisitions
              </Button>
            </Link>
            <Link to="/manager/history">
              <Button variant="secondary" className="w-full justify-start">
                My approval history
              </Button>
            </Link>
          </div>
          <p className="mt-3 text-[11px] leading-5 text-slate-500">
            Team requisitions cover your direct reports only. Approving moves the requisition to the next level defined by
            its routing rule.
          </p>
        </Card>
      </div>
    </div>
  )
}
