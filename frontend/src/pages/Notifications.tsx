import { useState } from 'react'
import { ApiError } from '../api/client'
import { listNotifications, markAllRead, markRead } from '../api/notifications'
import { useToast } from '../components/Toast'
import { DataTable } from '../components/DataTable'
import type { Column } from '../components/DataTable'
import { Button, PageHeader, Tabs } from '../components/ui'
import { formatDateTime } from '../lib/format'
import { useDocumentTitle, usePaged } from '../lib/hooks'
import type { Notification } from '../api/types'

type Filter = 'all' | 'unread'

export default function Notifications() {
  useDocumentTitle('Notifications')
  const toast = useToast()
  const [filter, setFilter] = useState<Filter>('all')
  const [busyId, setBusyId] = useState<number | null>(null)
  const [markingAll, setMarkingAll] = useState(false)

  const list = usePaged<Notification>(
    (page) => listNotifications(page, 10, filter === 'unread'),
    [filter],
  )

  const read = async (notification: Notification) => {
    setBusyId(notification.notificationId)
    try {
      await markRead(notification.notificationId)
      list.reload()
    } catch (caught) {
      toast.error('Could not mark as read', caught instanceof ApiError ? caught.message : undefined)
    } finally {
      setBusyId(null)
    }
  }

  const readAll = async () => {
    setMarkingAll(true)
    try {
      await markAllRead()
      toast.success('All notifications marked as read')
      list.reload()
    } catch (caught) {
      toast.error('Could not mark all as read', caught instanceof ApiError ? caught.message : undefined)
    } finally {
      setMarkingAll(false)
    }
  }

  const columns: Column<Notification>[] = [
    {
      key: 'message',
      header: 'Notification',
      render: (row) => (
        <div>
          <p className={row.isRead ? 'text-slate-600' : 'font-semibold text-slate-900'}>{row.message}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {row.entityName ?? 'System'}
            {row.entityId ? ` #${row.entityId}` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'createdAt',
      header: 'Received',
      render: (row) => <span className="whitespace-nowrap text-xs text-slate-500">{formatDateTime(row.createdAt)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) =>
        row.isRead ? (
          <span className="text-xs text-slate-400">Read</span>
        ) : (
          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">Unread</span>
        ),
    },
    {
      key: 'action',
      header: '',
      align: 'right',
      render: (row) =>
        row.isRead ? null : (
          <Button size="sm" variant="secondary" loading={busyId === row.notificationId} onClick={() => read(row)}>
            Mark read
          </Button>
        ),
    },
  ]

  return (
    <div>
      <PageHeader
        title="Notifications"
        description="Approval, purchase order and delivery events raised for your account."
        actions={
          <Button variant="secondary" onClick={readAll} loading={markingAll}>
            Mark all as read
          </Button>
        }
      />

      <div className="mb-4">
        <Tabs
          tabs={[
            { value: 'all', label: 'All' },
            { value: 'unread', label: 'Unread' },
          ]}
          value={filter}
          onChange={setFilter}
        />
      </div>

      <DataTable
        columns={columns}
        rows={list.data?.content ?? []}
        rowKey={(row) => row.notificationId}
        loading={list.loading}
        error={list.error}
        onRetry={list.reload}
        emptyTitle={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
        emptyDescription="Notifications appear here as requisitions and purchase orders move through the workflow."
        meta={list.data}
        onPageChange={list.setPage}
      />
    </div>
  )
}
