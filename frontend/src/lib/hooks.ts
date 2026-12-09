import { useEffect, useRef, useState } from 'react'
import type { Page } from '../api/types'
import { ApiError } from '../api/client'

export interface AsyncState<T> {
  data: T | null
  loading: boolean
  error: ApiError | null
}

/** Runs an async loader and re-runs it when `deps` change or `reload()` is called. */
export function useAsync<T>(load: () => Promise<T>, deps: unknown[]) {
  const loadRef = useRef(load)
  loadRef.current = load
  const depsKey = JSON.stringify(deps)
  const [nonce, setNonce] = useState(0)
  const [state, setState] = useState<AsyncState<T>>({ data: null, loading: true, error: null })

  useEffect(() => {
    let active = true
    setState((previous) => ({ data: previous.data, loading: true, error: null }))
    loadRef
      .current()
      .then((data) => {
        if (active) setState({ data, loading: false, error: null })
      })
      .catch((error: unknown) => {
        if (!active) return
        setState({
          data: null,
          loading: false,
          error: error instanceof ApiError ? error : new ApiError('Something went wrong.', 0),
        })
      })
    return () => {
      active = false
    }
  }, [depsKey, nonce])

  return {
    ...state,
    reload: () => setNonce((value) => value + 1),
  }
}

/** Server-paged list helper: page index resets automatically when filters change. */
export function usePaged<T>(load: (page: number) => Promise<Page<T>>, deps: unknown[]) {
  const loadRef = useRef(load)
  loadRef.current = load
  const depsKey = JSON.stringify(deps)
  const [position, setPosition] = useState({ key: depsKey, page: 0 })
  const [nonce, setNonce] = useState(0)
  const [state, setState] = useState<AsyncState<Page<T>>>({ data: null, loading: true, error: null })

  const page = position.key === depsKey ? position.page : 0

  useEffect(() => {
    let active = true
    setState((previous) => ({ data: previous.data, loading: true, error: null }))
    loadRef
      .current(page)
      .then((data) => {
        if (active) setState({ data, loading: false, error: null })
      })
      .catch((error: unknown) => {
        if (!active) return
        setState({
          data: null,
          loading: false,
          error: error instanceof ApiError ? error : new ApiError('Something went wrong.', 0),
        })
      })
    return () => {
      active = false
    }
  }, [depsKey, page, nonce])

  return {
    data: state.data,
    loading: state.loading,
    error: state.error,
    page,
    setPage: (next: number) => setPosition({ key: depsKey, page: next }),
    reload: () => setNonce((value) => value + 1),
  }
}

export function useDocumentTitle(title: string): void {
  useEffect(() => {
    const previous = document.title
    document.title = `${title} · Procura`
    return () => {
      document.title = previous
    }
  }, [title])
}
