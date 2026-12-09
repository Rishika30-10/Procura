import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ApiError } from '../../api/client'
import { listCategories } from '../../api/masterData'
import { createSupplier } from '../../api/suppliers'
import { useAsync, useDocumentTitle } from '../../lib/hooks'
import { useToast } from '../../components/Toast'
import { Button, Card, Field, FormError, Input, PageHeader, Textarea } from '../../components/ui'

export default function SupplierCreatePage({ basePath = '/procurement/suppliers' }: { basePath?: string }) {
  useDocumentTitle('Add supplier')
  const navigate = useNavigate()
  const toast = useToast()
  const categories = useAsync(() => listCategories(), [])

  const [name, setName] = useState('')
  const [contactPerson, setContactPerson] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [taxId, setTaxId] = useState('')
  const [categoryIds, setCategoryIds] = useState<number[]>([])
  const [error, setError] = useState<ApiError | null>(null)
  const [busy, setBusy] = useState(false)

  const toggleCategory = (categoryId: number) => {
    setCategoryIds((current) =>
      current.includes(categoryId) ? current.filter((id) => id !== categoryId) : [...current, categoryId],
    )
  }

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const supplier = await createSupplier({
        name: name.trim(),
        contactPerson: contactPerson.trim(),
        email: email.trim(),
        phone: phone.trim(),
        address: address.trim(),
        taxId: taxId.trim(),
        categoryIds,
      })
      toast.success('Supplier created', `${supplier.name} starts in PENDING until activated.`)
      navigate(`${basePath}/${supplier.supplierId}`)
    } catch (caught) {
      const apiError = caught instanceof ApiError ? caught : new ApiError('Could not create the supplier.', 0)
      setError(apiError)
      toast.error('Could not create supplier', apiError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Add supplier"
        description="New suppliers start in PENDING status and only ACTIVE suppliers can receive purchase orders."
        actions={
          <Link to={basePath}>
            <Button variant="secondary">Back to directory</Button>
          </Link>
        }
      />

      <Card>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <Field label="Supplier name" htmlFor="sup-name" required className="sm:col-span-2">
            <Input id="sup-name" value={name} onChange={(event) => setName(event.target.value)} required />
          </Field>
          <Field label="Contact person" htmlFor="sup-contact">
            <Input
              id="sup-contact"
              value={contactPerson}
              onChange={(event) => setContactPerson(event.target.value)}
            />
          </Field>
          <Field label="Email" htmlFor="sup-email">
            <Input id="sup-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
          </Field>
          <Field label="Phone" htmlFor="sup-phone">
            <Input id="sup-phone" value={phone} onChange={(event) => setPhone(event.target.value)} />
          </Field>
          <Field label="Tax ID" htmlFor="sup-tax">
            <Input id="sup-tax" value={taxId} onChange={(event) => setTaxId(event.target.value)} />
          </Field>
          <Field label="Address" htmlFor="sup-address" className="sm:col-span-2">
            <Textarea id="sup-address" value={address} onChange={(event) => setAddress(event.target.value)} />
          </Field>

          <div className="sm:col-span-2">
            <p className="text-xs font-semibold text-slate-700">Supply categories</p>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {(categories.data ?? []).map((category) => (
                <label
                  key={category.categoryId}
                  className={`flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs ${
                    categoryIds.includes(category.categoryId)
                      ? 'border-[#059669] bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  <input
                    type="checkbox"
                    className="accent-[#059669]"
                    checked={categoryIds.includes(category.categoryId)}
                    onChange={() => toggleCategory(category.categoryId)}
                  />
                  {category.name}
                </label>
              ))}
            </div>
          </div>

          {error ? (
            <div className="sm:col-span-2">
              <FormError error={error} />
            </div>
          ) : null}

          <div className="flex justify-end gap-2 sm:col-span-2">
            <Link to={basePath}>
              <Button variant="secondary" type="button">
                Cancel
              </Button>
            </Link>
            <Button type="submit" loading={busy} disabled={!name.trim()}>
              Create supplier
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
