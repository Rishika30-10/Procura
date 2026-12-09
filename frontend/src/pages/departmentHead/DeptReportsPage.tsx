import { ReportRunner } from '../../components/ReportRunner'
import { REPORT_TYPES } from '../../lib/reportTypes'
import { useDocumentTitle } from '../../lib/hooks'

export default function DeptReportsPage() {
  useDocumentTitle('Department spend')

  const allowed = REPORT_TYPES.filter((report) => report.type === 'spend-by-department')

  return (
    <ReportRunner
      types={allowed}
      heading="Department spend"
      description="Spend by department only — the backend scopes this report to your own department."
    />
  )
}
