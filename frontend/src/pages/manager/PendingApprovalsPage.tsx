import { PendingApprovalsTable } from '../../components/PendingApprovalsTable'
import { PageHeader } from '../../components/ui'
import { useDocumentTitle } from '../../lib/hooks'

export default function PendingApprovalsPage() {
  useDocumentTitle('Pending approvals')

  return (
    <div>
      <PageHeader
        title="Pending approvals"
        description="Approval steps assigned to you. Overdue items are highlighted in red."
      />
      <PendingApprovalsTable role="MANAGER" detailBase="/manager/approvals" />
    </div>
  )
}
