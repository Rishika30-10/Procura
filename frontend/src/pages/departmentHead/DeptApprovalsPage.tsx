import { PendingApprovalsTable } from '../../components/PendingApprovalsTable'
import { PageHeader } from '../../components/ui'
import { useDocumentTitle } from '../../lib/hooks'

export default function DeptApprovalsPage() {
  useDocumentTitle('Department approvals')

  return (
    <div>
      <PageHeader
        title="Department approvals"
        description="Approval steps assigned to the department head role."
      />
      <PendingApprovalsTable role="DEPT_HEAD" detailBase="/department-head/approvals" />
    </div>
  )
}
