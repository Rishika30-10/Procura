import { getDashboard } from '../../api/dashboard'
import { DashboardStats, StatsSkeleton } from '../../components/DashboardStats'
import { ActionCard, ErrorState, PageHeader } from '../../components/ui'
import { useAsync, useDocumentTitle } from '../../lib/hooks'

const LINKS = [
  {
    to: '/admin/users',
    icon: 'users',
    title: 'Users',
    body: 'Create accounts, assign departments and managers, suspend access.',
  },
  {
    to: '/admin/approval-rules',
    icon: 'sliders',
    title: 'Approval rules',
    body: 'Amount bands and the level chain each one creates.',
  },
  {
    to: '/admin/items',
    icon: 'box',
    title: 'Item catalog',
    body: 'Standard prices and units used when raising requisitions.',
  },
  {
    to: '/admin/departments',
    icon: 'building',
    title: 'Departments',
    body: 'Budget limits and the department head for each unit.',
  },
  {
    to: '/admin/suppliers',
    icon: 'truck',
    title: 'Suppliers',
    body: 'Onboarding, compliance documents and performance.',
  },
  {
    to: '/admin/reports',
    icon: 'chart',
    title: 'Reports',
    body: 'All nine report types with PDF and Excel export.',
  },
] as const

export default function AdminDashboard() {
  useDocumentTitle('Admin dashboard')
  const summary = useAsync(() => getDashboard(), [])

  return (
    <div>
      <PageHeader
        title="Admin dashboard"
        description="System-wide KPIs plus the master data that drives the workflow."
      />

      {summary.loading ? <StatsSkeleton count={6} /> : null}
      {summary.error ? <ErrorState error={summary.error} onRetry={summary.reload} /> : null}
      {summary.data ? (
        <DashboardStats
          summary={summary.data}
          keys={['inApproval', 'awaitingPo', 'openPos', 'latePos', 'spend', 'suppliers']}
        />
      ) : null}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {LINKS.map((link) => (
          <ActionCard
            key={link.to}
            icon={link.icon}
            title={link.title}
            description={link.body}
            to={link.to}
            actionLabel="Open"
          />
        ))}
      </div>
    </div>
  )
}
