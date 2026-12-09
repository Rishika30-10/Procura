import { ApprovalHistoryTable } from '../../components/ApprovalHistoryTable'
import { PageHeader } from '../../components/ui'
import { useDocumentTitle } from '../../lib/hooks'

export default function ApprovalHistoryPage() {
  useDocumentTitle('Approval history')

  return (
    <div>
      <PageHeader title="Approval history" description="Every approval and rejection you have recorded." />
      <ApprovalHistoryTable />
    </div>
  )
}
