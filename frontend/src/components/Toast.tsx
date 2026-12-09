import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Icon, type IconName } from './ui'

export type ToastTone = 'success' | 'error' | 'info'

interface ToastItem {
  id: number
  tone: ToastTone
  title: string
  description?: string
}

interface ToastContextValue {
  notify: (tone: ToastTone, title: string, description?: string) => void
  success: (title: string, description?: string) => void
  error: (title: string, description?: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

const TONE_META: Record<ToastTone, { bar: string; icon: IconName; iconColor: string }> = {
  success: { bar: 'bg-[#16A34A]', icon: 'check-circle', iconColor: 'text-[#16A34A]' },
  error: { bar: 'bg-[#DC2626]', icon: 'alert', iconColor: 'text-[#DC2626]' },
  info: { bar: 'bg-[#94A3B8]', icon: 'document', iconColor: 'text-slate-500' },
}

let nextId = 1

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const notify = useCallback(
    (tone: ToastTone, title: string, description?: string) => {
      const id = nextId++
      setToasts((current) => [...current, { id, tone, title, description }].slice(-3))
      window.setTimeout(() => dismiss(id), 4000)
    },
    [dismiss],
  )

  const value = useMemo<ToastContextValue>(
    () => ({
      notify,
      success: (title, description) => notify('success', title, description),
      error: (title, description) => notify('error', title, description),
    }),
    [notify],
  )

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed right-4 top-4 z-50 flex w-full max-w-sm flex-col gap-2">
        {toasts.map((toast) => {
          const meta = TONE_META[toast.tone]
          return (
            <div
              key={toast.id}
              role="status"
              className="toast-enter pointer-events-auto relative flex items-start gap-3 overflow-hidden rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 pl-5 shadow-[0_8px_24px_rgba(15,42,61,0.10)]"
            >
              <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1 ${meta.bar}`} />
              <Icon name={meta.icon} className={`mt-0.5 h-5 w-5 shrink-0 ${meta.iconColor}`} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900">{toast.title}</p>
                {toast.description ? (
                  <p className="mt-0.5 text-xs leading-5 text-slate-500">{toast.description}</p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label="Dismiss notification"
                className="rounded-md p-1 text-xs text-slate-400 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-600"
              >
                ✕
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastContextValue {
  const value = useContext(ToastContext)
  if (!value) throw new Error('useToast must be used inside <ToastProvider>')
  return value
}
