import { Link } from 'react-router-dom'
import { ROLE_HOME } from '../../nav'
import { useAuth } from '../../auth/session'
import { Button, Card } from '../../components/ui'

export default function NotFound() {
  const { activeRole } = useAuth()
  const home = activeRole ? ROLE_HOME[activeRole] : '/signin'

  return (
    <div className="mx-auto max-w-xl py-10">
      <Card>
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Error 404</p>
        <h1 className="mt-1 text-xl font-semibold text-slate-900">Page not found</h1>
        <p className="mt-2 text-sm text-slate-600">
          This address does not match any page in the procurement workspace.
        </p>
        <div className="mt-5">
          <Link to={home}>
            <Button>Back to dashboard</Button>
          </Link>
        </div>
      </Card>
    </div>
  )
}
