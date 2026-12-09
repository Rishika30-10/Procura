import { useState } from 'react'
import { listSuppliers } from '../../api/suppliers'
import { listReceipts } from '../../api/receipts'
import { ReceiptsTable } from '../../components/ReceiptsTable'
import { Button, Card, Field, Input, PageHeader, Select } from '../../components/ui'
import { useAsync, useDocumentTitle, usePaged } from '../../lib/hooks'

export default function GoodsReceiptsPage() {
  useDocumentTitle('Goods receipts')
  const [poId, setPoId] = useState('')
  const [supplierId, setSupplierId] = useState<number | ''>('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const suppliers = useAsync(() => listSuppliers({ page: 0, size: 200 }), [])
  const receipts = usePaged(
    (page) =>
      listReceipts({
        poId: poId ? Number(poId) : undefined,
        supplierId: supplierId || undefined,
        from: from || undefined,
        to: to || undefined,
        page,
        size: 10,
      }),
    [poId, supplierId, from, to],
  )

  return (
    <div>
      <PageHeader
        title="Goods receipts"
        description="Every delivery recorded against a purchase order, filterable by order, supplier and date."
      />

      <Card className="mb-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="PO number / id" htmlFor="gr-po">
            <Input
              id="gr-po"
              value={poId}
              onChange={(event) => setPoId(event.target.value.replace(/[^0-9]/g, ''))}
              placeholder="e.g. 6"
              inputMode="numeric"
            />
          </Field>
          <Field label="Supplier" htmlFor="gr-supplier">
            <Select
              id="gr-supplier"
              value={supplierId}
              onChange={(event) => setSupplierId(event.target.value ? Number(event.target.value) : '')}
            >
              <option value="">All suppliers</option>
              {(suppliers.data?.content ?? []).map((supplier) => (
                <option key={supplier.supplierId} value={supplier.supplierId}>
                  {supplier.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Received from" htmlFor="gr-from">
            <Input id="gr-from" type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
          </Field>
          <Field label="Received to" htmlFor="gr-to">
            <Input id="gr-to" type="date" value={to} onChange={(event) => setTo(event.target.value)} />
          </Field>
        </div>
        <div className="mt-3 flex justify-end">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setPoId('')
              setSupplierId('')
              setFrom('')
              setTo('')
            }}
          >
            Clear filters
          </Button>
        </div>
      </Card>

      <ReceiptsTable
        receipts={receipts.data?.content ?? []}
        loading={receipts.loading}
        error={receipts.error}
        onRetry={receipts.reload}
        poLinkBase="/procurement/purchase-orders"
        meta={receipts.data}
        onPageChange={receipts.setPage}
      />
    </div>
  )
}
