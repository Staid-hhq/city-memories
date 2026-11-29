import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router'
import { api, ApiError, errorMessage, isAbort } from '../../shared/api'
import type { User } from '../../shared/api'
import { UploadPanel } from '../imports/UploadPanel'
import { BatchImport } from '../imports/BatchImport'
import { PhotoGallery } from '../photos/PhotoGallery'
import { MovePhoto } from '../photos/MovePhoto'
import { Duplicates } from '../photos/Duplicates'
import { PhotoLifecycle, Trash } from '../trash/Trash'
import { CityMap } from '../map/CityMap'
import type { MapMemory } from '../map/CityMap'
import { MapService } from '../map/mapService'
import type { Album, Atlas, City } from './types'
import { AlbumCard, AlbumLibrary } from './AlbumLibrary'
import { HomeSidebar } from './HomeSidebar'
import { HomeLanding } from './HomeLanding'
import type { AlbumLibraryMemory } from './AlbumLibrary'

type PageData<T> = { items: T[]; next_cursor: string | null }
type CityAlbums = PageData<Album> & { city: City }
type PageMemory = { read: () => { count: number; scrollY: number }; write: (value: { count: number; scrollY: number }) => void }
type Load<T> = { data?: T; error?: unknown; loading: boolean }
type CityAlbumOrigin = '/albums' | '/map'

function readCityAlbumOrigin(value: unknown): CityAlbumOrigin | undefined {
  if (value === '/albums' || value === '/map') return value
}

// Components are keyed by route/query and account. Unmount cancels requests;
// the API generation guard also rejects responses belonging to an old session.
function useResource<T>(path: string) {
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

function LoadError({ error, retry }: { error: unknown; retry: () => void }) {
  const missing = error instanceof ApiError && error.status === 404
  return <div className="load-error" role="alert">
    <p>{missing ? '这里暂时无法打开，内容可能不存在或不属于当前账号。' : errorMessage(error)}</p>
    {!missing && <button className="quiet-button" onClick={retry}>重新加载</button>}
    {missing && <Link to="/cities">返回城市入口</Link>}
  </div>
}

function Paged<T>({ initial, path, memory, children }: {
  initial: PageData<T>; path: string; memory?: PageMemory; children: (items: T[]) => React.ReactNode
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
    if (!data.next_cursor) return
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
  return <>{restoring ? <p role="status">正在翻开年份影集…</p> : children(data.items)}
    {error !== undefined && <div className="form-error" role="alert"><p>{errorMessage(error)}</p>
      {restoreFailed && <button className="quiet-button" disabled={busy} onClick={() => setAttempt(value => value + 1)}>重新加载年份影集</button>}</div>}
    {!restoring && !restoreFailed && data.next_cursor && <button className="quiet-button more-button" disabled={busy} onClick={() => void more()}>{busy ? '正在加载…' : '加载更多'}</button>}
  </>
}

function CitySearch({ query, forImport }: { query: string; forImport: boolean }) {
  const isDefault = !query
  const path = isDefault ? '/cities?view=province-centers&limit=100' : `/cities?q=${encodeURIComponent(query)}`
  const result = useResource<PageData<City>>(path)
  if (result.loading) return <p role="status">正在查找城市…</p>
  if (!result.data) return <LoadError error={result.error} retry={result.retry} />
  function description(city: City) {
    if (isDefault && city.unit_kind === 'prefecture') return city.parent_name?.endsWith('自治区') ? '首府' : '省会'
    if (isDefault && city.unit_kind === 'taiwan-destination') return '省会'
    return { prefecture: '地级城市', municipality: '直辖市', 'special-region': '特别行政区', 'direct-admin-unit': '省直辖县级单位', 'taiwan-destination': '台湾地区市县' }[city.unit_kind] ?? '已审核目的地'
  }
  return <Paged initial={result.data} path={path}>{(items) => {
    const choices = forImport ? items.filter(city => city.can_create) : items
    return choices.length ?
      <div className="city-grid">{choices.map((city) => <Link className="city-card" key={city.id}
        to={`/cities/${city.id}${forImport ? '/import' : ''}`} state={forImport ? { importOrigin: '/add' } : undefined}>
        <span className="city-initial" aria-hidden="true">{city.name[0]}</span>
        <span><strong>{city.name}</strong><small>{city.parent_name ?? city.name} · {description(city)}</small></span>
        <span className="card-arrow" aria-hidden="true">↗</span>
      </Link>)}</div> : <div className="empty-note" role="status">{isDefault ? '暂时没有可选的省会入口，请搜索城市或稍后重试。' : <>当前开放的城市中没有“{query}”。试试城市全称或所属地区；待映射城市暂未开放。</>}</div>
  }}</Paged>
}

function useDataRefresh(refresh: () => void) {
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

function useEntryHeading() {
  const heading = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    heading.current?.focus({ preventScroll: true })
  }, [])
  return heading
}

function MapPage({ service, memory }: { service: MapService; memory: MapMemory }) {
  const heading = useEntryHeading()
  const atlas = useResource<Atlas>('/me/atlas')
  const recent = useResource<PageData<Album>>('/me/albums?sort=recent&limit=3')
  const refreshAtlas = atlas.retry
  const refreshRecent = recent.retry
  const refresh = useCallback(() => { refreshAtlas(); refreshRecent() }, [refreshAtlas, refreshRecent])
  useDataRefresh(refresh)
  return <main className="journal-main map-home destination-page">
    <Link className="back-link" to="/">← 返回首页</Link>
    <div className="home-welcome"><h1 ref={heading} tabIndex={-1}>城市地图</h1><p>点选城市，就能翻看那里的相册。</p></div>
    <div className="home-overview-grid"><CityMap service={service} memory={memory} atlas={atlas.data} />
      <HomeSidebar atlas={atlas.data} loading={atlas.loading} retryAtlas={refreshAtlas} recent={recent} /></div>
  </main>
}

function SavedCityAlbums() {
  const atlas = useResource<Atlas>('/me/atlas')
  useDataRefresh(atlas.retry)
  return <section className="journal-section" aria-labelledby="my-cities-title">
    <div className="section-heading"><h2 id="my-cities-title">我的城市相册</h2>{atlas.data && <span>{atlas.data.items.length} 本城市相册 · {atlas.data.album_count} 本年份影集 · {atlas.data.photo_count} 张照片</span>}</div>
    {atlas.loading ? <p role="status">正在读取相册…</p> : !atlas.data ? <LoadError error={atlas.error} retry={atlas.retry} /> :
      atlas.data.items.length ? <div className="saved-cities">{atlas.data.items.map((item) => <Link key={item.city.id} className="saved-city" to={`/cities/${item.city.id}`}>
        <strong>{item.city.name}</strong><span>{item.album_count} 本年份影集 · {item.photo_count} 张照片</span>
        <small>{item.lit ? '已有旅行照片' : '暂无照片 · 尚未点亮'}{!item.city.can_create ? ' · 暂停新建' : ''}</small>
      </Link>)}</div> : <div className="empty-note"><strong>你的第一本手帐，还在等一个目的地。</strong><p>选一座城市，就可以创建年份影集。</p></div>}
  </section>
}

function CityChooser({ forImport = false }: { forImport?: boolean }) {
  const heading = useEntryHeading()
  const [input, setInput] = useState('')
  const [query, setQuery] = useState('')
  function search(event: FormEvent) { event.preventDefault(); setQuery(input.trim()) }
  return <main className="journal-main city-chooser">
    <Link className="back-link" to="/">← 返回首页</Link>
    <section className="journal-section" aria-labelledby="choose-city-title">
      <div className="page-heading"><div><h1 id="choose-city-title" ref={heading} tabIndex={-1}>选择一座城市</h1>
        <p className="muted">{forImport ? '选择照片要保存到的城市。' : '找一座城市，翻看已有影集或创建新的年份影集。'}</p></div></div>
      <form className="search-form" onSubmit={search}>
        <label className="sr-only" htmlFor="city-search">搜索城市</label>
        <input id="city-search" type="search" maxLength={80} placeholder="搜索城市或所属地区，例如 深圳" value={input} onChange={(event) => setInput(event.target.value)} />
        <button className="quiet-button" type="submit">搜索</button>
        {query && <button className="quiet-button" type="button" onClick={() => { setInput(''); setQuery('') }}>返回省会列表</button>}
      </form>
      {!query && <p className="field-help">每个省级地区一个入口，展示省会、自治区首府及直辖市、港澳。其他城市可在上方搜索。</p>}
      <CitySearch key={query} query={query} forImport={forImport} />
      <p className="scope-note">城市搜索独立于地图服务。草湖市等待地图供应商映射，暂未开放。</p>
    </section>
    {!forImport && <SavedCityAlbums />}
  </main>
}

function NewAlbum({ city, cityAlbumOrigin }: { city: City; cityAlbumOrigin?: CityAlbumOrigin }) {
  const navigate = useNavigate()
  const [year, setYear] = useState('')
  const [unmarked, setUnmarked] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const active = useRef<AbortController | null>(null)
  useEffect(() => () => active.current?.abort(), [])
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!unmarked && (!/^\d{1,4}$/.test(year) || Number(year) < 1)) {
      setError('请输入 1–9999 的整数年份，或选择未标年份。'); return
    }
    const controller = new AbortController()
    active.current = controller
    setBusy(true); setError('')
    try {
      const result = await api<Album & { created: boolean }>(`/cities/${city.id}/albums`, {
        method: 'POST', signal: controller.signal, body: JSON.stringify({ year: unmarked ? null : Number(year) }),
      })
      navigate(`/albums/${result.id}`, { state: { albumOrigin: `/cities/${city.id}`, cityAlbumOrigin } })
    } catch (reason) { if (!isAbort(reason)) setError(errorMessage(reason)) }
    finally { if (!controller.signal.aborted) setBusy(false) }
  }
  if (!city.can_create) return <p className="scope-note">这个城市暂时停止新建影集，已有影集仍可查看。</p>
  return <aside className="create-panel"><h2>创建年份影集</h2>
    <p className="muted">还没有照片，也可以先建一本空影集。</p>
    <form onSubmit={submit} aria-busy={busy}>
      <label htmlFor="album-year">影集年份</label>
      <input id="album-year" inputMode="numeric" maxLength={4} placeholder="例如 2026" value={year} disabled={unmarked || busy} onChange={(event) => setYear(event.target.value)} aria-describedby="year-help" />
      <label className="checkbox-label"><input type="checkbox" checked={unmarked} disabled={busy} onChange={(event) => setUnmarked(event.target.checked)} />未标年份</label>
      <p id="year-help" className="field-help">相同年份会直接进入已有影集，不会覆盖。未标年份只保留一本。</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="primary-button" disabled={busy} type="submit">{busy ? '正在保存…' : '创建或进入影集'}<span aria-hidden="true">→</span></button>
    </form>
  </aside>
}

function CityPage({ cityId, memory }: { cityId: string; memory: PageMemory }) {
  const location = useLocation()
  const cityAlbumOrigin = readCityAlbumOrigin(location.state?.cityAlbumOrigin)
  const backLabel = cityAlbumOrigin === '/map' ? '返回城市地图' : cityAlbumOrigin === '/albums' ? '返回我的相册' : '返回城市入口'
  const path = `/cities/${encodeURIComponent(cityId)}/albums`
  const result = useResource<CityAlbums>(path)
  return <main className="journal-main">
    <Link className="back-link" to={cityAlbumOrigin ?? '/cities'}>← {backLabel}</Link>
    {result.loading ? <p role="status">正在翻开城市手帐…</p> : !result.data ? <LoadError error={result.error} retry={result.retry} /> : <>
      <div className="page-heading"><div>{result.data.city.parent_name && <p className="eyebrow">{result.data.city.parent_name}</p>}<h1>{result.data.city.name}</h1></div></div>
      {result.data.city.can_create && <Link className="batch-entry" to={`/cities/${cityId}/import`} state={location.state}>添加照片 <span>可选一张或多张，按年份放入影集 →</span></Link>}
      <div className="years-layout"><section aria-labelledby="years-title"><div className="section-heading"><h2 id="years-title">我的年份影集</h2><span>从新到旧</span></div>
        <Paged initial={result.data} path={path} memory={memory}>{(items) => items.length ? <div className="album-grid">{items.map((album) => <AlbumCard key={album.id} album={album} origin={`/cities/${cityId}`} cityAlbumOrigin={cityAlbumOrigin} onOpen={() => memory.write({ ...memory.read(), scrollY: window.scrollY })} />)}</div> : <div className="empty-note"><strong>这座城市，还没有你的年份影集。</strong><p>在右侧选一个年份，或留下“未标年份”的位置。</p></div>}</Paged>
      </section><NewAlbum city={result.data.city} cityAlbumOrigin={cityAlbumOrigin} /></div>
    </>}
  </main>
}

function AlbumPage({ albumId }: { albumId: string }) {
  const result = useResource<Album>(`/albums/${encodeURIComponent(albumId)}`)
  if (result.loading) return <main className="journal-main"><p role="status">正在打开影集…</p></main>
  if (!result.data) return <main className="journal-main"><LoadError error={result.error} retry={result.retry} /></main>
  return <AlbumContent initial={result.data} />
}

function AlbumContent({ initial }: { initial: Album }) {
  const location = useLocation()
  // Old bookmarked single-photo imports remain recoverable in this visit.
  // New imports always use the shared single/multiple-photo entrance.
  const [resumeLegacyImport] = useState(() => new URLSearchParams(location.search).has('import'))
  const [origin] = useState<unknown>(() => location.state?.albumOrigin)
  const [cityAlbumOrigin] = useState(() => readCityAlbumOrigin(location.state?.cityAlbumOrigin))
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }) }, [initial.id])
  const [album, setAlbum] = useState(initial)
  const [savedPhotoId, setSavedPhotoId] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const readPhotos = useCallback((count: number, revision: number) => {
    setAlbum((value) => ({ ...value, photo_count: count, revision }))
  }, [])
  const [error, setError] = useState('')
  const refreshRequest = useRef<AbortController | null>(null)
  useEffect(() => () => refreshRequest.current?.abort(), [])
  const saved = useCallback((id: string) => {
    setSavedPhotoId(id); setRefreshKey((value) => value + 1); setError('')
    refreshRequest.current?.abort()
    const controller = new AbortController()
    refreshRequest.current = controller
    void api<Album>(`/albums/${initial.id}`, { signal: controller.signal }).then(setAlbum)
      .catch((reason) => { if (!isAbort(reason)) setError('图片已保存，但影集数量刷新失败，请重新打开影集。') })
  }, [initial.id])
  return <main className="journal-main album-page">
    <Link className="back-link" to={origin === '/albums' || origin === '/map' || origin === '/' ? origin : `/cities/${album.city.id}`}
      state={cityAlbumOrigin ? { cityAlbumOrigin } : undefined}>
      {origin === '/albums' ? '← 返回我的相册' : origin === '/map' ? '← 返回城市地图' : origin === '/' ? '← 返回首页' : `← 返回${album.city.name}年份影集`}
    </Link>
    <div className="page-heading album-heading"><div><p className="eyebrow">{album.city.name} · 私人影集</p><h1>{album.year === null ? '未标年份' : `${album.year} 年`}</h1><p className="muted">{album.photo_count} 张照片 · 已保存的年份影集</p></div>
      <Link className="primary-button add-photos" to={`/albums/${album.id}/import`} state={location.state}>添加照片</Link>
    </div>
    {error && <p className="form-error" role="alert">{error}</p>}
    {resumeLegacyImport && <UploadPanel albumId={album.id} cityName={album.city.name} year={album.year} onSaved={saved} />}
    <PhotoGallery key={refreshKey} albumId={album.id} savedPhotoId={savedPhotoId} onRead={readPhotos} coverPhotoId={album.cover_photo_id} onAlbumChanged={setAlbum} />
  </main>
}

function CityRoute({ memory }: { memory: (id: string) => PageMemory }) { const { cityId = '' } = useParams(); return <CityPage key={cityId} cityId={cityId} memory={memory(cityId)} /> }
function AlbumRoute() { const { albumId = '' } = useParams(); return <AlbumPage key={albumId} albumId={albumId} /> }
function MoveRoute() { const { albumId = '', photoId = '' } = useParams(); return <MovePhoto key={`${albumId}:${photoId}`} albumId={albumId} photoId={photoId} /> }
function DuplicatesRoute() { const { albumId = '' } = useParams(); return <Duplicates key={albumId} albumId={albumId} /> }
function TrashPhotoRoute({ action }: { action: 'trash' | 'restore' }) { const { albumId, photoId = '' } = useParams(); return <PhotoLifecycle key={`${action}:${albumId}:${photoId}`} photoId={photoId} albumId={albumId} action={action} /> }

function ImportPage({ cityId, albumId }: { cityId?: string; albumId?: string }) {
  const location = useLocation()
  const fromAdd = location.state?.importOrigin === '/add'
  const backPath = albumId ? `/albums/${albumId}` : fromAdd ? '/add' : `/cities/${cityId}`
  const backLabel = albumId ? '返回年份影集' : fromAdd ? '重新选择城市' : '返回城市相册'
  const result = useResource<Album | CityAlbums>(albumId ? `/albums/${albumId}` : `/cities/${cityId}/albums`)
  if (result.loading) return <main className="journal-main"><p role="status">正在打开添加照片…</p></main>
  if (!result.data) return <main className="journal-main"><LoadError error={result.error} retry={result.retry} /></main>
  const data = result.data
  return <main className="journal-main"><Link className="back-link" to={backPath} state={location.state}>← {backLabel}</Link>
    {albumId || data.city.can_create ?
      <BatchImport cityId={data.city.id} cityName={data.city.name} albumId={albumId} year={'year' in data ? data.year : undefined} /> :
      <div className="empty-note" role="status">这个城市暂时停止新建影集。<Link to="/add">选择其他城市</Link></div>}
  </main>
}
function ImportRoute() { const { cityId, albumId } = useParams(); return <ImportPage key={cityId ?? albumId} cityId={cityId} albumId={albumId} /> }

export function Journal({ user, onLogout }: { user: User; onLogout: () => void }) {
  const location = useLocation()
  const [libraryMemory] = useState<AlbumLibraryMemory>(() => {
    let saved: ReturnType<AlbumLibraryMemory['read']> = { count: 0, scrollY: 0 }
    return { read: () => saved, write: next => { saved = next } }
  })
  const [cityMemories] = useState(() => {
    const cities = new Map<string, PageMemory>()
    return (id: string): PageMemory => {
      const existing = cities.get(id)
      if (existing) return existing
      let saved = { count: 0, scrollY: 0 }
      const entry: PageMemory = { read: () => saved, write: value => { saved = value } }
      cities.set(id, entry)
      return entry
    }
  })
  const [service] = useState(() => new MapService())
  const [memory] = useState<MapMemory>(() => {
    let view: ReturnType<MapMemory['read']>
    return { read: () => view, write: next => { view = next } }
  })
  const landing = location.pathname === '/'
  const mapActive = location.pathname === '/map' || location.state?.albumOrigin === '/map'
    || readCityAlbumOrigin(location.state?.cityAlbumOrigin) === '/map'
  const albumActive = !mapActive && (location.pathname.startsWith('/albums') || location.pathname.startsWith('/cities/'))
  return <div className="home-page"><header className={`home-header${landing ? ' landing-header' : ''}`}><Link to="/" className="brand-link"><span className="wordmark">此间集</span><small>CIJIANJI</small></Link>
    {!landing && <nav className="journal-nav" aria-label="主导航"><Link to="/map" aria-current={mapActive ? 'page' : undefined}>城市地图</Link><Link to="/albums" aria-current={albumActive ? 'page' : undefined}>我的相册</Link></nav>}
    <div className="account-menu"><Link className="quiet-button" to="/trash">回收站</Link><span>{user.username}</span><Link className="quiet-button" to="/account/password">修改密码</Link><button className="quiet-button" onClick={onLogout}>退出登录</button></div>
  </header><Routes>
    <Route path="/" element={location.hash === '#choose-city-title' ?
      <Navigate to="/cities#choose-city-title" replace /> : <HomeLanding username={user.username} />} />
    <Route path="/map" element={<MapPage service={service} memory={memory} />} />
    <Route path="/add" element={<CityChooser key="add" forImport />} />
    <Route path="/cities" element={<CityChooser key="cities" />} />
    <Route path="/albums" element={<AlbumLibrary memory={libraryMemory} />} />
    <Route path="/cities/:cityId" element={<CityRoute memory={cityMemories} />} />
    <Route path="/albums/:albumId" element={<AlbumRoute />} />
    <Route path="/cities/:cityId/import" element={<ImportRoute />} />
    <Route path="/albums/:albumId/import" element={<ImportRoute />} />
    <Route path="/albums/:albumId/move/:photoId" element={<MoveRoute />} />
    <Route path="/albums/:albumId/duplicates" element={<DuplicatesRoute />} />
    <Route path="/albums/:albumId/trash/:photoId" element={<TrashPhotoRoute action="trash" />} />
    <Route path="/trash" element={<Trash />} />
    <Route path="/trash/photos/:photoId" element={<TrashPhotoRoute action="restore" />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></div>
}
