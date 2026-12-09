import { Link } from 'react-router-dom'
import { getDashboard } from '../../api/dashboard'
import { DashboardStats, StatsSkeleton } from '../../components/DashboardStats'
import { ActionCard, Button, ErrorState, PageHeader } from '../../components/ui'
import { useAsync, useDocumentTitle } from '../../lib/hooks'

export default function ProcurementDashboard() {
  useDocumentTitle('Procurement dashboard')
  const summary = useAsync(() => getDashboard(), [])

  return (
    <div>
      <PageHeader
        title="Procurement dashboard"
        description="Approved demand, supplier coverage and the purchase order pipeline."
        actions={
          <Link to="/procurement/purchase-orders">
            <Button>Purchase orders</Button>
          </Link>
        }
      />

      {summary.loading ? <StatsSkeleton count={5} /> : null}
      {summary.error ? <ErrorState error={summary.error} onRetry={summary.reload} /> : null}
      {summary.data ? (
        <DashboardStats
          summary={summary.data}
          keys={['awaitingPo', 'openPos', 'latePos', 'spend', 'suppliers']}
        />
      ) : null}

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <ActionCard
          icon="check-circle"
          title="Approved requisitions"
          description="Fully approved requisitions that do not have a live purchase order yet."
          to="/procurement/requisitions/approved"
          actionLabel="Generate a PO"
        />
        <ActionCard
          icon="package"
          title="Goods receipts"
          description="Record partial deliveries and track every receipt by PO, supplier or date."
          to="/procurement/goods-receipts"
          actionLabel="Open receipts"
        />
        <ActionCard
          icon="truck"
          title="Supplier directory"
          description="Onboard suppliers, verify compliance documents and review performance."
          to="/procurement/suppliers"
          actionLabel="Manage suppliers"
        />
      </div>
    </div>
  )
}
