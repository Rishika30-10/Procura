import type { ReactNode } from 'react'
import type { ApiError } from '../api/client'
import { EmptyState, ErrorState, Skeleton, cn } from './ui'

export interface Column<T> {
  key: string
  header: string
  render: (row: T) => ReactNode
  align?: 'left' | 'right' | 'center'
  width?: string
  className?: string
}

export interface PageMeta {
  page: number
  totalPages: number
  totalElements: number
  size: number
}

interface DataTableProps<T> {
  columns: Column<T>[]
  rows: T[]
  rowKey: (row: T) => number | string
  loading?: boolean
  error?: ApiError | null
  onRetry?: () => void
  emptyTitle?: string
  emptyDescription?: string
  emptyAction?: ReactNode
  meta?: PageMeta | null
  onPageChange?: (page: number) => void
  onRowClick?: (row: T) => void
  footer?: ReactNode
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading = false,
  error = null,
  onRetry,
  emptyTitle = 'Nothing to show yet',
  emptyDescription,
  emptyAction,
  meta,
  onPageChange,
  onRowClick,
  footer,
}: DataTableProps<T>) {
  if (error) return <ErrorState error={error} onRetry={onRetry} />

  const showEmpty = !loading && rows.length === 0

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,42,61,0.04)]">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-thead">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  style={column.width ? { width: column.width } : undefined}
                  className={cn(
                    'sticky top-0 z-10 bg-thead px-4 py-3 text-xs font-semibold uppercase tracking-[0.04em] text-slate-600',
                    column.align === 'right' && 'text-right',
                    column.align === 'center' && 'text-center',
                    !column.align && 'text-left',
                    column.className,
                  )}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {loading
              ? Array.from({ length: 5 }).map((_, index) => (
                  <tr key={`skeleton-${index}`}>
                    {columns.map((column) => (
                      <td key={column.key} className="px-4 py-3">
                        <Skeleton
                          className={cn('h-3.5 w-full max-w-[160px]', column.align === 'right' && 'ml-auto')}
                        />
                      </td>
                    ))}
                  </tr>
                ))
              : rows.map((row) => (
                  <tr
                    key={rowKey(row)}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={cn(
                      'align-middle transition-colors duration-150 hover:bg-emerald-50',
                      onRowClick && 'cursor-pointer focus-within:bg-emerald-50',
                    )}
                  >
                    {columns.map((column) => (
                      <td
                        key={column.key}
                        className={cn(
                          'px-4 py-3 text-sm text-slate-700',
                          column.align === 'right' && 'text-right tabular-nums',
                          column.align === 'center' && 'text-center',
                        )}
                      >
                        {column.render(row)}
                      </td>
                    ))}
                  </tr>
                ))}
          </tbody>
        </table>
      </div>

      {showEmpty ? (
        <div className="p-4">
          <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />
        </div>
      ) : null}

      {footer}

      {meta && onPageChange ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-2.5 text-xs text-slate-500">
          <span>
            {meta.totalElements === 0
              ? 'No records'
              : `Page ${meta.page + 1} of ${Math.max(meta.totalPages, 1)} · ${meta.totalElements} records`}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={loading || meta.page === 0}
              onClick={() => onPageChange(meta.page - 1)}
              className="inline-flex h-9 items-center rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs font-medium text-slate-600 transition-colors duration-150 hover:bg-emerald-50 hover:text-[#047857] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-white disabled:hover:text-slate-600"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={loading || meta.page + 1 >= meta.totalPages}
              onClick={() => onPageChange(meta.page + 1)}
              className="inline-flex h-9 items-center rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs font-medium text-slate-600 transition-colors duration-150 hover:bg-emerald-50 hover:text-[#047857] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-white disabled:hover:text-slate-600"
            >
              Next
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
