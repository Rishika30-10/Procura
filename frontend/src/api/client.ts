const UNAUTHORIZED_EVENT = 'app:unauthorized'

/**
 * Left empty on purpose: Vite proxies /api to the Spring Boot server, so the
 * browser stays same-origin and no CORS configuration is required.
 */
export const API_BASE = import.meta.env.VITE_API_BASE_URL ?? ''

export class ApiError extends Error {
  readonly status: number
  readonly fieldErrors: Record<string, string> | null

  constructor(message: string, status: number, fieldErrors?: Record<string, string> | null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = fieldErrors ?? null
  }
}

let currentUserId: number | null = null

/** Every request must carry X-User-Id, so the id lives in a module-level slot. */
export function setApiUserId(userId: number | null): void {
  currentUserId = userId
}

export function getApiUserId(): number | null {
  return currentUserId
}

export function onUnauthorized(handler: () => void): () => void {
  window.addEventListener(UNAUTHORIZED_EVENT, handler)
  return () => window.removeEventListener(UNAUTHORIZED_EVENT, handler)
}

type QueryValue = string | number | boolean | null | undefined
export type Query = Record<string, QueryValue>

function withQuery(path: string, query?: Query): string {
  if (!query) return path
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue
    params.set(key, String(value))
  }
  const serialised = params.toString()
  return serialised ? `${path}?${serialised}` : path
}

function authHeaders(): Record<string, string> {
  return currentUserId === null ? {} : { 'X-User-Id': String(currentUserId) }
}

function errorMessage(body: unknown, status: number): string {
  if (body && typeof body === 'object') {
    const record = body as Record<string, unknown>
    const message = record.message ?? record.error
    if (typeof message === 'string' && message.trim()) return message
  }
  if (status === 0) return 'Network error.'
  return `Request failed (${status}).`
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  query?: Query
  formData?: FormData
}

/**
 * Performs the request, unwraps {success, message, data} and throws ApiError for
 * non-2xx responses. A 401 clears the session through the unauthorized event.
 */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const method = options.method ?? 'GET'
  const headers: Record<string, string> = { ...authHeaders() }
  if (options.body !== undefined && !options.formData) headers['Content-Type'] = 'application/json'

  let response: Response
  try {
    response = await fetch(API_BASE + withQuery(path, options.query), {
      method,
      headers,
      body: options.formData ?? (options.body === undefined ? undefined : JSON.stringify(options.body)),
    })
  } catch {
    throw new ApiError(
      'Cannot reach the backend. Start Spring Boot on port 8080, then reload this page.',
      0,
    )
  }

  if (response.status === 401) {
    window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
    throw new ApiError('Your session is no longer valid. Please sign in again.', 401)
  }

  if (response.status === 204) return undefined as T

  const contentType = response.headers.get('content-type') ?? ''
  const body: unknown = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : await response.text()

  if (!response.ok) {
    const record = body && typeof body === 'object' ? (body as Record<string, unknown>) : null
    const fieldErrors =
      record?.fieldErrors && typeof record.fieldErrors === 'object'
        ? (record.fieldErrors as Record<string, string>)
        : null
    throw new ApiError(errorMessage(body, response.status), response.status, fieldErrors)
  }

  if (body && typeof body === 'object' && 'success' in body) {
    const envelope = body as { success: boolean; message?: string; data: T }
    if (!envelope.success) throw new ApiError(envelope.message ?? 'Request failed.', response.status)
    return envelope.data
  }

  return body as T
}

export const api = {
  get: <T>(path: string, query?: Query) => request<T>(path, { query }),
  post: <T>(path: string, body?: unknown, query?: Query) => request<T>(path, { method: 'POST', body, query }),
  put: <T>(path: string, body?: unknown, query?: Query) => request<T>(path, { method: 'PUT', body, query }),
  patch: <T>(path: string, body?: unknown, query?: Query) => request<T>(path, { method: 'PATCH', body, query }),
  delete: <T>(path: string, query?: Query) => request<T>(path, { method: 'DELETE', query }),
  upload: <T>(path: string, formData: FormData) => request<T>(path, { method: 'POST', formData }),
}

/**
 * Binary downloads must send X-User-Id too, so window.open/<a href> cannot be
 * used. Fetch the blob, then trigger a programmatic download using the filename
 * from Content-Disposition.
 */
export async function downloadFile(path: string, fallbackName: string, query?: Query): Promise<void> {
  let response: Response
  try {
    response = await fetch(API_BASE + withQuery(path, query), { headers: authHeaders() })
  } catch {
    throw new ApiError('Cannot reach the backend.', 0)
  }

  if (response.status === 401) {
    window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
    throw new ApiError('Your session is no longer valid. Please sign in again.', 401)
  }

  if (!response.ok) {
    const contentType = response.headers.get('content-type') ?? ''
    const body: unknown = contentType.includes('application/json')
      ? await response.json().catch(() => null)
      : await response.text().catch(() => '')
    throw new ApiError(errorMessage(body, response.status), response.status)
  }

  const blob = await response.blob()
  if (blob.size === 0) throw new ApiError('The server returned an empty document.', response.status)

  const disposition = response.headers.get('content-disposition') ?? ''
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition)
  const fileName = match ? decodeURIComponent(match[1].trim()) : fallbackName

  const objectUrl = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = objectUrl
  anchor.download = fileName
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 2000)
}
