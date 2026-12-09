import { api } from './client'
import type { Notification, Page } from './types'

export const listNotifications = (page: number, size: number, unreadOnly = false) =>
  api.get<Page<Notification>>('/api/notifications/my', { page, size, unreadOnly })

export const unreadCount = () => api.get<{ unreadCount: number }>('/api/notifications/unread-count')

export const markRead = (notificationId: number) =>
  api.patch<Notification>(`/api/notifications/${notificationId}/read`)

export const markAllRead = () => api.patch<void>('/api/notifications/read-all')
