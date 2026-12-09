import { PendingApprovalsTable } from '../../components/PendingApprovalsTable'
import { PageHeader } from '../../components/ui'
import { useDocumentTitle } from '../../lib/hooks'

export default function FinanceApprovalsPage() {
  useDocumentTitle('Budget approvals')

  return (
    <div>
      <PageHeader title="Budget approvals" description="Requisitions waiting on a finance-level decision." />
      <PendingApprovalsTable role="FINANCE" detailBase="/finance/approvals" />
    </div>
  )
}
