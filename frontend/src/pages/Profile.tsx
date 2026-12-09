import { useState } from 'react'
import { changePassword, me as fetchMe } from '../api/auth'
import { ApiError } from '../api/client'
import { useAuth } from '../auth/session'
import { ROLE_LABEL } from '../nav'
import { useAsync, useDocumentTitle } from '../lib/hooks'
import { useToast } from '../components/Toast'
import { Alert, Button, Card, Field, FormError, Input, PageHeader, Spinner } from '../components/ui'

export default function Profile() {
  useDocumentTitle('Profile')
  const { session } = useAuth()
  const toast = useToast()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ApiError | null>(null)

  const profile = useAsync(async () => {
    try {
      return await fetchMe()
    } catch {
      return null
    }
  }, [])

  if (!session) return null

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    if (newPassword.length < 8) {
      setError(new ApiError('The new password must be at least 8 characters.', 400))
      return
    }
    if (newPassword !== confirmPassword) {
      setError(new ApiError('The new password and confirmation do not match.', 400))
      return
    }
    setBusy(true)
    try {
      await changePassword(session.userId, currentPassword, newPassword)
      toast.success('Password updated', 'Use the new password the next time you sign in.')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (caught) {
      setError(caught instanceof ApiError ? caught : new ApiError('Could not change the password.', 0))
    } finally {
      setBusy(false)
    }
  }

  const live = profile.data

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Profile" description="Your account details and password." />

      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <h2 className="text-sm font-semibold text-slate-900">Account</h2>
          {profile.loading ? (
            <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
              <Spinner className="h-3.5 w-3.5" /> Loading profile…
            </div>
          ) : null}
          {profile.error ? (
            <Alert tone="amber" title="Profile endpoint unavailable">
              {profile.error.message} The details below come from your sign-in session.
            </Alert>
          ) : null}
          <dl className="mt-3 divide-y divide-slate-100 text-sm">
            <div className="flex justify-between gap-3 py-2">
              <dt className="text-slate-500">Name</dt>
              <dd className="font-semibold text-slate-900">{live?.fullName ?? session.fullName}</dd>
            </div>
            <div className="flex justify-between gap-3 py-2">
              <dt className="text-slate-500">Email</dt>
              <dd className="text-slate-900">{live?.email ?? session.email}</dd>
            </div>
            <div className="flex justify-between gap-3 py-2">
              <dt className="text-slate-500">User ID</dt>
              <dd className="text-slate-900">{session.userId}</dd>
            </div>
            <div className="flex justify-between gap-3 py-2">
              <dt className="text-slate-500">Roles</dt>
              <dd className="text-right text-slate-900">
                {session.roles.map((role) => ROLE_LABEL[role]).join(', ')}
              </dd>
            </div>
          </dl>
          <p className="mt-3 text-[11px] leading-5 text-slate-500">
            Roles are assigned by an administrator. Use the workspace switcher in the header to change which menu is
            shown — the backend authorises every role you hold.
          </p>
        </Card>

        <Card>
          <h2 className="text-sm font-semibold text-slate-900">Change password</h2>
          <form onSubmit={submit} className="mt-3 space-y-3">
            <Field label="Current password" htmlFor="currentPassword" required>
              <Input
                id="currentPassword"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                required
              />
            </Field>
            <Field label="New password" htmlFor="newPassword" hint="At least 8 characters." required>
              <Input
                id="newPassword"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                required
              />
            </Field>
            <Field label="Confirm new password" htmlFor="confirmPassword" required>
              <Input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
              />
            </Field>
            {error ? <FormError error={error} /> : null}
            <Button type="submit" loading={busy} disabled={!currentPassword || !newPassword}>
              Update password
            </Button>
          </form>
        </Card>
      </div>
    </div>
  )
}
