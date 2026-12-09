import { ApprovalHistoryTable } from '../../components/ApprovalHistoryTable'
import { PageHeader } from '../../components/ui'
import { useDocumentTitle } from '../../lib/hooks'

export default function DeptHistoryPage() {
  useDocumentTitle('Department approval history')

  return (
    <div>
      <PageHeader title="Approval history" description="Approval steps you have decided on." />
      <ApprovalHistoryTable />
    </div>
  )
}
