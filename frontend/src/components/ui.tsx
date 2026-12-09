import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react'
import { ApiError } from '../api/client'
import type { Tone } from '../lib/status'
import { statusMeta } from '../lib/status'

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ')
}

const TONE_CLASSES: Record<Tone, string> = {
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  amber: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  red: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  slate: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  blue: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  violet: 'bg-violet-50 text-violet-700 ring-violet-600/20',
}

export function Badge({ tone = 'slate', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset whitespace-nowrap',
        TONE_CLASSES[tone],
      )}
    >
      {children}
    </span>
  )
}

type StatusGroup = 'green' | 'amber' | 'red' | 'blue' | 'slate'

const STATUS_GROUP: Record<string, StatusGroup> = {
  APPROVED: 'green',
  COMPLETED: 'green',
  RECEIVED: 'green',
  ACTIVE: 'green',
  CLOSED: 'green',
  PENDING: 'amber',
  WAITING: 'amber',
  AWAITING: 'amber',
  IN_PROGRESS: 'amber',
  PARTIALLY_RECEIVED: 'amber',
  SUSPENDED: 'amber',
  REJECTED: 'red',
  CANCELLED: 'red',
  OVERDUE: 'red',
  LATE: 'red',
  BLACKLISTED: 'red',
  IN_APPROVAL: 'blue',
  IN_REVIEW: 'blue',
  OPEN: 'blue',
  SUBMITTED: 'blue',
  PO_CREATED: 'blue',
  SENT_TO_SUPPLIER: 'blue',
  ACKNOWLEDGED: 'blue',
  DRAFT: 'slate',
  INACTIVE: 'slate',
  UNKNOWN: 'slate',
  SKIPPED: 'slate',
  CREATED: 'slate',
}

const STATUS_PILL: Record<StatusGroup, string> = {
  green: 'bg-[#DCFCE7] text-[#166534]',
  amber: 'bg-[#FEF3C7] text-[#B45309]',
  red: 'bg-[#FEE2E2] text-[#B91C1C]',
  blue: 'bg-[#DBEAFE] text-[#1D4ED8]',
  slate: 'bg-[#F1F5F9] text-[#475569]',
}

const STATUS_DOT: Record<StatusGroup, string> = {
  green: 'bg-[#16A34A]',
  amber: 'bg-[#F59E0B]',
  red: 'bg-[#DC2626]',
  blue: 'bg-[#2563EB]',
  slate: 'bg-[#94A3B8]',
}

export function StatusBadge({ status }: { status: string | null | undefined }) {
  const meta = statusMeta(status)
  const group = STATUS_GROUP[(status ?? '').toUpperCase().replace(/\s+/g, '_')] ?? 'slate'
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold',
        STATUS_PILL[group],
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', STATUS_DOT[group])} aria-hidden="true" />
      {meta.label}
    </span>
  )
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string
  description?: string
  actions?: ReactNode
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-[28px] font-bold leading-tight tracking-tight text-slate-900">{title}</h1>
        {description ? <p className="mt-1.5 max-w-2xl text-[15px] leading-6 text-slate-500">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  )
}

export function Card({
  children,
  className,
  padded = true,
}: {
  children: ReactNode
  className?: string
  padded?: boolean
}) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,42,61,0.04),0_4px_12px_rgba(15,42,61,0.04)]',
        padded && 'p-5',
        className,
      )}
    >
      {children}
    </div>
  )
}

export function CardHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
      {action}
    </div>
  )
}

type ButtonVariant = 'primary' | 'secondary' | 'edit' | 'ghost' | 'danger-ghost' | 'danger'

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-[#059669] text-white hover:bg-[#047857] shadow-sm',
  secondary:
    'bg-white text-[#475569] ring-1 ring-[#CBD5E1] hover:bg-slate-50 hover:text-[#334155] shadow-sm',
  edit: 'bg-[#2563EB] text-white hover:bg-[#1D4ED8] shadow-sm focus-visible:shadow-[0_0_0_3px_rgba(37,99,235,0.25)]',
  ghost: 'text-[#047857] hover:bg-[#ECFDF5]',
  'danger-ghost': 'text-[#DC2626] hover:bg-[#FEE2E2] hover:text-[#B91C1C]',
  danger: 'bg-[#DC2626] text-white hover:bg-[#B91C1C] shadow-sm focus-visible:shadow-[0_0_0_3px_rgba(220,38,38,0.25)]',
}

const ROW_ACTION_STYLES = {
  edit: 'text-[#2563EB] hover:bg-[#DBEAFE] hover:text-[#1D4ED8] focus-visible:shadow-[0_0_0_3px_rgba(37,99,235,0.25)]',
  danger: 'text-[#DC2626] hover:bg-[#FEE2E2] hover:text-[#B91C1C] focus-visible:shadow-[0_0_0_3px_rgba(220,38,38,0.25)]',
  activate: 'text-[#047857] hover:bg-[#ECFDF5] hover:text-[#047857] focus-visible:shadow-[0_0_0_3px_rgba(16,185,129,0.25)]',
} as const

export function RowAction({
  kind = 'activate',
  onClick,
  children,
  className,
}: {
  kind?: keyof typeof ROW_ACTION_STYLES
  onClick?: () => void
  children: ReactNode
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold no-underline transition-colors duration-150 focus-visible:outline-none',
        ROW_ACTION_STYLES[kind],
        className,
      )}
    >
      {children}
    </button>
  )
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: 'sm' | 'md'
  loading?: boolean
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  className,
  children,
  disabled,
  ...rest
}: ButtonProps) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition duration-150 disabled:cursor-not-allowed disabled:opacity-50',
        size === 'sm' ? 'px-2.5 py-1.5 text-xs' : 'px-3.5 py-2 text-sm',
        BUTTON_VARIANTS[variant],
        className,
      )}
    >
      {loading ? <Spinner className="h-3.5 w-3.5" /> : null}
      {children}
    </button>
  )
}

const CONTROL =
  'w-full rounded-[10px] border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-[#059669] focus:outline-none focus:shadow-[0_0_0_3px_rgba(16,185,129,0.25)] focus:ring-0 disabled:bg-slate-50 disabled:text-slate-500'

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...rest} className={cn(CONTROL, 'h-10', className)} />
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...rest} className={cn(CONTROL, 'h-10 pr-8', className)}>
      {children}
    </select>
  )
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...rest} className={cn(CONTROL, 'min-h-[84px] resize-y', className)} />
}

export function Field({
  label,
  htmlFor,
  hint,
  error,
  required,
  children,
  className,
}: {
  label: string
  htmlFor?: string
  hint?: string
  error?: string
  required?: boolean
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={htmlFor} className="text-xs font-semibold text-slate-700">
        {label}
        {required ? <span className="ml-0.5 text-rose-600">*</span> : null}
      </label>
      {children}
      {error ? (
        <p className="text-xs text-rose-600">{error}</p>
      ) : hint ? (
        <p className="text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  )
}

export type IconName =
  | 'dashboard'
  | 'users'
  | 'shield'
  | 'building'
  | 'tag'
  | 'box'
  | 'truck'
  | 'sliders'
  | 'chart'
  | 'bell'
  | 'user'
  | 'search'
  | 'plus'
  | 'document'
  | 'check-circle'
  | 'clock'
  | 'pie'
  | 'receipt'
  | 'package'
  | 'wallet'
  | 'alert'
  | 'arrow-right'
  | 'mail'
  | 'lock'
  | 'eye'
  | 'eye-off'
  | 'logout'
  | 'info'
  | 'message'
  | 'send'
  | 'refresh'
  | 'close'

const ICON_PATHS: Record<IconName, ReactNode> = {
  dashboard: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3.5 20a5.5 5.5 0 0 1 11 0" />
      <path d="M16 5.5a2.6 2.6 0 0 1 0 5" />
      <path d="M17.5 14.2A4.4 4.4 0 0 1 21 20" />
    </>
  ),
  shield: <path d="M12 3 5 6v5.5c0 4.3 3 7.3 7 8.5 4-1.2 7-4.2 7-8.5V6l-7-3Z" />,
  building: (
    <>
      <path d="M4 21V6.5A1.5 1.5 0 0 1 5.5 5h7A1.5 1.5 0 0 1 14 6.5V21" />
      <path d="M14 10h4.5a1.5 1.5 0 0 1 1.5 1.5V21" />
      <path d="M3 21h18" />
      <path d="M7 9h4M7 13h4M7 17h4M17 14h1M17 17.5h1" />
    </>
  ),
  tag: (
    <>
      <path d="M20.5 12.3 12.3 20.5a1.8 1.8 0 0 1-2.5 0l-6.3-6.3a1.8 1.8 0 0 1-.5-1.3l.3-6.1a1.8 1.8 0 0 1 1.7-1.7l6.1-.3a1.8 1.8 0 0 1 1.3.5l6.3 6.3a1.8 1.8 0 0 1 0 2.5Z" />
      <circle cx="8.5" cy="8.5" r="1.2" />
    </>
  ),
  box: (
    <>
      <path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5v-9Z" />
      <path d="M3.5 7.5 12 12l8.5-4.5M12 12v9" />
    </>
  ),
  truck: (
    <>
      <path d="M3 7.5h10v9H3z" />
      <path d="M13 10.5h4l3 3v3h-7z" />
      <circle cx="7" cy="18.5" r="1.7" />
      <circle cx="17" cy="18.5" r="1.7" />
    </>
  ),
  sliders: (
    <>
      <path d="M4 7h9M18 7h2M4 12h3M12 12h8M4 17h7M16 17h4" />
      <circle cx="15.5" cy="7" r="1.8" />
      <circle cx="9.5" cy="12" r="1.8" />
      <circle cx="13.5" cy="17" r="1.8" />
    </>
  ),
  chart: (
    <>
      <path d="M4 20V4M4 20h16" />
      <path d="M8 16v-4M12.5 16V8M17 16v-6M21 16v-3" />
    </>
  ),
  bell: (
    <path d="M10 2.5a5 5 0 0 0-5 5v3l-1.2 2.4a.6.6 0 0 0 .54.87h11.32a.6.6 0 0 0 .54-.87L15 10.5v-3a5 5 0 0 0-5-5ZM8 16.2a2.2 2.2 0 0 0 4 0" />
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4.5 4.5" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  document: (
    <>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
      <path d="M14 3v5h5M8.5 13h7M8.5 16.5h5" />
    </>
  ),
  'check-circle': (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M8 12.3l2.7 2.7 5.5-5.5" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 1.8" />
    </>
  ),
  pie: (
    <>
      <path d="M12 3a9 9 0 1 0 9 9h-9V3Z" />
      <path d="M14.5 3.7A9 9 0 0 1 20.3 9.5h-5.8V3.7Z" />
    </>
  ),
  receipt: (
    <>
      <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" />
      <path d="M9 8h6M9 12h6" />
    </>
  ),
  package: (
    <>
      <path d="M3.5 8.5 12 4l8.5 4.5v7L12 20l-8.5-4.5v-7Z" />
      <path d="M3.5 8.5 12 13l8.5-4.5M12 13v7" />
    </>
  ),
  wallet: (
    <>
      <path d="M3.5 7.5v9A2.5 2.5 0 0 0 6 19h12.5a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2H5.5a2 2 0 0 1 0-4h11" />
      <circle cx="16.5" cy="13.5" r="1.1" />
    </>
  ),
  alert: (
    <>
      <path d="M12 4.5 3 20h18L12 4.5Z" />
      <path d="M12 10v4.5M12 17.2v.1" />
    </>
  ),
  'arrow-right': <path d="M5 12h13M13 6.5 18.5 12 13 17.5" />,
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="m4 7.5 8 5.5 8-5.5" />
    </>
  ),
  lock: (
    <>
      <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
    </>
  ),
  eye: (
    <>
      <path d="M2.5 12S6 6 12 6s9.5 6 9.5 6S18 18 12 18 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.8" />
    </>
  ),
  'eye-off': (
    <>
      <path d="M4 4l16 16" />
      <path d="M9.6 5.4A9.6 9.6 0 0 1 12 5c6 0 9.5 7 9.5 7a16 16 0 0 1-3.1 3.8" />
      <path d="M6.3 7.4A16 16 0 0 0 2.5 12S6 19 12 19a9.6 9.6 0 0 0 4.4-1.1" />
      <path d="M10.1 10.2a2.7 2.7 0 0 0 3.7 3.7" />
    </>
  ),
  logout: (
    <>
      <path d="M9.5 4.5h-3A1.5 1.5 0 0 0 5 6v12a1.5 1.5 0 0 0 1.5 1.5h3" />
      <path d="M15 8l4 4-4 4" />
      <path d="M19 12H9.5" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5.5" />
      <path d="M12 7.8v.1" />
    </>
  ),
  message: (
    <path d="M20.5 11.5c0 4.1-3.8 7.4-8.5 7.4-1 0-2-.2-2.9-.5L4 20l1.4-4.2a7 7 0 0 1-1.9-4.3c0-4.1 3.8-7.4 8.5-7.4s8.5 3.3 8.5 7.4Z" />
  ),
  send: (
    <>
      <path d="M20.5 3.5 10 14M20.5 3.5l-6.3 17-4.2-6.5L3.5 9.8 20.5 3.5Z" />
    </>
  ),
  refresh: (
    <>
      <path d="M20 12a8 8 0 1 1-2.5-5.8" />
      <path d="M20 4v4.5h-4.5" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6 6 18" />,
}

export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className ?? 'h-4 w-4'}
    >
      {ICON_PATHS[name]}
    </svg>
  )
}

export type TileTone = 'slate' | 'amber' | 'red' | 'blue' | 'green' | 'teal'

const TILE_CLASSES: Record<TileTone, string> = {
  slate: 'bg-slate-100 text-slate-500',
  amber: 'bg-[#FEF3C7] text-[#B45309]',
  red: 'bg-[#FEE2E2] text-[#DC2626]',
  blue: 'bg-[#DBEAFE] text-[#2563EB]',
  green: 'bg-[#D1FAE5] text-[#047857]',
  teal: 'bg-[#CCFBF1] text-[#0D9488]',
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = 'slate',
  zero = false,
  interactive = false,
}: {
  label: string
  value: ReactNode
  hint?: string
  icon?: IconName
  tone?: TileTone
  zero?: boolean
  interactive?: boolean
}) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,42,61,0.04),0_4px_12px_rgba(15,42,61,0.04)] transition duration-150',
        interactive &&
          'hover:-translate-y-0.5 hover:border-[#A7F3D0] hover:shadow-[0_2px_6px_rgba(15,42,61,0.07),0_12px_28px_rgba(15,42,61,0.08)]',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p
          className="min-w-0 truncate text-xs font-semibold uppercase leading-5 tracking-[0.03em] text-slate-500"
          title={label}
        >
          {label}
        </p>
        {icon ? (
          <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', TILE_CLASSES[tone])}>
            <Icon name={icon} className="h-5 w-5" />
          </span>
        ) : null}
      </div>
      <p
        className={cn(
          'mt-3 text-[32px] font-bold leading-none tracking-tight',
          zero ? 'text-[#94A3B8]' : 'text-[#0F2A3D]',
        )}
      >
        {value}
      </p>
      <p className="mt-2 min-h-5 text-[13px] leading-5 text-slate-500">{hint}</p>
    </div>
  )
}

export function ActionCard({
  title,
  description,
  to,
  actionLabel,
  icon,
}: {
  title: string
  description: string
  to: string
  actionLabel: string
  icon: IconName
}) {
  return (
    <Card className="flex h-full flex-col">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#047857]">
          <Icon name={icon} className="h-[18px] w-[18px]" />
        </span>
        <h2 className="pt-1.5 text-sm font-semibold text-slate-900">{title}</h2>
      </div>
      <p className="mt-3 text-[13px] leading-6 text-slate-500">{description}</p>
      <Link
        to={to}
        className="mt-auto inline-flex w-fit items-center gap-1 pt-4 text-[13px] font-semibold text-[#047857] transition duration-150 hover:underline"
      >
        {actionLabel}
        <Icon name="arrow-right" className="h-3.5 w-3.5" />
      </Link>
    </Card>
  )
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={cn(
        'inline-block animate-spin rounded-full border-2 border-current border-t-transparent',
        className ?? 'h-5 w-5',
      )}
    />
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn('skeleton', className)} />
}

export function LoadingBlock({ label = 'Loading…' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-label={label}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,42,61,0.04)]"
    >
      <div className="space-y-3">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-8 w-24" />
        <Skeleton className="h-3 w-48" />
      </div>
      <span className="sr-only">{label}</span>
    </div>
  )
}

export function EmptyState({
  title,
  description,
  action,
  icon = 'document',
}: {
  title: string
  description?: string
  action?: ReactNode
  icon?: IconName
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#047857]">
        <Icon name={icon} className="h-6 w-6" />
      </span>
      <div>
        <p className="text-base font-semibold text-slate-900">{title}</p>
        {description ? <p className="mt-1 max-w-md text-sm text-slate-500">{description}</p> : null}
      </div>
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  )
}

export function ErrorState({ error, onRetry }: { error: ApiError; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FEE2E2] text-[#DC2626]">
        <Icon name="alert" className="h-6 w-6" />
      </span>
      <div>
        <p className="text-base font-semibold text-slate-900">Something went wrong</p>
        <p className="mt-1 max-w-md text-sm text-slate-500">{error.message}</p>
        {error.status === 403 ? (
          <p className="mt-1 max-w-md text-sm text-slate-500">
            The backend refused this request for your roles. Open a page your role owns, or sign in with another account.
          </p>
        ) : null}
      </div>
      {onRetry ? (
        <Button size="sm" variant="secondary" onClick={onRetry} className="mt-1">
          Try again
        </Button>
      ) : null}
    </div>
  )
}

export function Alert({
  tone = 'red',
  title,
  children,
}: {
  tone?: 'red' | 'amber' | 'green' | 'blue'
  title?: string
  children: ReactNode
}) {
  const styles = {
    red: 'border-rose-200 bg-rose-50 text-rose-800',
    amber: 'border-amber-200 bg-amber-50 text-amber-900',
    green: 'border-emerald-200 bg-emerald-50 text-emerald-900',
    blue: 'border-sky-200 bg-sky-50 text-sky-900',
  }[tone]
  return (
    <div className={cn('rounded-lg border px-3.5 py-3 text-xs leading-5', styles)}>
      {title ? <p className="mb-0.5 text-sm font-semibold">{title}</p> : null}
      {children}
    </div>
  )
}

export function FormError({ error }: { error: ApiError | null }) {
  if (!error) return null
  const fieldErrors = error.fieldErrors ? Object.entries(error.fieldErrors) : []
  return (
    <Alert tone="red" title={error.status === 403 ? 'Access denied' : 'Could not save'}>
      <p>{error.message}</p>
      {fieldErrors.length > 0 ? (
        <ul className="mt-1 list-inside list-disc">
          {fieldErrors.map(([field, message]) => (
            <li key={field}>
              <span className="font-medium">{field}:</span> {message}
            </li>
          ))}
        </ul>
      ) : null}
    </Alert>
  )
}

export function Modal({
  open,
  title,
  description,
  children,
  footer,
  onClose,
  width = 'max-w-lg',
}: {
  open: boolean
  title: string
  description?: string
  children: ReactNode
  footer?: ReactNode
  onClose: () => void
  width?: string
}) {
  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-4 sm:items-center">
      <div className={cn('w-full rounded-xl bg-white shadow-xl', width)} role="dialog" aria-modal="true">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
            {description ? <p className="mt-0.5 text-xs text-slate-500">{description}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            ✕
          </button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto px-5 py-4">{children}</div>
        {footer ? (
          <div className="flex items-center justify-end gap-2 border-t border-slate-200 px-5 py-3">{footer}</div>
        ) : null}
      </div>
    </div>
  )
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  busy = false,
  confirmDisabled = false,
  onConfirm,
  onClose,
  children,
}: {
  open: boolean
  title: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean
  busy?: boolean
  confirmDisabled?: boolean
  onConfirm: () => void
  onClose: () => void
  children?: ReactNode
}) {
  return (
    <Modal
      open={open}
      title={title}
      description={description}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            {cancelLabel}
          </Button>
          <Button
            variant={danger ? 'danger' : 'primary'}
            onClick={onConfirm}
            loading={busy}
            disabled={confirmDisabled}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children}
    </Modal>
  )
}

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: Array<{ value: T; label: string; count?: number }>
  value: T
  onChange: (next: T) => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-1 border-b border-slate-200">
      {tabs.map((tab) => {
        const active = tab.value === value
        return (
          <button
            key={tab.value}
            type="button"
            onClick={() => onChange(tab.value)}
            className={cn(
              '-mb-px border-b-2 px-3 py-2 text-sm font-medium transition',
              active
                ? 'border-[#059669] text-[#059669]'
                : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700',
            )}
          >
            {tab.label}
            {typeof tab.count === 'number' ? (
              <span className="ml-1.5 rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                {tab.count}
              </span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}

export function Progress({ value, tone }: { value: number; tone?: 'green' | 'amber' | 'red' }) {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0))
  const resolved = tone ?? (clamped > 90 ? 'red' : clamped >= 70 ? 'amber' : 'green')
  const bar = { green: 'bg-[#10B981]', amber: 'bg-[#F59E0B]', red: 'bg-[#DC2626]' }[resolved]
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
      <div className={cn('h-full rounded-full transition-[width] duration-150', bar)} style={{ width: `${Math.min(clamped, 100)}%` }} />
    </div>
  )
}

export function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 py-2 last:border-0">
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="text-sm text-slate-900">{children}</dd>
    </div>
  )
}
