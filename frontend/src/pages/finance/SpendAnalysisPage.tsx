import { useState } from 'react'
import { ReportRunner } from '../../components/ReportRunner'
import { PageHeader, Tabs } from '../../components/ui'
import { REPORT_TYPES } from '../../lib/reportTypes'
import { useDocumentTitle } from '../../lib/hooks'

type Tab = 'spend-by-department' | 'spend-by-category' | 'monthly-spend' | 'price-variance'

export default function SpendAnalysisPage() {
  useDocumentTitle('Spend analysis')
  const [tab, setTab] = useState<Tab>('spend-by-department')

  const definition = REPORT_TYPES.filter((report) => report.type === tab)

  return (
    <div>
      <PageHeader
        title="Spend overview"
        description="Department, category and monthly spend, plus price variance against standard prices."
      />
      <div className="mb-4">
        <Tabs
          tabs={[
            { value: 'spend-by-department', label: 'By department' },
            { value: 'spend-by-category', label: 'By category' },
            { value: 'monthly-spend', label: 'Monthly' },
            { value: 'price-variance', label: 'Price variance' },
          ]}
          value={tab}
          onChange={setTab}
        />
      </div>
      <ReportRunner types={definition} initialType={tab} />
    </div>
  )
}
