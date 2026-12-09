import { BudgetVarianceTable } from '../../components/BudgetVarianceTable'
import { PageHeader } from '../../components/ui'
import { useDocumentTitle } from '../../lib/hooks'

export default function BudgetVariancePage() {
  useDocumentTitle('Budget variance')

  return (
    <div>
      <PageHeader
        title="Budget variance"
        description="Department budgets against committed purchase order value. Sort any column, then export the table as PDF or Excel."
      />
      <BudgetVarianceTable />
    </div>
  )
}
