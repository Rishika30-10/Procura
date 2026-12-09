import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ApiError } from '../api/client'
import { useAuth } from '../auth/session'
import { ROLE_HOME } from '../nav'
import { Alert, Field, Icon, Input, Spinner, cn } from '../components/ui'

const DEMO_ACCOUNTS = [
  { email: 'admin@proc.com', role: 'Administrator' },
  { email: 'emp1@proc.com', role: 'Employee' },
  { email: 'mgr.it@proc.com', role: 'Manager' },
  { email: 'head.it@proc.com', role: 'Department Head' },
  { email: 'fin@proc.com', role: 'Finance' },
  { email: 'proc@proc.com', role: 'Procurement' },
]

const CARD =
  'overflow-hidden rounded-[20px] border border-[#E2E8F0] bg-white shadow-[0_10px_40px_rgba(5,150,105,0.10),0_2px_6px_rgba(15,42,61,0.06)]'

const FIELD_INPUT =
  'h-12! rounded-[10px]! border-[#CBD5E1]! text-sm focus:border-[#059669]! focus:shadow-[0_0_0_3px_rgba(16,185,129,0.25)]! focus:ring-0!'

export default function SignIn() {
  const { session, activeRole, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (session) {
    const from = (location.state as { from?: string } | null)?.from
    return <Navigate to={from ?? (activeRole ? ROLE_HOME[activeRole] : '/')} replace />
  }

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const next = await login(email, password)
      const from = (location.state as { from?: string } | null)?.from
      navigate(from ?? ROLE_HOME[next.roles[0]], { replace: true })
    } catch (caught) {
      const apiError = caught instanceof ApiError ? caught : null
      setError(apiError?.message ?? 'Sign-in failed. Check your email and password.')
    } finally {
      setBusy(false)
    }
  }

  const canSubmit = Boolean(email && password) && !busy

  return (
    <div className="relative isolate flex min-h-screen overflow-hidden bg-[linear-gradient(135deg,#ECFDF5_0%,#F6F9F7_45%,#E6F4F1_100%)] p-4 sm:p-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-28 -top-28 h-[420px] w-[420px] rounded-full bg-[#10B981] opacity-15 blur-[80px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-36 -right-28 h-[480px] w-[480px] rounded-full bg-[#0D9488] opacity-[0.12] blur-[80px]"
      />

      <div className="relative z-10 m-auto w-full max-w-[480px]">
        <div className="mb-8 flex flex-col items-center gap-2 text-center">
          <img
            src="/brand/procura-icon.png"
            alt="Procura"
            width={56}
            height={56}
            className="h-14 w-14 shrink-0 rounded-xl"
          />
          <div>
            <p className="text-2xl font-bold leading-tight text-[#0F2A3D]">Procura</p>
            <p className="text-[10px] uppercase tracking-wider text-[#64748B]">Procurement, Made Simple</p>
          </div>
        </div>

        <div className={CARD}>
          <div className="h-1 bg-[linear-gradient(90deg,#10B981,#047857)]" />
          <div className="p-5 sm:p-6">
            <h2 className="text-[28px] font-bold leading-tight tracking-tight text-[#0F2A3D]">Sign in</h2>
            <p className="mt-1.5 text-sm text-slate-500">
              Use your corporate procurement account. Accounts are created by an administrator.
            </p>

            <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
              <Field label="Email" htmlFor="email" required>
                <div className="relative">
                  <Icon
                    name="mail"
                    className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400"
                  />
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="username"
                    placeholder="you@company.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                    className={cn(FIELD_INPUT, 'pl-10')}
                  />
                </div>
              </Field>
              <Field label="Password" htmlFor="password" required>
                <div className="relative">
                  <Icon
                    name="lock"
                    className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400"
                  />
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                    className={cn(FIELD_INPUT, 'pl-10 pr-11')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((next) => !next)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-400 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-600"
                  >
                    <Icon name={showPassword ? 'eye-off' : 'eye'} className="h-[18px] w-[18px]" />
                  </button>
                </div>
              </Field>

              {error ? <Alert tone="red">{error}</Alert> : null}

              <button
                type="submit"
                disabled={busy || !email || !password}
                className={cn(
                  'inline-flex h-12 w-full items-center justify-center gap-1.5 rounded-[10px] text-sm font-semibold text-white shadow-[0_4px_12px_rgba(5,150,105,0.25)] transition duration-150',
                  canSubmit
                    ? 'bg-[linear-gradient(135deg,#10B981,#047857)] hover:-translate-y-px hover:shadow-[0_6px_16px_rgba(5,150,105,0.32)]'
                    : 'cursor-not-allowed bg-[#A7F3D0] opacity-80 shadow-none',
                )}
              >
                {busy ? <Spinner className="h-4 w-4" /> : null}
                Sign in
              </button>
            </form>

            <p className="mt-3 text-[11px] leading-5 text-slate-500">
              This is a development build: authentication is header-based (X-User-Id), not JWT. There is no self-service
              sign-up, password reset or role selection — ask an administrator.
            </p>
          </div>
        </div>

        <div className={cn(CARD, 'mt-6 p-5')}>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Seed accounts</p>
            <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-semibold text-[#B45309]">
              Development only
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-500">Password for all: Password@123</p>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.email}
                type="button"
                onClick={() => {
                  setEmail(account.email)
                  setPassword('Password@123')
                  setError(null)
                }}
                className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-white px-2.5 py-2 text-left text-[11px] transition duration-150 hover:-translate-y-0.5 hover:border-[#A7F3D0] hover:bg-[#ECFDF5]"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#ECFDF5] text-xs font-semibold text-[#047857]">
                  {account.role.charAt(0)}
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-medium text-slate-800">{account.role}</span>
                  <span className="block truncate text-slate-500">{account.email}</span>
                </span>
              </button>
            ))}
          </div>
        </div>

        <p className="mt-8 text-center text-xs text-[#64748B]">© 2026 Procura · Procurement, Made Simple</p>
      </div>
    </div>
  )
}
