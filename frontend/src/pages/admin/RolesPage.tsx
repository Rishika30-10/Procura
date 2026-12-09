import { getRoles } from '../../api/masterData'
import { DataTable } from '../../components/DataTable'
import type { Column } from '../../components/DataTable'
import { Icon, PageHeader } from '../../components/ui'
import type { RoleResponse } from '../../api/types'
import { formatDate } from '../../lib/format'
import { useAsync, useDocumentTitle } from '../../lib/hooks'

export default function RolesPage() {
  useDocumentTitle('Roles')
  const roles = useAsync(() => getRoles(), [])

  const columns: Column<RoleResponse>[] = [
    {
      key: 'roleId',
      header: 'ID',
      width: '10%',
      render: (row) => <span className="text-sm text-[#94A3B8] tabular-nums">{row.roleId}</span>,
    },
    {
      key: 'roleName',
      header: 'Role',
      width: '22%',
      render: (row) => (
        <span className="inline-flex items-center rounded-lg bg-[#F1F5F9] px-2.5 py-0.5 text-xs font-semibold text-[#334155]">
          {row.roleName}
        </span>
      ),
    },
    {
      key: 'description',
      header: 'Description',
      width: '44%',
      render: (row) => <span className="text-sm text-[#334155]">{row.description ?? '—'}</span>,
    },
    {
      key: 'created',
      header: 'Created',
      width: '18%',
      render: (row) => <span className="text-sm text-[#64748B]">{formatDate(row.createdAt)}</span>,
    },
  ]

  return (
    <div>
      <PageHeader
        title="Roles"
        description="Read-only reference data. Roles are assigned when a user is created and cannot be edited afterwards."
      />
      <div className="mb-4 flex items-start gap-3 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-3 text-[#1D4ED8]">
        <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0" />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#1D4ED8]">No role management endpoint</p>
          <p className="mt-0.5 text-[13px] leading-5 text-[#1D4ED8]">
            The backend exposes GET /api/roles only. Permissions are enforced server-side per role.
          </p>
        </div>
      </div>
      <DataTable
        columns={columns}
        rows={roles.data ?? []}
        rowKey={(row) => row.roleId}
        loading={roles.loading}
        error={roles.error}
        onRetry={roles.reload}
        emptyTitle="No roles returned"
      />
    </div>
  )
}
