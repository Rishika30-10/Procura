import { useMemo, useState } from 'react'
import { ApiError } from '../api/client'
import { exportReport, reportRows } from '../api/reports'
import type { ReportRow } from '../api/types'
import { addDays, formatDate, money, number, percent, today } from '../lib/format'
import { reportType } from '../lib/reportTypes'
import { useAsync } from '../lib/hooks'
import { useToast } from './Toast'
import { Button, Card, ErrorState, Field, LoadingBlock, Progress } from './ui'

type SortKey = 'department_name' | 'budget_limit' | 'committed_spend' | 'remaining_budget' | 'budget_used_percent' | 'po_count'

const HEADERS: Array<{ key: SortKey; label: string; numeric?: boolean }> = [
  { key: 'department_name', label: 'Department' },
  { key: 'budget_limit', label: 'Budget limit', numeric: true },
  { key: 'committed_spend', label: 'Committed', numeric: true },
  { key: 'remaining_budget', label: 'Remaining', numeric: true },
  { key: 'budget_used_percent', label: 'Used' },
  { key: 'po_count', label: 'POs', numeric: true },
]

export function BudgetVarianceTable({ canExport = true }: { canExport?: boolean }) {
  const toast = useToast()
  const [from, setFrom] = useState(addDays(-365))
  const [to, setTo] = useState(today())
  const [sort, setSort] = useState<{ key: SortKey; direction: 'asc' | 'desc' }>({
    key: 'budget_used_percent',
    direction: 'desc',
  })
  const [exporting, setExporting] = useState<'pdf' | 'excel' | null>(null)

  const report = useAsync<ReportRow[]>(() => reportRows('budget-variance', { from, to }), [from, to])
  const definition = reportType('budget-variance')

  const rows = useMemo(() => {
    const data = [...(report.data ?? [])]
    data.sort((left, right) => {
      const a = left[sort.key]
      const b = right[sort.key]
      if (sort.key === 'department_name') {
        return sort.direction === 'asc'
          ? String(a).localeCompare(String(b))
          : String(b).localeCompare(String(a))
      }
      const first = Number(a ?? 0)
      const second = Number(b ?? 0)
      return sort.direction === 'asc' ? first - second : second - first
    })
    return data
  }, [report.data, sort])

  const totals = useMemo(() => {
    const initial = { budget: 0, committed: 0, remaining: 0, pos: 0 }
    return rows.reduce<typeof initial>(
      (accumulator, row) => ({
        budget: accumulator.budget + Number(row.budget_limit ?? 0),
        committed: accumulator.committed + Number(row.committed_spend ?? 0),
        remaining: accumulator.remaining + Number(row.remaining_budget ?? 0),
        pos: accumulator.pos + Number(row.po_count ?? 0),
      }),
      initial,
    )
  }, [rows])

  const toggleSort = (key: SortKey) => {
    setSort((current) =>
      current.key === key
        ? { key, direction: current.direction === 'asc' ? 'desc' : 'asc' }
        : { key, direction: key === 'department_name' ? 'asc' : 'desc' },
    )
  }

  const runExport = async (format: 'pdf' | 'excel') => {
    setExporting(format)
    try {
      await exportReport('budget-variance', format, { from, to })
      toast.success(`${format === 'pdf' ? 'PDF' : 'Excel'} download started`, definition.label)
    } catch (caught) {
      toast.error('Export failed', caught instanceof ApiError ? caught.message : undefined)
    } finally {
      setExporting(null)
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-wrap items-end gap-3">
          <Field label="From" htmlFor="bv-from">
            <input
              id="bv-from"
              type="date"
              value={from}
              max={to}
              onChange={(event) => setFrom(event.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm focus:border-[#059669] focus:outline-none"
            />
          </Field>
          <Field label="To" htmlFor="bv-to">
            <input
              id="bv-to"
              type="date"
              value={to}
              min={from}
              onChange={(event) => setTo(event.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm focus:border-[#059669] focus:outline-none"
            />
          </Field>
          <div className="ml-auto flex items-end gap-2">
            {canExport ? (
              <>
                <Button variant="secondary" loading={exporting === 'pdf'} onClick={() => runExport('pdf')}>
                  Export PDF
                </Button>
                <Button variant="secondary" loading={exporting === 'excel'} onClick={() => runExport('excel')}>
                  Export Excel
                </Button>
              </>
            ) : null}
          </div>
        </div>
        <p className="mt-2 text-[11px] text-slate-500">
          Budget limit versus committed purchase order value per department · {formatDate(from)} → {formatDate(to)}
        </p>
      </Card>

      {report.error ? <ErrorState error={report.error} onRetry={report.reload} /> : null}
      {report.loading && rows.length === 0 ? <LoadingBlock label="Loading budget variance…" /> : null}

      {rows.length > 0 ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,42,61,0.04)]">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-thead">
                <tr>
                  {HEADERS.map((header) => (
                    <th
                      key={header.key}
                      scope="col"
                      className={`sticky top-0 z-10 bg-thead px-4 py-3 text-xs font-semibold uppercase tracking-[0.04em] text-slate-600 ${
                        header.numeric || header.key === 'budget_used_percent' ? 'text-right' : 'text-left'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleSort(header.key)}
                        className={`inline-flex items-center gap-1 transition-colors duration-150 ${
                          sort.key === header.key ? 'text-[#047857]' : 'hover:text-slate-800'
                        }`}
                      >
                        {header.label}
                        {sort.key === header.key ? (
                          <span aria-hidden="true">
                            {sort.direction === 'asc' ? '▲' : '▼'}
                          </span>
                        ) : null}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {rows.map((row) => {
                  const used = Number(row.budget_used_percent ?? 0)
                  return (
                    <tr
                      key={String(row.department_id ?? row.department_name)}
                      className="transition-colors duration-150 hover:bg-emerald-50"
                    >
                      <td className="px-4 py-3.5 text-sm font-semibold text-slate-900">
                        {String(row.department_name ?? '—')}
                      </td>
                      <td className="px-4 py-3.5 text-right text-sm text-slate-700 tabular-nums">
                        {money(Number(row.budget_limit ?? 0))}
                      </td>
                      <td className="px-4 py-3.5 text-right text-sm text-slate-700 tabular-nums">
                        {money(Number(row.committed_spend ?? 0))}
                      </td>
                      <td
                        className={`px-4 py-3.5 text-right text-sm tabular-nums ${
                          Number(row.remaining_budget ?? 0) < 0 ? 'text-rose-600' : 'text-slate-700'
                        }`}
                      >
                        {money(Number(row.remaining_budget ?? 0))}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          <span
                            className={
                              used > 100
                                ? 'text-xs font-semibold text-rose-600 tabular-nums'
                                : 'text-xs text-slate-600 tabular-nums'
                            }
                          >
                            {percent(used)}
                          </span>
                          <div className="w-24">
                            <Progress value={used} />
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right text-sm text-slate-700 tabular-nums">
                        {number(Number(row.po_count ?? 0))}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
              <tfoot>
                <tr className="border-t border-[#CBD5E1] bg-thead text-xs font-semibold text-slate-600">
                  <td className="px-4 py-3">Total</td>
                  <td className="px-4 py-3 text-right tabular-nums">{money(totals.budget)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{money(totals.committed)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{money(totals.remaining)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {percent(totals.budget ? (totals.committed / totals.budget) * 100 : 0)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{number(totals.pos)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      ) : null}

      {!report.loading && !report.error && rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center text-sm text-slate-500">
          No budget data for this range.
        </div>
      ) : null}
    </div>
  )
}
