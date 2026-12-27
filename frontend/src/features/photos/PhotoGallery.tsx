import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { api, ApiError, errorMessage, isAbort } from '../../shared/api'
import { OperationFeedback } from '../../shared/OperationFeedback'
import { OriginalImage } from './OriginalImage'
import { NoteEditor } from './NoteEditor'
import type { Detail, Note, Photo, PhotoPage } from './photos'
import type { Album } from '../albums/types'

const changed = (error: unknown) => error instanceof ApiError && error.code === 'ALBUM_CHANGED'
type CoverFeedback = { tone: 'progress' | 'success' | 'warning'; title: string; message: string; detail?: string; needsReview?: boolean }

function PhotoActions({ albumId, photo, disabled }: { albumId: string; photo: Photo; disabled: boolean }) {
  const location = useLocation()
  const [expanded, setExpanded] = useState(false)
  const panelId = useId()
  const container = useRef<HTMLDivElement | null>(null)
  const trigger = useRef<HTMLButtonElement | null>(null)
  const open = expanded && !disabled
  useEffect(() => {
    if (!open) return
    function closeOutside(event: PointerEvent) {
      if (event.target instanceof Node && !container.current?.contains(event.target)) setExpanded(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [open])
  return <div className="photo-more" ref={container}
    onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setExpanded(false) }}
    onKeyDown={(event) => {
      if (event.key === 'Escape' && open) {
        event.preventDefault(); event.stopPropagation(); setExpanded(false)
        trigger.current?.focus({ preventScroll: true })
      }
    }}>
    <button className="quiet-button photo-more-trigger" ref={trigger} disabled={disabled}
      aria-label={`更多照片操作：${photo.original_filename}`} aria-expanded={open} aria-controls={panelId}
      onClick={() => setExpanded(!open)}><span aria-hidden="true">⋯</span></button>
    {open && <div className="photo-more-panel" id={panelId} role="group" aria-label={`${photo.original_filename}的操作`}>
      <Link className="move-link" to={`/albums/${albumId}/move/${photo.id}`} state={location.state} aria-label={`移动照片：${photo.original_filename}`}>移动到其他影集</Link>
      <Link className="trash-link" to={`/albums/${albumId}/trash/${photo.id}`} state={location.state} aria-label={`删除照片：${photo.original_filename}`}>移入回收站</Link>
    </div>}
  </div>
}

export function PhotoViewer({ photoId, albumId, duplicateGroup, initialRevision, close, navigate, onNoteSaved }: {
  duplicateGroup?: { recheck: () => void }
  photoId: string; albumId: string; initialRevision?: number; close: () => void; navigate: (id: string) => void; onNoteSaved: (note: Note) => void
}) {
  const location = useLocation()
  const dialog = useRef<HTMLDialogElement | null>(null)
  const revision = useRef(initialRevision)
  const [read, setRead] = useState<{ id: string; data?: Detail; error?: unknown }>({ id: photoId })
  const [attempt, setAttempt] = useState(0)
  const data = read.id === photoId ? read.data : undefined
  const error = read.id === photoId ? read.error : undefined
  const inGroup = !!duplicateGroup
  const missingCopy = inGroup && error instanceof ApiError && error.status === 404
  useEffect(() => {
    const element = dialog.current!
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const scroll = window.scrollY
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    element.showModal()
    return () => {
      element.close()
      document.body.style.overflow = overflow
      previousFocus?.focus({ preventScroll: true })
      window.scrollTo({ top: scroll, behavior: 'instant' })
    }
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    const query = new URLSearchParams({ album_id: albumId })
    if (inGroup) query.set('scope', 'duplicates')
    if (revision.current !== undefined) query.set('expected_album_revision', String(revision.current))
    void api<Detail>(`/photos/${encodeURIComponent(photoId)}?${query}`, { signal: controller.signal }).then((value) => {
      revision.current = value.album_revision
      setRead({ id: photoId, data: value })
    }).catch((reason) => { if (!isAbort(reason)) setRead({ id: photoId, error: reason }) })
    return () => controller.abort()
  }, [photoId, albumId, inGroup, attempt])
  function retry() {
    if (changed(error)) revision.current = undefined
    setRead({ id: photoId }); setAttempt((value) => value + 1)
  }
  function turn(id: string) {
    // Navigation controls disappear while the next metadata request is pending.
    // Keep focus in the persistent dialog so subsequent arrow/Escape keys work.
    dialog.current?.focus({ preventScroll: true })
    navigate(id)
  }
  return <dialog className="photo-viewer" ref={dialog} tabIndex={-1} aria-labelledby="viewer-title" onCancel={(event) => { event.preventDefault(); close() }} onKeyDown={(event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || !data || (event.target instanceof HTMLElement && event.target.closest('textarea,input,select,[contenteditable="true"]'))) return
    if (event.key === 'ArrowLeft' && data.previous_photo_id) { event.preventDefault(); turn(data.previous_photo_id) }
    if (event.key === 'ArrowRight' && data.next_photo_id) { event.preventDefault(); turn(data.next_photo_id) }
  }}>
    <header className="viewer-header"><div><p className="eyebrow">{inGroup ? '重复照片 · 仅在本组内浏览' : 'ORIGINAL · 原图'}</p><h2 id="viewer-title">{data?.original_filename ?? '查看原图'}</h2></div>
      <button className="quiet-button" autoFocus onClick={close}>关闭原图</button></header>
    {!data && !error && <p className="viewer-message" role="status">正在读取照片资料…</p>}
    {error !== undefined && <div className="viewer-message" role="alert">
      <p>{missingCopy ? '这张照片已不在当前影集的重复组中。' : errorMessage(error)}</p>
      {duplicateGroup && (missingCopy || changed(error))
        ? <button className="quiet-button" onClick={duplicateGroup.recheck}>重新核对重复列表</button>
        : <button className="quiet-button" onClick={retry}>{changed(error) ? '重新核对照片' : '重试读取照片资料'}</button>}
      {!inGroup && changed(error) && <Link className="move-link" to={`/albums/${albumId}/move/${photoId}`} state={location.state}>核对照片当前位置</Link>}
    </div>}
    {data && <>
      <div className="viewer-image"><OriginalImage key={data.id} photoId={data.id} alt={`原图：${data.original_filename}`} immediate retryable /></div>
      <nav className="viewer-navigation" aria-label="照片前后浏览">
        <button className="quiet-button" disabled={!data.previous_photo_id} onClick={() => data.previous_photo_id && turn(data.previous_photo_id)}>← 上一张</button>
        <span aria-live="polite">第 {data.ordinal} / {data.photo_count} 张</span>
        <button className="quiet-button" disabled={!data.next_photo_id} onClick={() => data.next_photo_id && turn(data.next_photo_id)}>下一张 →</button>
      </nav>
      <p className="viewer-filename">原文件：{data.original_filename}</p>
      <p className="viewer-metadata">{data.width} × {data.height} 像素 · {(data.byte_size / 1024 / 1024).toFixed(2)} MiB · 原始文件，未压缩</p>
      <NoteEditor key={data.id} initial={data} onSaved={(note) => { setRead({ id: data.id, data: { ...data, ...note } }); onNoteSaved(note) }} />
      <Link className="move-link" to={`/albums/${albumId}/move/${data.id}`} state={location.state}>移动到其他影集</Link>
      <Link className="trash-link" to={`/albums/${albumId}/trash/${data.id}`} state={location.state}>移入回收站</Link>
    </>}
    <p className="scope-note">编辑框外可用左右方向键切换，Esc 关闭；未保存文字离开前需要确认。</p>
  </dialog>
}

export function PhotoGallery({ albumId, savedPhotoId, onRead, coverPhotoId, onAlbumChanged }: {
  albumId: string; savedPhotoId: string | null; onRead: (count: number, revision: number) => void
  coverPhotoId?: string | null; onAlbumChanged?: (album: Album) => void
}) {
  const location = useLocation()
  const [search, setSearch] = useSearchParams()
  const photoId = search.get('photo')
  const [data, setData] = useState<PhotoPage | null>(null)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState<unknown>()
  const request = useRef<AbortController | null>(null)
  const section = useRef<HTMLElement | null>(null)
  const [reload, setReload] = useState(0)
  const [sorting, setSorting] = useState(false)
  const [choosingCover, setChoosingCover] = useState(false)
  const [coverBusy, setCoverBusy] = useState(false)
  const [coverFeedback, setCoverFeedback] = useState<CoverFeedback | null>(null)
  const coverRequest = useRef<AbortController | null>(null)
  const coverRechecking = useRef(false)
  const [orderBlocked, setOrderBlocked] = useState(false)
  const [orderStatus, setOrderStatus] = useState('')
  const [movedId, setMovedId] = useState<string | null>(null)
  const dragged = useRef<Photo | null>(null)
  const [dropTarget, setDropTarget] = useState<string | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    request.current?.abort(); request.current = controller
    void Promise.all([
      api<PhotoPage>(`/albums/${albumId}/photos`, { signal: controller.signal }),
      reload > 0 && onAlbumChanged ? api<Album>(`/albums/${albumId}`, { signal: controller.signal }) : Promise.resolve(null),
    ]).then(([value, album]) => {
      setData(value); setError(undefined)
      setOrderBlocked(false)
      onRead(value.photo_count, value.album_revision)
      if (album) onAlbumChanged?.(album)
      if (coverRechecking.current) {
        coverRechecking.current = false
        setCoverFeedback({ tone: 'success', title: '封面状态已核对', message: '已重新核对封面和照片列表，可以继续选择封面。' })
      }
    }).catch((reason) => {
      if (!isAbort(reason)) {
        if (coverRechecking.current) {
          coverRechecking.current = false
          setOrderBlocked(true)
          setCoverFeedback({ tone: 'warning', title: '封面状态仍待核对', message: '核对尚未完成，请重新加载照片列表后再操作。', detail: errorMessage(reason), needsReview: true })
        } else setError(reason)
      }
    })
      .finally(() => { if (!controller.signal.aborted) setBusy(false) })
    return () => controller.abort()
  }, [albumId, reload, onRead, onAlbumChanged])
  useEffect(() => () => { request.current?.abort(); coverRequest.current?.abort() }, [])
  // Never mutate the current search object: navigation can be blocked by a draft.
  const close = useCallback(() => setSearch((value) => { const next = new URLSearchParams(value); next.delete('photo'); return next }, { replace: true, state: location.state }), [setSearch, location.state])
  function open(id: string, replace = false) {
    if (busy || coverBusy) return
    setSearch((value) => { const next = new URLSearchParams(value); next.set('photo', id); return next }, { replace, state: location.state })
  }
  const noteSaved = useCallback((note: Note) => {
    setData((current) => current ? { ...current, items: current.items.map((photo) => photo.id === note.id ? { ...photo, revision: note.revision, has_note: note.has_note } : photo) } : null)
  }, [])
  async function more() {
    if (!data?.next_cursor || busy || coverBusy) return
    const controller = new AbortController()
    request.current?.abort(); request.current = controller
    setBusy(true); setError(undefined)
    try {
      const value = await api<PhotoPage>(`/albums/${albumId}/photos?cursor=${encodeURIComponent(data.next_cursor)}`, { signal: controller.signal })
      setData({ ...value, items: [...data.items, ...value.items] })
      onRead(value.photo_count, value.album_revision)
    } catch (reason) { if (!isAbort(reason)) setError(reason) }
    finally { if (!controller.signal.aborted) setBusy(false) }
  }
  function refresh() {
    coverRechecking.current = !!coverFeedback?.needsReview
    setCoverFeedback(coverRechecking.current ? { tone: 'progress', title: '正在核对封面', message: '正在重新读取封面和照片列表…' } : null)
    setBusy(true); setError(undefined); setData(null); setReload((value) => value + 1)
    section.current?.scrollIntoView({ block: 'start' })
  }
  async function selectCover(id: string | null) {
    if (!data || busy || coverBusy || orderBlocked) return
    const controller = new AbortController()
    coverRequest.current?.abort(); coverRequest.current = controller
    const filename = data.items.find(photo => photo.id === id)?.original_filename
    setCoverBusy(true); setError(undefined)
    setCoverFeedback({ tone: 'progress', title: id ? '正在保存封面' : '正在恢复自动封面', message: '请稍候，保存完成后会更新照片列表。', detail: filename ? `所选照片：${filename}` : undefined })
    let committed = false
    try {
      const album = await api<Album>(`/albums/${albumId}/cover`, {
        method: 'PATCH', signal: controller.signal,
        body: JSON.stringify({ photo_id: id, expected_revision: data.album_revision }),
      })
      committed = true
      onAlbumChanged?.(album)
      setCoverFeedback({ tone: 'progress', title: '封面已保存', message: '正在更新照片列表，请稍候…' })
      // Cover changes share the album revision with ordering. Replace the old
      // signed cursor too, while retaining the window the user already opened.
      let fresh = await api<PhotoPage>(`/albums/${albumId}/photos`, { signal: controller.signal })
      while (fresh.next_cursor && fresh.items.length < data.items.length) {
        const next = await api<PhotoPage>(`/albums/${albumId}/photos?cursor=${encodeURIComponent(fresh.next_cursor)}`, { signal: controller.signal })
        fresh = { ...next, items: [...fresh.items, ...next.items] }
      }
      setData(fresh); onRead(fresh.photo_count, fresh.album_revision)
      setCoverFeedback({ tone: 'success', title: id ? '封面设置成功' : '自动封面已启用', message: id ? '封面已更新，照片顺序和原图保持不变。' : '已恢复自动封面，按影集顺序选择第一张有效照片。', detail: filename ? `所选照片：${filename}` : undefined })
    } catch (reason) {
      if (!isAbort(reason)) {
        setOrderBlocked(true)
        setCoverFeedback({ tone: 'warning', title: committed ? '封面已保存，列表待核对' : '封面结果需要核对', message: committed ? '封面已保存，但照片列表刷新失败，请重新加载核对后再继续。' : '封面结果尚未确认，请重新加载照片列表核对后再选择。', detail: errorMessage(reason), needsReview: true })
      }
    } finally { if (!controller.signal.aborted) setCoverBusy(false) }
  }
  async function reorder(photo: Photo, kind: 'previous' | 'next' | 'first' | 'last' | 'before', before?: string) {
    if (!data || busy || coverBusy || orderBlocked) return
    const labels = { previous: '前移一位', next: '后移一位', first: '置顶', last: '置底', before: '移到目标照片之前' }
    const context = `${photo.original_filename}：${labels[kind]}`
    const controller = new AbortController()
    request.current?.abort(); request.current = controller
    const focus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setBusy(true); setError(undefined); setCoverFeedback(null); setMovedId(null); setOrderStatus(`正在调整 ${context}`)
    let committed = false
    try {
      let anchor: string | null = kind === 'first' ? data.items[0].id : before ?? null
      if (kind === 'previous' || kind === 'next') {
        const query = `album_id=${albumId}&expected_album_revision=${data.album_revision}`
        const detail = await api<Detail>(`/photos/${photo.id}?${query}`, { signal: controller.signal })
        if (kind === 'previous') {
          if (!detail.previous_photo_id) { setOrderStatus('已经是第一张，无需移动。'); return }
          anchor = detail.previous_photo_id
        } else {
          if (!detail.next_photo_id) { setOrderStatus('已经是最后一张，无需移动。'); return }
          const next = await api<Detail>(`/photos/${detail.next_photo_id}?${query}`, { signal: controller.signal })
          anchor = next.next_photo_id
        }
      }
      const result = await api<{ album_revision: number; changed: boolean }>(`/albums/${albumId}/reorder`, {
        method: 'POST', signal: controller.signal,
        body: JSON.stringify({ photo_id: photo.id, before_photo_id: anchor, expected_album_revision: data.album_revision }),
      })
      committed = true
      setOrderStatus(result.changed ? `顺序已保存：${context}。原图和文字保持不变。` : '顺序未变化，无需重复移动。')
      setMovedId(photo.id)
      // Re-read only the previously loaded window. The server, not this partial
      // list, owns the complete ordering and neighbors across page boundaries.
      let fresh = await api<PhotoPage>(`/albums/${albumId}/photos`, { signal: controller.signal })
      while (fresh.next_cursor && fresh.items.length < data.items.length) {
        const next = await api<PhotoPage>(`/albums/${albumId}/photos?cursor=${encodeURIComponent(fresh.next_cursor)}`, { signal: controller.signal })
        fresh = { ...next, items: [...fresh.items, ...next.items] }
      }
      setData(fresh); onRead(fresh.photo_count, fresh.album_revision)
      requestAnimationFrame(() => { if (focus?.isConnected) focus.focus({ preventScroll: true }); else section.current?.focus({ preventScroll: true }) })
    } catch (reason) {
      if (!isAbort(reason)) {
        setError(reason); setOrderBlocked(true)
        setOrderStatus(`${committed ? '排序已保存，但列表刷新失败' : '排序结果未确认'}：${context}。请重新加载列表核对，再决定下一次操作；不会自动重放或覆盖。`)
      }
    } finally { if (!controller.signal.aborted) setBusy(false) }
  }
  return <section className="photo-section" ref={section} tabIndex={-1} aria-labelledby="photos-title">
    <div className="section-heading"><h2 id="photos-title">影集里的照片</h2><span>{data ? `已读取 ${data.items.length} / ${data.photo_count} 张` : '按保存顺序浏览'}</span></div>
    <div className="gallery-tools"><p className="scope-note">点开照片，查看原图和文字记录。</p>
      <div className="gallery-buttons"><Link className="quiet-button" to={`/albums/${albumId}/duplicates`} state={location.state}>查看重复照片</Link>{savedPhotoId && <button className="quiet-button" disabled={busy || coverBusy} onClick={() => open(savedPhotoId)}>查看刚保存的照片</button>}
        {!!data?.items.length && <><button className="quiet-button" disabled={busy || coverBusy} onClick={() => { setChoosingCover(!choosingCover); setSorting(false) }}>{choosingCover ? '完成封面选择' : '更换封面'}</button>
          <button className="quiet-button" disabled={busy || coverBusy} onClick={() => { setSorting(!sorting); setChoosingCover(false) }}>{sorting ? '完成排序' : '整理顺序'}</button></>}</div></div>
    {choosingCover && <div className="cover-picker-note"><p>选择一张照片作为影集封面；需要其他照片时，可继续加载列表。</p>
      <button className="quiet-button" disabled={busy || coverBusy || orderBlocked} onClick={() => void selectCover(null)}>恢复自动封面</button></div>}
    {coverFeedback && <OperationFeedback tone={coverFeedback.tone} title={coverFeedback.title}
      actions={coverFeedback.needsReview ? <button className="quiet-button" disabled={busy || coverBusy} onClick={refresh}>重新加载照片列表</button> : undefined}>
      <p>{coverFeedback.message}</p>{coverFeedback.detail && <p>{coverFeedback.detail}</p>}
    </OperationFeedback>}
    {sorting && <p className="scope-note">拖动手柄到目标照片上方，或使用前移/后移、置顶/置底。操作针对完整影集，跨分页有效；每次成功后立即保存。需要更多目标时先加载下一批照片。</p>}
    {orderStatus && <div className="order-status" role="status"><p>{orderStatus}</p>{movedId && <button className="quiet-button" disabled={busy || coverBusy} onClick={() => open(movedId)}>查看刚调整的照片</button>}</div>}
    {error !== undefined && <div className="load-error" role="alert"><p>{errorMessage(error)}</p>
      {(!data || changed(error) || orderBlocked) && <button className="quiet-button" disabled={busy} onClick={refresh}>重新加载照片列表</button>}</div>}
    {!data && busy && <p role="status">正在读取照片列表…</p>}
    {data && data.items.length === 0 && <div className="album-empty photo-empty"><h3>把这座城市的第一段回忆放进来。</h3><p>一次选择一张或多张照片，核对后保存到这个年份影集。</p><Link className="primary-button add-photos" to={`/albums/${albumId}/import`} state={location.state}>选择第一张照片</Link></div>}
    {data && <div className="photo-grid">{data.items.map((photo, index) => <article className={`photo-card${dropTarget === photo.id ? ' drop-target' : ''}`} key={photo.id} data-photo-id={photo.id}
      onDragOver={(event) => { if (dragged.current && sorting && !busy && !orderBlocked) { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; setDropTarget(photo.id) } }}
      onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropTarget(null) }}
      onDrop={(event) => { event.preventDefault(); const source = dragged.current; dragged.current = null; setDropTarget(null); if (source && sorting) void reorder(source, 'before', photo.id) }}>
      <button className="photo-open" disabled={busy || coverBusy} onClick={() => open(photo.id)} aria-label={`查看原图：${photo.original_filename}`}>
        <OriginalImage photoId={photo.id} alt={`原图：${photo.original_filename}`} suspended={!!photoId} />
      </button>
      <div className="photo-card-footer">
        <span className="photo-card-label">第 {index + 1} 张{photo.has_note && <span className="photo-note-indicator">有文字记录</span>}</span>
        <PhotoActions albumId={albumId} photo={photo} disabled={busy || coverBusy} />
      </div>
      {sorting && <div className="photo-order-controls">
        <button className="drag-handle quiet-button" draggable={!busy && !orderBlocked} disabled={busy || orderBlocked} aria-label={`拖动排序：${photo.original_filename}`} title="拖到目标照片上方"
          onDragStart={(event) => { dragged.current = photo; event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('application/x-city-memories-photo', photo.id) }}
          onDragEnd={() => { dragged.current = null; setDropTarget(null) }}>⠿ 拖动</button>
        <button className="quiet-button" disabled={busy || orderBlocked || index === 0} onClick={() => void reorder(photo, 'previous')}>前移一位</button>
        <button className="quiet-button" disabled={busy || orderBlocked || index === data.photo_count - 1} onClick={() => void reorder(photo, 'next')}>后移一位</button>
        <button className="quiet-button" disabled={busy || orderBlocked || index === 0} onClick={() => void reorder(photo, 'first')}>置顶</button>
        <button className="quiet-button" disabled={busy || orderBlocked || index === data.photo_count - 1} onClick={() => void reorder(photo, 'last')}>置底</button>
      </div>}
      {choosingCover && <div className="cover-choice">{coverPhotoId === photo.id && <span>当前封面</span>}<button className="quiet-button" aria-label={`设为影集封面：${photo.original_filename}`} disabled={busy || coverBusy || orderBlocked} onClick={() => void selectCover(photo.id)}>{coverBusy ? '正在保存…' : '设为封面'}</button></div>}
    </article>)}</div>}
    {data?.next_cursor && <button className="quiet-button more-button" disabled={busy || coverBusy || changed(error) || orderBlocked} onClick={() => void more()}>{busy ? '正在读取…' : error ? '重试加载更多照片' : '加载更多照片'}</button>}
    {data && !data.next_cursor && data.items.length > 0 && <p className="gallery-end">这一年的回忆，都收在这里了。</p>}
    {photoId && <PhotoViewer photoId={photoId} albumId={albumId} initialRevision={data?.album_revision} close={close} navigate={(id) => open(id, true)} onNoteSaved={noteSaved} />}
  </section>
}
