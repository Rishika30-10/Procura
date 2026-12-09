import { ReportRunner } from '../../components/ReportRunner'
import { useDocumentTitle } from '../../lib/hooks'

export default function AdminReportsPage() {
  useDocumentTitle('Reports')

  return (
    <ReportRunner
      heading="Reports"
      description="All nine report types, with PDF and Excel exports. Defaults to the last three months."
    />
  )
}
