import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { api, isAbort } from '../../shared/api'

type Load<T> = { data?: T; error?: unknown; loading: boolean }

// Components are keyed by route/query and account. Unmount cancels requests;
// the API generation guard also rejects responses belonging to an old session.
export function useResource<T>(path: string) {
  const [state, setState] = useState<Load<T>>({ loading: true })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    void api<T>(path, { signal: controller.signal }).then((data) => {
      setState({ data, loading: false })
    }).catch((error: unknown) => {
      if (!isAbort(error)) setState({ error, loading: false })
    })
    return () => controller.abort()
  }, [path, attempt])
  const retry = useCallback(() => { setState({ loading: true }); setAttempt((value) => value + 1) }, [])
  return { ...state, retry }
}

export function useDataRefresh(refresh: () => void) {
  useEffect(() => {
    const channel = new BroadcastChannel('city-memories-data')
    const visible = () => { if (document.visibilityState === 'visible') refresh() }
    channel.onmessage = refresh
    window.addEventListener('city-memories:data-changed', refresh)
    window.addEventListener('focus', visible)
    document.addEventListener('visibilitychange', visible)
    return () => { channel.close(); window.removeEventListener('city-memories:data-changed', refresh); window.removeEventListener('focus', visible); document.removeEventListener('visibilitychange', visible) }
  }, [refresh])
}

export function useEntryHeading() {
  const heading = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    heading.current?.focus({ preventScroll: true })
  }, [])
  return heading
}
