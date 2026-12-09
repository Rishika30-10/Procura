import { ReportRunner } from '../../components/ReportRunner'
import { useDocumentTitle } from '../../lib/hooks'

/**
 * Acceptance requires finance to reach all nine report types, not only the
 * spend-analysis tabs, so this page reuses the shared runner.
 */
export default function FinanceReportsPage() {
  useDocumentTitle('Reports')

  return (
    <ReportRunner
      heading="Reports"
      description="All nine report types with PDF and Excel export. Budget variance is also available on its own page."
    />
  )
}
