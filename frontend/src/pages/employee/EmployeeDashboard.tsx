import { Link } from 'react-router-dom'
import { getDashboard } from '../../api/dashboard'
import { myRequisitions } from '../../api/requisitions'
import { DashboardStats, StatsSkeleton } from '../../components/DashboardStats'
import { Button, Card, ErrorState, PageHeader, Skeleton, StatusBadge } from '../../components/ui'
import { formatDate, money } from '../../lib/format'
import { useAsync, useDocumentTitle } from '../../lib/hooks'

export default function EmployeeDashboard() {
  useDocumentTitle('Employee dashboard')
  const summary = useAsync(() => getDashboard(), [])
  const recent = useAsync(() => myRequisitions({ page: 0, size: 5 }), [])

  return (
    <div>
      <PageHeader
        title="My dashboard"
        description="Your requisitions, approvals and delivery progress."
        actions={
          <Link to="/employee/requisitions/create">
            <Button>New requisition</Button>
          </Link>
        }
      />

      {summary.loading ? <StatsSkeleton count={4} /> : null}
      {summary.error ? <ErrorState error={summary.error} onRetry={summary.reload} /> : null}
      {summary.data ? (
        <DashboardStats summary={summary.data} keys={['draft', 'inApproval', 'awaitingPo', 'rejected']} />
      ) : null}

      <div className="mt-6 grid gap-5 lg:grid-cols-[2fr_1fr]">
        <Card padded={false}>
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
            <h2 className="text-sm font-semibold text-slate-900">Recent requisitions</h2>
            <Link to="/employee/requisitions" className="text-xs font-medium text-[#059669] hover:underline">
              View all
            </Link>
          </div>
          {recent.loading ? (
            <div className="space-y-3 p-5" role="status" aria-label="Loading recent requisitions">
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
          ) : recent.error ? (
            <div className="p-4">
              <ErrorState error={recent.error} onRetry={recent.reload} />
            </div>
          ) : (recent.data?.content.length ?? 0) === 0 ? (
            <div className="p-5 text-xs text-slate-500">
              You have no requisitions yet.{' '}
              <Link to="/employee/requisitions/create" className="font-medium text-[#059669] hover:underline">
                Create the first one
              </Link>
              .
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {(recent.data?.content ?? []).map((requisition) => (
                <li key={requisition.prId}>
                  <Link
                    to={`/employee/requisitions/${requisition.prId}`}
                    className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 transition-colors duration-150 hover:bg-emerald-50"
                  >
                    <div>
                      <p className="text-sm font-medium text-slate-800">{requisition.title}</p>
                      <p className="text-[11px] text-slate-500">
                        {requisition.prNumber} · required by {formatDate(requisition.requiredByDate)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold text-slate-900">{money(requisition.totalAmount)}</span>
                      <StatusBadge status={requisition.status} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <h2 className="text-sm font-semibold text-slate-900">Quick actions</h2>
          <div className="mt-3 flex flex-col gap-2">
            <Link to="/employee/requisitions/create">
              <Button variant="secondary" className="w-full justify-start">
                Create a requisition
              </Button>
            </Link>
            <Link to="/employee/items">
              <Button variant="secondary" className="w-full justify-start">
                Browse the item catalog
              </Button>
            </Link>
            <Link to="/notifications">
              <Button variant="secondary" className="w-full justify-start">
                Check notifications
              </Button>
            </Link>
          </div>
          <p className="mt-3 text-[11px] leading-5 text-slate-500">
            A requisition starts as a draft. Submitting it locks the lines and starts the data-driven approval chain for
            its amount band.
          </p>
        </Card>
      </div>
    </div>
  )
}
