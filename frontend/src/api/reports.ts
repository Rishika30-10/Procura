import { api, downloadFile } from './client'
import type { ReportRow } from './types'

export interface ReportRange {
  from?: string
  to?: string
}

export const availableReports = () => api.get<string[]>('/api/reports/available')

export const reportRows = (type: string, range: ReportRange = {}) =>
  api.get<ReportRow[]>(`/api/reports/${type}`, { from: range.from, to: range.to })

export const exportReport = (type: string, format: 'pdf' | 'excel', range: ReportRange = {}) =>
  downloadFile(`/api/reports/${type}/export`, `${type}.${format === 'pdf' ? 'pdf' : 'xlsx'}`, {
    format,
    from: range.from,
    to: range.to,
  })

export const poTrackingReport = (poId: number | string) =>
  api.get<ReportRow>(`/api/reports/po-tracking/${poId}`)
