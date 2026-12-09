import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { unreadCount } from '../api/notifications'
import { useAuth } from '../auth/session'
import { NAV, ROLE_HOME, ROLE_LABEL, roleFromPath } from '../nav'
import type { Role } from '../api/types'
import { cn, Icon, type IconName } from './ui'
import AssistantChat from './AssistantChat'

const NAV_ICONS: Record<string, IconName> = {
  '/admin/dashboard': 'dashboard',
  '/admin/users': 'users',
  '/admin/roles': 'shield',
  '/admin/departments': 'building',
  '/admin/categories': 'tag',
  '/admin/items': 'box',
  '/admin/suppliers': 'truck',
  '/admin/approval-rules': 'sliders',
  '/admin/reports': 'chart',
  '/employee/dashboard': 'dashboard',
  '/employee/items': 'search',
  '/employee/requisitions/create': 'plus',
  '/employee/requisitions': 'document',
  '/manager/dashboard': 'dashboard',
  '/manager/approvals': 'check-circle',
  '/manager/history': 'clock',
  '/manager/team': 'users',
  '/department-head/dashboard': 'dashboard',
  '/department-head/approvals': 'check-circle',
  '/department-head/history': 'clock',
  '/department-head/requisitions': 'document',
  '/department-head/reports': 'pie',
  '/finance/dashboard': 'dashboard',
  '/finance/approvals': 'check-circle',
  '/finance/history': 'clock',
  '/finance/spend-analysis': 'pie',
  '/finance/budget-variance': 'chart',
  '/finance/reports': 'chart',
  '/procurement/dashboard': 'dashboard',
  '/procurement/suppliers': 'truck',
  '/procurement/requisitions/approved': 'check-circle',
  '/procurement/purchase-orders': 'receipt',
  '/procurement/goods-receipts': 'package',
  '/procurement/reports': 'chart',
  '/notifications': 'bell',
  '/profile': 'user',
}

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')
}

function SidebarLinks({ role, onNavigate }: { role: Role; onNavigate?: () => void }) {
  const groups = NAV[role]
  return (
    <nav className="flex flex-1 flex-col gap-6 overflow-y-auto px-3 pb-4 pt-6">
      {groups.map((group, index) => (
        <div key={group.title ?? `group-${index}`}>
          {group.title ? (
            <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              {group.title}
            </p>
          ) : null}
          <ul className="space-y-2">
            {group.items.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.to.endsWith('/purchase-orders') || item.to.endsWith('/requisitions')}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-2.5 rounded-lg border-l-[3px] px-2.5 py-2 text-[13px] font-medium transition duration-150',
                      isActive
                        ? 'border-[#059669] bg-emerald-50 text-emerald-700'
                        : 'border-transparent text-slate-700 hover:bg-slate-100',
                    )
                  }
                >
                  <Icon name={NAV_ICONS[item.to] ?? 'document'} className="h-[18px] w-[18px] shrink-0" />
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  )
}

export default function Layout() {
  const { session, activeRole, logout, switchWorkspace } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [unread, setUnread] = useState(0)

  const routeRole = roleFromPath(location.pathname)
  const workspace: Role =
    routeRole && session?.roles.includes(routeRole) ? routeRole : (activeRole ?? session?.roles[0] ?? 'EMPLOYEE')

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    let active = true
    const load = () => {
      unreadCount()
        .then((result) => {
          if (active) setUnread(result?.unreadCount ?? 0)
        })
        .catch(() => {
          if (active) setUnread(0)
        })
    }
    load()
    const timer = window.setInterval(load, 60_000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [location.pathname])

  if (!session) return null

  const firstName = session.fullName.trim().split(/\s+/)[0] ?? ''
  const now = new Date()
  const today = `${now.toLocaleDateString('en-GB', { weekday: 'long' })}, ${now.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
  })}`

  const handleSignOut = () => {
    logout()
    navigate('/signin', { replace: true })
  }

  const changeWorkspace = (role: Role) => {
    switchWorkspace(role)
    navigate(ROLE_HOME[role])
  }

  return (
    <div className="min-h-screen bg-page">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex items-center gap-2 px-5 py-5">
          <img
            src="/brand/procura-icon.png"
            alt="Procura"
            width={32}
            height={32}
            className="h-8 w-8 shrink-0 rounded-lg"
          />
          <div>
            <p className="text-sm font-semibold text-slate-900">Procura</p>
            <p className="text-[10px] uppercase tracking-wider text-slate-500">Procurement, Made Simple</p>
          </div>
        </div>
        <SidebarLinks role={workspace} />
        <div className="px-3 pb-3">
          <div className="rounded-[14px] border border-[#D1FAE5] bg-[#ECFDF5] p-3.5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#059669] text-xs font-semibold text-white">
                {initialsOf(session.fullName)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#0F2A3D]">{session.fullName}</p>
                <p className="truncate text-[13px] text-[#64748B]">{ROLE_LABEL[workspace]}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="mt-3 flex h-[38px] w-full items-center justify-center gap-1.5 rounded-[10px] border border-[#A7F3D0] bg-transparent text-xs font-semibold text-[#047857] transition-colors duration-150 hover:bg-white"
            >
              <Icon name="logout" className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </div>
      </aside>

      {menuOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 bg-slate-900/40"
            onClick={() => setMenuOpen(false)}
          />
          <div className="relative flex h-full w-72 flex-col border-r border-slate-200 bg-white">
            <div className="flex items-center justify-between px-4 py-4">
              <div className="flex items-center gap-2">
                <img
                  src="/brand/procura-icon.png"
                  alt=""
                  width={28}
                  height={28}
                  className="h-7 w-7 shrink-0 rounded-md"
                />
                <p className="text-sm font-semibold text-slate-900">Procura</p>
              </div>
              <button type="button" onClick={() => setMenuOpen(false)} className="text-slate-500" aria-label="Close">
                ✕
              </button>
            </div>
            <SidebarLinks role={workspace} onNavigate={() => setMenuOpen(false)} />
            <div className="px-3 pb-3">
              <div className="rounded-[14px] border border-[#D1FAE5] bg-[#ECFDF5] p-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#059669] text-xs font-semibold text-white">
                    {initialsOf(session.fullName)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#0F2A3D]">{session.fullName}</p>
                    <p className="truncate text-[13px] text-[#64748B]">{ROLE_LABEL[workspace]}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="mt-3 flex h-[38px] w-full items-center justify-center gap-1.5 rounded-[10px] border border-[#A7F3D0] bg-transparent text-xs font-semibold text-[#047857] transition-colors duration-150 hover:bg-white"
                >
                  <Icon name="logout" className="h-4 w-4" />
                  Sign out
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-[#E2E8F0] bg-white px-4 shadow-[0_1px_2px_rgba(15,42,61,0.04)] lg:px-8">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            aria-label="Open navigation"
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <path d="M2 4.5H16M2 9H16M2 13.5H16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>

          <div className="min-w-0">
            <span className="inline-flex items-center rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#047857]">
              {ROLE_LABEL[workspace]}
            </span>
            <p className="truncate text-lg font-semibold leading-6 text-slate-500">
              {firstName ? (
                <>
                  Welcome back, <span className="text-slate-900">{firstName}</span> 👋
                </>
              ) : (
                <>Welcome back 👋</>
              )}
            </p>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <p className="hidden text-[13px] text-slate-500 md:block">{today}</p>
            {session.roles.length > 1 ? (
              <label className="hidden items-center gap-1.5 text-xs text-slate-500 sm:flex">
                <span className="sr-only">Switch workspace</span>
                <select
                  value={workspace}
                  onChange={(event) => changeWorkspace(event.target.value as Role)}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700"
                  title="Switch workspace — only changes the menu and pages shown"
                >
                  {session.roles.map((role) => (
                    <option key={role} value={role}>
                      {ROLE_LABEL[role]}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}

            <Link
              to="/notifications"
              className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100"
              aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
            >
              <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path
                  d="M10 2.5a5 5 0 0 0-5 5v3l-1.2 2.4a.6.6 0 0 0 .54.87h11.32a.6.6 0 0 0 .54-.87L15 10.5v-3a5 5 0 0 0-5-5ZM8 16.2a2.2 2.2 0 0 0 4 0"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              {unread > 0 ? (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-semibold text-white">
                  {unread > 9 ? '9+' : unread}
                </span>
              ) : null}
            </Link>

            <Link
              to="/profile"
              aria-label="Profile"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D1FAE5] bg-[#ECFDF5] text-xs font-semibold text-[#047857]"
            >
              {initialsOf(session.fullName)}
            </Link>
          </div>
        </header>

        <main className="px-4 py-6 lg:px-8">
          <Outlet />
        </main>
      </div>

      <AssistantChat role={workspace} firstName={firstName} />
    </div>
  )
}
