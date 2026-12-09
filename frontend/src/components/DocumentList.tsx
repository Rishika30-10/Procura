import { useState } from 'react'
import { ApiError } from '../api/client'
import { deleteDocument, listDocuments, uploadDocument, verifyDocument } from '../api/suppliers'
import type { SupplierDocument } from '../api/types'
import { formatDate } from '../lib/format'
import { useAsync } from '../lib/hooks'
import { useToast } from './Toast'
import { Button, Card, ConfirmDialog, EmptyState, ErrorState, Field, Input, RowAction, Spinner } from './ui'

export function DocumentList({ supplierId, canEdit }: { supplierId: number; canEdit: boolean }) {
  const toast = useToast()
  const documents = useAsync(() => listDocuments(supplierId), [supplierId])
  const [docType, setDocType] = useState('GST Certificate')
  const [expiryDate, setExpiryDate] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [busyDoc, setBusyDoc] = useState<number | null>(null)
  const [deleting, setDeleting] = useState<SupplierDocument | null>(null)

  const upload = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!file || !docType.trim()) return
    setUploading(true)
    try {
      await uploadDocument(supplierId, docType.trim(), expiryDate, file)
      toast.success('Document uploaded', file.name)
      setFile(null)
      setExpiryDate('')
      documents.reload()
    } catch (caught) {
      toast.error('Upload failed', caught instanceof ApiError ? caught.message : undefined)
    } finally {
      setUploading(false)
    }
  }

  const verify = async (document: SupplierDocument) => {
    setBusyDoc(document.docId)
    try {
      await verifyDocument(supplierId, document.docId)
      toast.success('Document verified', document.fileName)
      documents.reload()
    } catch (caught) {
      toast.error('Could not verify document', caught instanceof ApiError ? caught.message : undefined)
    } finally {
      setBusyDoc(null)
    }
  }

  const remove = async () => {
    if (!deleting) return
    setBusyDoc(deleting.docId)
    try {
      await deleteDocument(supplierId, deleting.docId)
      toast.success('Document deleted', deleting.fileName)
      setDeleting(null)
      documents.reload()
    } catch (caught) {
      toast.error('Could not delete document', caught instanceof ApiError ? caught.message : undefined)
    } finally {
      setBusyDoc(null)
    }
  }

  return (
    <div className="space-y-5">
      <Card padded={false}>
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
          <h2 className="text-sm font-semibold text-slate-900">Compliance documents</h2>
          {documents.loading ? <Spinner className="h-4 w-4 text-slate-400" /> : null}
        </div>

        {documents.error ? (
          <div className="p-4">
            <ErrorState error={documents.error} onRetry={documents.reload} />
          </div>
        ) : (documents.data?.length ?? 0) === 0 && !documents.loading ? (
          <div className="p-4">
            <EmptyState title="No documents uploaded" description="Tax and compliance certificates for this supplier appear here." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-thead">
                <tr>
                  {['Document', 'Type', 'Expiry', 'Status', ''].map((header, index) => (
                    <th
                      key={header || 'actions'}
                      className={`sticky top-0 z-10 bg-thead px-4 py-3 text-xs font-semibold uppercase tracking-[0.04em] text-slate-600 ${
                        index === 4 ? 'text-right' : 'text-left'
                      }`}
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {(documents.data ?? []).map((document) => (
                  <tr key={document.docId} className="transition-colors duration-150 hover:bg-emerald-50">
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-slate-800">{document.fileName}</p>
                      <p className="text-[11px] text-slate-400">{document.filePath ?? ''}</p>
                    </td>
                    <td className="px-4 py-3.5 text-sm text-slate-700">{document.docType}</td>
                    <td className="px-4 py-3.5 text-sm text-slate-700 tabular-nums">{formatDate(document.expiryDate)}</td>
                    <td className="px-4 py-3.5">
                      <span
                        className={
                          document.isVerified
                            ? 'rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700'
                            : 'rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800'
                        }
                      >
                        {document.isVerified ? 'Verified' : 'Pending verification'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {canEdit ? (
                        <div className="flex justify-end gap-2">
                          {!document.isVerified ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              loading={busyDoc === document.docId}
                              onClick={() => verify(document)}
                            >
                              Verify
                            </Button>
                          ) : null}
                          <RowAction kind="danger" onClick={() => setDeleting(document)}>
                            Delete
                          </RowAction>
                        </div>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {canEdit ? (
        <Card>
          <h2 className="text-sm font-semibold text-slate-900">Upload a document</h2>
          <form onSubmit={upload} className="mt-3 grid gap-3 sm:grid-cols-3">
            <Field label="Document type" htmlFor="docType" required>
              <Input
                id="docType"
                value={docType}
                onChange={(event) => setDocType(event.target.value)}
                placeholder="GST Certificate"
                required
              />
            </Field>
            <Field label="Expiry date" htmlFor="expiryDate">
              <Input
                id="expiryDate"
                type="date"
                value={expiryDate}
                onChange={(event) => setExpiryDate(event.target.value)}
              />
            </Field>
            <Field label="File" htmlFor="docFile" required>
              <input
                id="docFile"
                type="file"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs file:mr-2 file:rounded file:border-0 file:bg-slate-100 file:px-2 file:py-1 file:text-xs"
                required
              />
            </Field>
            <div className="sm:col-span-3">
              <Button type="submit" loading={uploading} disabled={!file || !docType.trim()}>
                Upload document
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      <ConfirmDialog
        open={deleting !== null}
        title="Delete document"
        description={deleting ? `Remove ${deleting.fileName} from this supplier?` : undefined}
        confirmLabel="Delete"
        danger
        busy={deleting !== null && busyDoc === deleting.docId}
        onConfirm={remove}
        onClose={() => setDeleting(null)}
      />
    </div>
  )
}
