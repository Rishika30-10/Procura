import { Link } from 'react-router-dom'
import type { Requisition } from '../api/types'
import { formatDate, formatDateTime, money, number } from '../lib/format'
import { Badge, Card, DetailRow, StatusBadge } from './ui'

export function RequisitionSummary({
  requisition,
  prLink,
}: {
  requisition: Requisition
  prLink?: string
}) {
  const items = requisition.items ?? []

  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-semibold tracking-wide text-[#059669]">{requisition.prNumber}</p>
              <StatusBadge status={requisition.status} />
              <Badge tone="slate">Priority: {requisition.priority}</Badge>
            </div>
            <h1 className="mt-1 text-xl font-semibold tracking-tight text-slate-900">{requisition.title}</h1>
            <p className="mt-0.5 text-xs text-slate-500">
              Raised by {requisition.requester.fullName} ({requisition.requester.email}) ·{' '}
              {requisition.department.name} · {formatDateTime(requisition.createdAt)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Total value</p>
            <p className="text-xl font-semibold text-slate-900">{money(requisition.totalAmount)}</p>
            {prLink ? (
              <Link to={prLink} className="text-xs font-medium text-[#059669] hover:underline">
                Open linked record
              </Link>
            ) : null}
          </div>
        </div>

        <dl className="mt-4 grid gap-x-8 gap-y-0 sm:grid-cols-2">
          <DetailRow label="Required by">{formatDate(requisition.requiredByDate)}</DetailRow>
          <DetailRow label="Approval level">{requisition.currentLevel}</DetailRow>
          <DetailRow label="Department">{requisition.department.name}</DetailRow>
          <DetailRow label="Approval rule">
            {requisition.approvalRuleId ? `Rule #${requisition.approvalRuleId}` : '—'}
          </DetailRow>
        </dl>

        <div className="mt-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Justification</p>
          <p className="mt-1 text-sm leading-6 text-slate-700">{requisition.justification || '—'}</p>
        </div>
      </Card>

      <Card padded={false}>
        <div className="border-b border-slate-200 px-5 py-3">
          <h2 className="text-sm font-semibold text-slate-900">Line items</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-thead">
              <tr>
                <th className="sticky top-0 z-10 bg-thead px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.04em] text-slate-600">
                  Item
                </th>
                <th className="sticky top-0 z-10 bg-thead px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.04em] text-slate-600">
                  Category
                </th>
                <th className="sticky top-0 z-10 bg-thead px-4 py-3 text-right text-xs font-semibold uppercase tracking-[0.04em] text-slate-600">
                  Qty
                </th>
                <th className="sticky top-0 z-10 bg-thead px-4 py-3 text-right text-xs font-semibold uppercase tracking-[0.04em] text-slate-600">
                  Unit price
                </th>
                <th className="sticky top-0 z-10 bg-thead px-4 py-3 text-right text-xs font-semibold uppercase tracking-[0.04em] text-slate-600">
                  Line total
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {items.map((item) => (
                <tr key={item.prItemId} className="transition-colors duration-150 hover:bg-emerald-50">
                  <td className="px-4 py-3.5">
                    <p className="font-medium text-slate-800">{item.itemDescription}</p>
                    <p className="text-[11px] text-slate-400">
                      {item.masterItemId ? `Master item #${item.masterItemId}` : 'Free-text item'}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 text-sm text-slate-700">{item.category?.name ?? '—'}</td>
                  <td className="px-4 py-3.5 text-right text-sm text-slate-700 tabular-nums">
                    {number(item.quantity)} {item.unitOfMeasure}
                  </td>
                  <td className="px-4 py-3.5 text-right text-sm text-slate-700 tabular-nums">{money(item.estimatedUnitPrice)}</td>
                  <td className="px-4 py-3.5 text-right text-sm font-semibold text-slate-900 tabular-nums">
                    {money(item.lineTotal)}
                  </td>
                </tr>
              ))}
              {items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-sm text-slate-500">
                    No line items on this requisition.
                  </td>
                </tr>
              ) : null}
            </tbody>
            <tfoot>
              <tr className="border-t border-[#CBD5E1] bg-thead font-semibold">
                <td colSpan={4} className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-[0.04em] text-slate-600">
                  Total
                </td>
                <td className="px-4 py-3 text-right text-sm font-semibold text-slate-900 tabular-nums">
                  {money(requisition.totalAmount)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Card>
    </div>
  )
}
