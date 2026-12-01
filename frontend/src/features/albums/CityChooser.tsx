import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router'
import { LoadError, Paged } from './PageResults'
import { useDataRefresh, useEntryHeading, useResource } from './pageHooks'
import type { Atlas, City, PageData } from './types'

export function CityChooser({ forImport = false }: { forImport?: boolean }) {
  const heading = useEntryHeading()
  const [input, setInput] = useState('')
  const [query, setQuery] = useState('')

  function search(event: FormEvent) {
    event.preventDefault()
    setQuery(input.trim())
  }

  function clearSearch() {
    setInput('')
    setQuery('')
  }

  return <main className="journal-main city-chooser">
    <Link className="back-link" to="/">← 返回首页</Link>
    <section className="journal-section" aria-labelledby="choose-city-title">
      <div className="page-heading">
        <div>
          <h1 id="choose-city-title" ref={heading} tabIndex={-1}>选择一座城市</h1>
          <p className="muted">{forImport ? '选择照片要保存到的城市。' : '找一座城市，翻看已有影集或创建新的年份影集。'}</p>
        </div>
      </div>
      <form className="search-form" onSubmit={search}>
        <label className="sr-only" htmlFor="city-search">搜索城市</label>
        <input id="city-search" type="search" maxLength={80} placeholder="搜索城市或所属地区，例如 深圳"
          value={input} onChange={event => setInput(event.target.value)} />
        <button className="quiet-button" type="submit">搜索</button>
        {query && <button className="quiet-button" type="button" onClick={clearSearch}>返回省会列表</button>}
      </form>
      {!query && <p className="field-help">每个省级地区一个入口，展示省会、自治区首府及直辖市、港澳。其他城市可在上方搜索。</p>}
      <CitySearch key={query} query={query} forImport={forImport} />
      <p className="scope-note">城市搜索独立于地图服务。草湖市等待地图供应商映射，暂未开放。</p>
    </section>
    {!forImport && <SavedCityAlbums />}
  </main>
}

function cityDescription(city: City, isDefault: boolean) {
  if (isDefault && city.unit_kind === 'prefecture') return city.parent_name?.endsWith('自治区') ? '首府' : '省会'
  if (isDefault && city.unit_kind === 'taiwan-destination') return '省会'
  return {
    prefecture: '地级城市',
    municipality: '直辖市',
    'special-region': '特别行政区',
    'direct-admin-unit': '省直辖县级单位',
    'taiwan-destination': '台湾地区市县',
  }[city.unit_kind] ?? '已审核目的地'
}

function CitySearch({ query, forImport }: { query: string; forImport: boolean }) {
  const isDefault = !query
  const path = isDefault ? '/cities?view=province-centers&limit=100' : `/cities?q=${encodeURIComponent(query)}`
  const result = useResource<PageData<City>>(path)
  if (result.loading) return <p role="status">正在查找城市…</p>
  if (!result.data) return <LoadError error={result.error} retry={result.retry} />

  return <Paged initial={result.data} path={path}>{items => {
    const choices = forImport ? items.filter(city => city.can_create) : items
    if (!choices.length) {
      return <div className="empty-note" role="status">
        {isDefault ? '暂时没有可选的省会入口，请搜索城市或稍后重试。' : `当前开放的城市中没有“${query}”。试试城市全称或所属地区；待映射城市暂未开放。`}
      </div>
    }
    return <div className="city-grid">
      {choices.map(city => <Link className="city-card" key={city.id}
        to={`/cities/${city.id}${forImport ? '/import' : ''}`}
        state={forImport ? { importOrigin: '/add' } : undefined}>
        <span className="city-initial" aria-hidden="true">{city.name[0]}</span>
        <span>
          <strong>{city.name}</strong>
          <small>{city.parent_name ?? city.name} · {cityDescription(city, isDefault)}</small>
        </span>
        <span className="card-arrow" aria-hidden="true">↗</span>
      </Link>)}
    </div>
  }}</Paged>
}

function SavedCityAlbums() {
  const atlas = useResource<Atlas>('/me/atlas')
  useDataRefresh(atlas.retry)

  return <section className="journal-section" aria-labelledby="my-cities-title">
    <div className="section-heading">
      <h2 id="my-cities-title">我的城市相册</h2>
      {atlas.data && <span>{atlas.data.items.length} 本城市相册 · {atlas.data.album_count} 本年份影集 · {atlas.data.photo_count} 张照片</span>}
    </div>
    {atlas.loading ? <p role="status">正在读取相册…</p>
      : !atlas.data ? <LoadError error={atlas.error} retry={atlas.retry} />
      : atlas.data.items.length ? <div className="saved-cities">
        {atlas.data.items.map(item => <Link key={item.city.id} className="saved-city" to={`/cities/${item.city.id}`}>
          <strong>{item.city.name}</strong>
          <span>{item.album_count} 本年份影集 · {item.photo_count} 张照片</span>
          <small>{item.lit ? '已有旅行照片' : '暂无照片 · 尚未点亮'}{!item.city.can_create ? ' · 暂停新建' : ''}</small>
        </Link>)}
      </div> : <div className="empty-note">
        <strong>你的第一本手帐，还在等一个目的地。</strong>
        <p>选一座城市，就可以创建年份影集。</p>
      </div>}
  </section>
}
