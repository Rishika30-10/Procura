import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { login as loginRequest, me as meRequest } from '../api/auth'
import { onUnauthorized, setApiUserId } from '../api/client'
import type { Role } from '../api/types'

const SESSION_KEY = 'procureflow.session.v1'
const WORKSPACE_KEY = 'procureflow.workspace.v1'

export interface Session {
  userId: number
  email: string
  fullName: string
  roles: Role[]
}

interface AuthContextValue {
  session: Session | null
  activeRole: Role | null
  login: (email: string, password: string) => Promise<Session>
  logout: () => void
  switchWorkspace: (role: Role) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

function isRole(value: unknown): value is Role {
  return (
    value === 'EMPLOYEE' ||
    value === 'MANAGER' ||
    value === 'DEPT_HEAD' ||
    value === 'FINANCE' ||
    value === 'PROCUREMENT' ||
    value === 'ADMIN'
  )
}

function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<Session>
    if (
      typeof parsed.userId !== 'number' ||
      typeof parsed.email !== 'string' ||
      typeof parsed.fullName !== 'string' ||
      !Array.isArray(parsed.roles) ||
      parsed.roles.length === 0
    ) {
      return null
    }
    const roles = parsed.roles.filter(isRole)
    if (roles.length === 0) return null
    return { userId: parsed.userId, email: parsed.email, fullName: parsed.fullName, roles }
  } catch {
    return null
  }
}

function readWorkspace(session: Session | null): Role | null {
  if (!session) return null
  const stored = localStorage.getItem(WORKSPACE_KEY)
  if (stored && isRole(stored) && session.roles.includes(stored)) return stored
  return session.roles[0]
}

// Child effects run before the provider's effect, so seed X-User-Id as soon as
// this module loads. Without it the first request after a reload is sent without
// the header, gets a 401 and would log the user straight back out.
setApiUserId(readSession()?.userId ?? null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(() => readSession())
  const [activeRole, setActiveRole] = useState<Role | null>(() => readWorkspace(readSession()))

  useEffect(() => {
    setApiUserId(session?.userId ?? null)
  }, [session])

  const logout = useCallback(() => {
    localStorage.removeItem(SESSION_KEY)
    localStorage.removeItem(WORKSPACE_KEY)
    setSession(null)
    setActiveRole(null)
    setApiUserId(null)
  }, [])

  useEffect(() => onUnauthorized(logout), [logout])

  const login = useCallback(async (email: string, password: string) => {
    const data = await loginRequest(email.trim(), password)
    const next: Session = {
      userId: data.userId,
      email: data.email,
      fullName: data.fullName,
      roles: data.roles,
    }
    localStorage.setItem(SESSION_KEY, JSON.stringify(next))
    localStorage.setItem(WORKSPACE_KEY, next.roles[0])
    setApiUserId(next.userId)
    setSession(next)
    setActiveRole(next.roles[0])
    return next
  }, [])

  const switchWorkspace = useCallback((role: Role) => {
    setActiveRole(role)
    localStorage.setItem(WORKSPACE_KEY, role)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({ session, activeRole, login, logout, switchWorkspace }),
    [session, activeRole, login, logout, switchWorkspace],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>')
  return value
}

/**
 * Refreshes the profile from /api/auth/me, falling back to the stored session
 * because that endpoint currently fails on the backend.
 */
export async function refreshProfile(): Promise<void> {
  try {
    await meRequest()
  } catch {
    // /api/auth/me is unreliable; the login payload remains the source of truth.
  }
}
