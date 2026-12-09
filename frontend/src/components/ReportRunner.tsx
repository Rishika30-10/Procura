import { useState } from 'react'
import { ApiError } from '../api/client'
import { exportReport, reportRows } from '../api/reports'
import type { ReportRow } from '../api/types'
import { addDays, formatDate, formatDateTime, money, number, percent, today } from '../lib/format'
import { useAsync } from '../lib/hooks'
import { REPORT_TYPES, reportType } from '../lib/reportTypes'
import type { ColumnKind, ReportTypeDef } from '../lib/reportTypes'
import { useToast } from './Toast'
import { DataTable } from './DataTable'
import type { Column } from './DataTable'
import { Button, Card, Field, PageHeader, Select, StatusBadge } from './ui'

function renderCell(value: ReportRow[string], kind: ColumnKind = 'text') {
  if (value === null || value === undefined || value === '') return '—'
  switch (kind) {
    case 'money':
      return money(Number(value))
    case 'number':
      return number(Number(value))
    case 'percent':
      return percent(Number(value))
    case 'date':
      return formatDate(String(value))
    case 'datetime':
      return formatDateTime(String(value))
    case 'status':
      return <StatusBadge status={String(value)} />
    default:
      return String(value)
  }
}

export function columnsFor(definition: ReportTypeDef): Column<ReportRow>[] {
  return definition.columns.map((column) => ({
    key: column.key,
    header: column.label,
    align: column.kind === 'money' || column.kind === 'number' || column.kind === 'percent' ? 'right' : 'left',
    render: (row) => renderCell(row[column.key], column.kind),
  }))
}

export function ReportRunner({
  types = REPORT_TYPES,
  initialType = types[0]?.type,
  heading,
  description,
}: {
  types?: ReportTypeDef[]
  initialType?: string
  heading?: string
  description?: string
}) {
  const toast = useToast()
  const [type, setType] = useState(initialType ?? types[0]?.type ?? 'spend-by-department')
  const [from, setFrom] = useState(addDays(-90))
  const [to, setTo] = useState(today())
  const [exporting, setExporting] = useState<'pdf' | 'excel' | null>(null)

  const definition = reportType(type)
  const report = useAsync<ReportRow[]>(() => reportRows(type, { from, to }), [type, from, to])

  const runExport = async (format: 'pdf' | 'excel') => {
    setExporting(format)
    try {
      await exportReport(type, format, { from, to })
      toast.success(`${format === 'pdf' ? 'PDF' : 'Excel'} download started`, definition.label)
    } catch (caught) {
      toast.error(
        `Could not export ${format === 'pdf' ? 'PDF' : 'Excel'}`,
        caught instanceof ApiError ? caught.message : undefined,
      )
    } finally {
      setExporting(null)
    }
  }

  const rows = report.data ?? []

  return (
    <div>
      {heading ? <PageHeader title={heading} description={description} /> : null}

      <Card className="mb-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_auto]">
          <Field label="Report" htmlFor="report-type">
            <Select
              id="report-type"
              value={type}
              onChange={(event) => setType(event.target.value)}
              disabled={types.length === 1}
            >
              {types.map((entry) => (
                <option key={entry.type} value={entry.type}>
                  {entry.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="From" htmlFor="report-from">
            <input
              id="report-from"
              type="date"
              value={from}
              max={to}
              onChange={(event) => setFrom(event.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-[#059669]/20"
            />
          </Field>
          <Field label="To" htmlFor="report-to">
            <input
              id="report-to"
              type="date"
              value={to}
              min={from}
              onChange={(event) => setTo(event.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-[#059669]/20"
            />
          </Field>
          <div className="flex items-end gap-2">
            <Button variant="secondary" loading={exporting === 'pdf'} onClick={() => runExport('pdf')}>
              PDF
            </Button>
            <Button variant="secondary" loading={exporting === 'excel'} onClick={() => runExport('excel')}>
              Excel
            </Button>
          </div>
        </div>
        <p className="mt-2 text-[11px] text-slate-500">{definition.description}</p>
      </Card>

      <DataTable
        columns={columnsFor(definition)}
        rows={rows}
        rowKey={(row) => JSON.stringify(row)}
        loading={report.loading}
        error={report.error}
        onRetry={report.reload}
        emptyTitle="No data for this range"
        emptyDescription="Widen the date range, or check that purchase orders exist for this period."
        footer={
          <div className="border-t border-slate-200 px-4 py-2 text-[11px] text-slate-500">
            {rows.length} row(s) · {formatDate(from)} → {formatDate(to)}
          </div>
        }
      />
    </div>
  )
}
