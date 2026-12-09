import { ApprovalHistoryTable } from '../../components/ApprovalHistoryTable'
import { PageHeader } from '../../components/ui'
import { useDocumentTitle } from '../../lib/hooks'

export default function FinanceHistoryPage() {
  useDocumentTitle('Finance approval history')

  return (
    <div>
      <PageHeader title="Approval history" description="Finance decisions with their comments and dates." />
      <ApprovalHistoryTable />
    </div>
  )
}
