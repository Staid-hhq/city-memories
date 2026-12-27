import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { api, ApiError, errorMessage, isAbort } from '../../shared/api'
import type { PageData, PageMemory } from './types'

export function PageRetry({ error, retry, label, disabled }: {
  error: unknown; retry: () => void; label: string; disabled?: boolean
}) {
  const alert = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    // A retry message can be taller than the button at the bottom of the viewport.
    alert.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  }, [error])
  return <div ref={alert} className="load-error page-retry" role="alert">
    <p>{errorMessage(error)}</p>
    <button type="button" className="quiet-button" disabled={disabled} onClick={retry}>{label}</button>
  </div>
}

export function LoadError({ error, retry }: { error: unknown; retry: () => void }) {
  const missing = error instanceof ApiError && error.status === 404
  return <div className="load-error" role="alert">
    <p>{missing ? '这里暂时无法打开，内容可能不存在或不属于当前账号。' : errorMessage(error)}</p>
    {!missing && <button className="quiet-button" onClick={retry}>重新加载</button>}
    {missing && <Link to="/cities">返回城市入口</Link>}
  </div>
}

export function Paged<T>({ initial, path, memory, moreLabel = '加载更多', children }: {
  initial: PageData<T>; path: string; memory?: PageMemory; moreLabel?: string; children: (items: T[]) => React.ReactNode
}) {
  const [data, setData] = useState(initial)
  const [busy, setBusy] = useState(!!memory)
  const [restoring, setRestoring] = useState(!!memory)
  const [restoreFailed, setRestoreFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [error, setError] = useState<unknown>()
  const active = useRef<AbortController | null>(null)
  const pendingScroll = useRef<number | null>(null)
  useEffect(() => {
    if (!memory) return
    const controller = new AbortController()
    active.current = controller
    const saved = memory.read()
    setBusy(true); setRestoring(true); setError(undefined)
    void (async () => {
      try {
        let fresh = initial
        // Rebuild the previously opened year window from current account data.
        while (fresh.next_cursor && fresh.items.length < saved.count) {
          const next = await api<PageData<T>>(`${path}?cursor=${encodeURIComponent(fresh.next_cursor)}`, { signal: controller.signal })
          fresh = { ...next, items: [...fresh.items, ...next.items] }
        }
        if (controller.signal.aborted) return
        pendingScroll.current = saved.scrollY
        memory.write({ count: fresh.items.length, scrollY: saved.scrollY })
        setData({ ...fresh }); setRestoreFailed(false)
      } catch (reason) { if (!isAbort(reason)) { setError(reason); setRestoreFailed(true) } }
      finally { if (!controller.signal.aborted) { setBusy(false); setRestoring(false) } }
    })()
    return () => controller.abort()
  }, [initial, path, memory, attempt])
  useLayoutEffect(() => {
    if (pendingScroll.current === null) return
    window.scrollTo({ top: pendingScroll.current, behavior: 'instant' })
    pendingScroll.current = null
  }, [data])
  useEffect(() => () => active.current?.abort(), [])
  async function more() {
    if (!data.next_cursor || busy) return
    setBusy(true)
    setError(undefined)
    const controller = new AbortController()
    active.current = controller
    try {
      const next = await api<PageData<T>>(`${path}${path.includes('?') ? '&' : '?'}cursor=${encodeURIComponent(data.next_cursor)}`, { signal: controller.signal })
      if (controller.signal.aborted) return
      const fresh = { items: [...data.items, ...next.items], next_cursor: next.next_cursor }
      setData(fresh)
      if (memory) memory.write({ ...memory.read(), count: fresh.items.length })
    } catch (reason) { if (!isAbort(reason)) setError(reason) }
    finally { if (!controller.signal.aborted) setBusy(false) }
  }
  if (restoring) return <p role="status">正在翻开年份影集…</p>
  return <>
    {restoreFailed && <PageRetry error={error} label="重新加载年份影集" retry={() => setAttempt(value => value + 1)} />}
    {children(data.items)}
    {!restoreFailed && data.next_cursor && (error !== undefined
      ? <PageRetry error={error} label={memory ? '重试加载更多年份影集' : `重试${moreLabel}`} retry={more} />
      : <button className="quiet-button more-button" type="button" disabled={busy} onClick={() => void more()}>{busy ? '正在加载…' : moreLabel}</button>)}
  </>
}
