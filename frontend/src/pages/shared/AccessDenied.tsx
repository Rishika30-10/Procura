import { Link } from 'react-router-dom'
import type { Role } from '../../api/types'
import { ROLE_HOME, ROLE_LABEL } from '../../nav'
import { useAuth } from '../../auth/session'
import { Button, Card } from '../../components/ui'

export default function AccessDenied({ required }: { required?: Role }) {
  const { session, activeRole } = useAuth()
  const home = activeRole ? ROLE_HOME[activeRole] : '/signin'

  return (
    <div className="mx-auto max-w-xl py-10">
      <Card>
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Error 403</p>
        <h1 className="mt-1 text-xl font-semibold text-slate-900">Access denied</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          {required
            ? `This area is restricted to the ${ROLE_LABEL[required]} role.`
            : 'The backend refused this request for your roles.'}
          {session ? (
            <>
              {' '}You are signed in as <span className="font-medium">{session.fullName}</span> with{' '}
              {session.roles.map((role) => ROLE_LABEL[role]).join(', ')}.
            </>
          ) : null}
        </p>
        <p className="mt-2 text-xs text-slate-500">
          Roles are assigned by an administrator at account creation, so there is no self-service way to gain access.
        </p>
        <div className="mt-5 flex gap-2">
          <Link to={home}>
            <Button>Go to my dashboard</Button>
          </Link>
          <Link to="/profile">
            <Button variant="secondary">View profile</Button>
          </Link>
        </div>
      </Card>
    </div>
  )
}
