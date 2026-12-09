import { ReportRunner } from '../../components/ReportRunner'
import { useDocumentTitle } from '../../lib/hooks'

export default function ProcurementReportsPage() {
  useDocumentTitle('Reports')

  return (
    <ReportRunner
      heading="Reports"
      description="All nine report types with PDF and Excel export. Defaults to the last three months."
    />
  )
}
