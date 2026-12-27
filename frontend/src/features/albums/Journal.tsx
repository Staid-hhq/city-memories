import { useCallback, useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router'
import { api, errorMessage, isAbort } from '../../shared/api'
import type { User } from '../../shared/api'
import { UploadPanel } from '../imports/UploadPanel'
import { BatchImport } from '../imports/BatchImport'
import type { ImportLogout } from '../imports/BatchImport'
import { PhotoGallery } from '../photos/PhotoGallery'
import { MovePhoto } from '../photos/MovePhoto'
import { Duplicates } from '../photos/Duplicates'
import { PhotoLifecycle, Trash } from '../trash/Trash'
import { CityMap } from '../map/CityMap'
import type { MapMemory } from '../map/CityMap'
import { MapService } from '../map/mapService'
import type { Album, Atlas, City, PageData, PageMemory } from './types'
import { CityChooser } from './CityChooser'
import { LoadError, Paged } from './PageResults'
import { useDataRefresh, useEntryHeading, useResource } from './pageHooks'
import { AlbumCard, AlbumLibrary } from './AlbumLibrary'
import { HomeSidebar } from './HomeSidebar'
import { HomeLanding } from './HomeLanding'
import type { AlbumLibraryMemory } from './AlbumLibrary'

type CityAlbums = PageData<Album> & { city: City }
type CityAlbumOrigin = '/albums' | '/map'

function readCityAlbumOrigin(value: unknown): CityAlbumOrigin | undefined {
  if (value === '/albums' || value === '/map') return value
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

function NewAlbum({ city, cityAlbumOrigin, emptyCity }: { city: City; cityAlbumOrigin?: CityAlbumOrigin; emptyCity: boolean }) {
  const navigate = useNavigate()
  const [expanded, setExpanded] = useState(false)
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
  return <aside className={emptyCity ? 'create-panel empty-city-create' : 'create-panel'}>
    {emptyCity && <button className="quiet-button empty-city-create-toggle" type="button" aria-expanded={expanded}
      aria-controls="city-create-content" onClick={() => setExpanded(!expanded)}>先建空影集</button>}
    <div className="city-create-content" id="city-create-content"><h2>{emptyCity ? '创建空年份影集' : '创建年份影集'}</h2>
      <form onSubmit={submit} aria-busy={busy}>
        <label htmlFor="album-year">影集年份</label>
        <input id="album-year" inputMode="numeric" maxLength={4} placeholder="例如 2026" value={year} disabled={unmarked || busy} onChange={(event) => setYear(event.target.value)} aria-describedby="year-help" />
        <label className="checkbox-label"><input type="checkbox" checked={unmarked} disabled={busy} onChange={(event) => setUnmarked(event.target.checked)} />未标年份</label>
        <p id="year-help" className="field-help">相同年份会直接进入已有影集。未标年份只保留一本。</p>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="quiet-button" disabled={busy} type="submit">{busy ? '正在保存…' : '创建或进入影集'}</button>
      </form>
    </div>
  </aside>
}

function CityPage({ cityId, memory }: { cityId: string; memory: PageMemory }) {
  const location = useLocation()
  const cityAlbumOrigin = readCityAlbumOrigin(location.state?.cityAlbumOrigin)
  const backLabel = cityAlbumOrigin === '/map' ? '返回城市地图' : cityAlbumOrigin === '/albums' ? '返回我的相册' : '返回城市入口'
  const path = `/cities/${encodeURIComponent(cityId)}/albums`
  const result = useResource<CityAlbums>(path)
  const emptyCity = result.data?.items.length === 0 && result.data.next_cursor === null
  const rememberScroll = () => memory.write({ ...memory.read(), scrollY: window.scrollY })
  const addPhotos = result.data?.city.can_create && <Link className="primary-button add-photos" to={`/cities/${cityId}/import`}
    state={{ cityAlbumOrigin }} onClick={rememberScroll}>{emptyCity ? '添加第一张照片' : '添加照片'}</Link>
  return <main className="journal-main city-years-page">
    <Link className="back-link" to={cityAlbumOrigin ?? '/cities'}>← {backLabel}</Link>
    {result.loading ? <p role="status">正在翻开城市手帐…</p> : !result.data ? <LoadError error={result.error} retry={result.retry} /> : <>
      <div className="page-heading album-heading"><div>{result.data.city.parent_name && <p className="eyebrow">{result.data.city.parent_name}</p>}<h1>{result.data.city.name}</h1></div>
        {!emptyCity && addPhotos}
      </div>
      <div className="years-layout"><section aria-label="我的年份影集">
        <Paged initial={result.data} path={path} memory={memory}>{(items) => emptyCity ? <div className="album-empty city-first-photo">
          <h2>这座城市，还没有你的年份影集。</h2>
          {addPhotos}
        </div> : <>
          <div className="section-heading"><h2>我的年份影集</h2><span>从新到旧</span></div>
          <div className="album-grid">{items.map((album) => <AlbumCard key={album.id} album={album} origin={`/cities/${cityId}`}
            cityAlbumOrigin={cityAlbumOrigin} onOpen={rememberScroll} />)}</div>
        </>}</Paged>
      </section><NewAlbum city={result.data.city} cityAlbumOrigin={cityAlbumOrigin} emptyCity={emptyCity} /></div>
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

function ImportPage({ cityId, albumId, logout }: { cityId?: string; albumId?: string; logout: ImportLogout }) {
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
      <BatchImport cityId={data.city.id} cityName={data.city.name} albumId={albumId} year={'year' in data ? data.year : undefined} logout={logout} /> :
      <div className="empty-note" role="status">这个城市暂时停止新建影集。<Link to="/add">选择其他城市</Link></div>}
  </main>
}
function ImportRoute({ logout }: { logout: ImportLogout }) {
  const { cityId, albumId } = useParams()
  return <ImportPage key={cityId ?? albumId} cityId={cityId} albumId={albumId} logout={logout} />
}

export function Journal({ user, onLogout }: { user: User; onLogout: () => void }) {
  const location = useLocation()
  const logoutPrompt = useRef<HTMLDialogElement>(null)
  const importLogout = { prompt: logoutPrompt, confirm: onLogout }
  function requestLogout() {
    if (logoutPrompt.current) logoutPrompt.current.showModal()
    else onLogout()
  }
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
    <div className="account-menu"><Link className="quiet-button" to="/trash">回收站</Link><span>{user.username}</span><Link className="quiet-button" to="/account/password">修改密码</Link><button className="quiet-button" onClick={requestLogout}>退出登录</button></div>
  </header><Routes>
    <Route path="/" element={location.hash === '#choose-city-title' ?
      <Navigate to="/cities#choose-city-title" replace /> : <HomeLanding username={user.username} />} />
    <Route path="/map" element={<MapPage service={service} memory={memory} />} />
    <Route path="/add" element={<CityChooser key="add" forImport />} />
    <Route path="/cities" element={<CityChooser key="cities" />} />
    <Route path="/albums" element={<AlbumLibrary memory={libraryMemory} />} />
    <Route path="/cities/:cityId" element={<CityRoute memory={cityMemories} />} />
    <Route path="/albums/:albumId" element={<AlbumRoute />} />
    <Route path="/cities/:cityId/import" element={<ImportRoute logout={importLogout} />} />
    <Route path="/albums/:albumId/import" element={<ImportRoute logout={importLogout} />} />
    <Route path="/albums/:albumId/move/:photoId" element={<MoveRoute />} />
    <Route path="/albums/:albumId/duplicates" element={<DuplicatesRoute />} />
    <Route path="/albums/:albumId/trash/:photoId" element={<TrashPhotoRoute action="trash" />} />
    <Route path="/trash" element={<Trash />} />
    <Route path="/trash/photos/:photoId" element={<TrashPhotoRoute action="restore" />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></div>
}
