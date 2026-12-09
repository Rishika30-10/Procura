export type ColumnKind = 'text' | 'money' | 'number' | 'percent' | 'date' | 'datetime' | 'status'

export interface ReportColumn {
  key: string
  label: string
  kind?: ColumnKind
}

export interface ReportTypeDef {
  type: string
  label: string
  description: string
  columns: ReportColumn[]
}

/**
 * Column keys follow the row payloads returned by /api/reports/{type}. Every type
 * listed in the contract is listed here, including budget-variance.
 */
export const REPORT_TYPES: ReportTypeDef[] = [
  {
    type: 'spend-by-department',
    label: 'Spend by department',
    description: 'Committed purchase order value per department.',
    columns: [
      { key: 'department_name', label: 'Department' },
      { key: 'budget_limit', label: 'Budget limit', kind: 'money' },
      { key: 'po_count', label: 'POs', kind: 'number' },
      { key: 'total_spend', label: 'Total spend', kind: 'money' },
      { key: 'budget_used_percent', label: 'Budget used', kind: 'percent' },
    ],
  },
  {
    type: 'spend-by-category',
    label: 'Spend by category',
    description: 'Where the money goes across item categories.',
    columns: [
      { key: 'category_name', label: 'Category' },
      { key: 'po_count', label: 'POs', kind: 'number' },
      { key: 'total_spend', label: 'Total spend', kind: 'money' },
    ],
  },
  {
    type: 'spend-by-supplier',
    label: 'Spend by supplier',
    description: 'Supplier concentration and share of total spend.',
    columns: [
      { key: 'supplier_name', label: 'Supplier' },
      { key: 'po_count', label: 'POs', kind: 'number' },
      { key: 'total_spend', label: 'Total spend', kind: 'money' },
      { key: 'share_percent', label: 'Share', kind: 'percent' },
    ],
  },
  {
    type: 'monthly-spend',
    label: 'Monthly spend',
    description: 'Order value grouped by calendar month.',
    columns: [
      { key: 'month_label', label: 'Month' },
      { key: 'po_count', label: 'POs', kind: 'number' },
      { key: 'total_spend', label: 'Total spend', kind: 'money' },
    ],
  },
  {
    type: 'supplier-scorecard',
    label: 'Supplier scorecard',
    description: 'Quality, compliance and on-time delivery by supplier.',
    columns: [
      { key: 'supplier_name', label: 'Supplier' },
      { key: 'status', label: 'Status', kind: 'status' },
      { key: 'po_count', label: 'POs', kind: 'number' },
      { key: 'total_spend', label: 'Total spend', kind: 'money' },
      { key: 'avg_quality', label: 'Quality', kind: 'number' },
      { key: 'avg_compliance', label: 'Compliance', kind: 'number' },
      { key: 'on_time_percent', label: 'On time', kind: 'percent' },
    ],
  },
  {
    type: 'approval-turnaround',
    label: 'Approval turnaround',
    description: 'Hours taken to clear each requisition.',
    columns: [
      { key: 'pr_number', label: 'Requisition' },
      { key: 'department_name', label: 'Department' },
      { key: 'total_amount', label: 'Amount', kind: 'money' },
      { key: 'status', label: 'Status', kind: 'status' },
      { key: 'submitted_at', label: 'Submitted', kind: 'datetime' },
      { key: 'completed_at', label: 'Completed', kind: 'datetime' },
      { key: 'turnaround_hours', label: 'Hours', kind: 'number' },
    ],
  },
  {
    type: 'price-variance',
    label: 'Price variance',
    description: 'Standard price versus actual supplier pricing.',
    columns: [
      { key: 'item_name', label: 'Item' },
      { key: 'standard_price', label: 'Standard', kind: 'money' },
      { key: 'min_price', label: 'Min', kind: 'money' },
      { key: 'max_price', label: 'Max', kind: 'money' },
      { key: 'avg_price', label: 'Average', kind: 'money' },
      { key: 'total_quantity', label: 'Qty', kind: 'number' },
      { key: 'price_spread_percent', label: 'Spread', kind: 'percent' },
      { key: 'potential_saving', label: 'Potential saving', kind: 'money' },
    ],
  },
  {
    type: 'po-status',
    label: 'PO status',
    description: 'Count and value of purchase orders by status.',
    columns: [
      { key: 'status', label: 'Status', kind: 'status' },
      { key: 'po_count', label: 'Count', kind: 'number' },
      { key: 'total_amount', label: 'Value', kind: 'money' },
    ],
  },
  {
    type: 'budget-variance',
    label: 'Budget variance',
    description: 'Department budget against committed spend.',
    columns: [
      { key: 'department_name', label: 'Department' },
      { key: 'budget_limit', label: 'Budget limit', kind: 'money' },
      { key: 'committed_spend', label: 'Committed', kind: 'money' },
      { key: 'remaining_budget', label: 'Remaining', kind: 'money' },
      { key: 'budget_used_percent', label: 'Used', kind: 'percent' },
      { key: 'po_count', label: 'POs', kind: 'number' },
    ],
  },
]

export function reportType(type: string): ReportTypeDef {
  return REPORT_TYPES.find((entry) => entry.type === type) ?? REPORT_TYPES[0]
}

/** Budget-variance is the only type a department head may run. */
export const DEPT_HEAD_REPORT_TYPES = ['spend-by-department']
