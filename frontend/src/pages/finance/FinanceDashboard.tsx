import { Link } from 'react-router-dom'
import { getDashboard } from '../../api/dashboard'
import { DashboardStats, StatsSkeleton } from '../../components/DashboardStats'
import { ActionCard, Button, ErrorState, PageHeader } from '../../components/ui'
import { useAsync, useDocumentTitle } from '../../lib/hooks'

export default function FinanceDashboard() {
  useDocumentTitle('Finance dashboard')
  const summary = useAsync(() => getDashboard(), [])

  return (
    <div>
      <PageHeader
        title="Finance dashboard"
        description="Budget approvals, committed spend and variance against department budgets."
        actions={
          <Link to="/finance/budget-variance">
            <Button>Budget variance</Button>
          </Link>
        }
      />

      {summary.loading ? <StatsSkeleton count={6} /> : null}
      {summary.error ? <ErrorState error={summary.error} onRetry={summary.reload} /> : null}
      {summary.data ? (
        <DashboardStats
          summary={summary.data}
          keys={['pendingApprovals', 'overdueApprovals', 'awaitingPo', 'openPos', 'spend', 'suppliers']}
        />
      ) : null}

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <ActionCard
          icon="check-circle"
          title="Budget approvals"
          description="Finance-level approval steps. Approving commits the requisition to the remaining levels of its rule."
          to="/finance/approvals"
          actionLabel="Review approvals"
        />
        <ActionCard
          icon="pie"
          title="Spend overview"
          description="Spend by department, category, month and price variance, each exportable as PDF or Excel."
          to="/finance/spend-analysis"
          actionLabel="Open spend analysis"
        />
      </div>
    </div>
  )
}
