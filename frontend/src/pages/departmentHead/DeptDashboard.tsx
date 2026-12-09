import { Link } from 'react-router-dom'
import { getDashboard } from '../../api/dashboard'
import { DashboardStats, StatsSkeleton } from '../../components/DashboardStats'
import { ActionCard, Button, ErrorState, PageHeader } from '../../components/ui'
import { useAsync, useDocumentTitle } from '../../lib/hooks'

export default function DeptDashboard() {
  useDocumentTitle('Department dashboard')
  const summary = useAsync(() => getDashboard(), [])

  return (
    <div>
      <PageHeader
        title="Department dashboard"
        description="Department-scoped requisitions, approvals and spend."
        actions={
          <Link to="/department-head/approvals">
            <Button>Department approvals</Button>
          </Link>
        }
      />

      {summary.loading ? <StatsSkeleton count={5} /> : null}
      {summary.error ? <ErrorState error={summary.error} onRetry={summary.reload} /> : null}
      {summary.data ? (
        <DashboardStats
          summary={summary.data}
          keys={['pendingApprovals', 'overdueApprovals', 'inApproval', 'awaitingPo', 'spend']}
        />
      ) : null}

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <ActionCard
          icon="document"
          title="Department requisitions"
          description="Every requisition raised in your department, with its current approval level."
          to="/department-head/requisitions"
          actionLabel="Open list"
        />
        <ActionCard
          icon="clock"
          title="Approval history"
          description="Your recorded decisions and their comments."
          to="/department-head/history"
          actionLabel="Open history"
        />
        <ActionCard
          icon="pie"
          title="Department spend"
          description="Spend by department is the only report your role can run; it is scoped automatically."
          to="/department-head/reports"
          actionLabel="Run report"
        />
      </div>
    </div>
  )
}
