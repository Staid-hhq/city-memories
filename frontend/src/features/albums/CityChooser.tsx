import { useState } from 'react'
import { Link } from 'react-router'
import { LoadError } from './PageResults'
import { CityCatalog, CitySearchForm, PhotoCityPicker } from './PhotoCityPicker'
import { useDataRefresh, useEntryHeading, useResource } from './pageHooks'
import type { Atlas } from './types'

export function CityChooser({ forImport = false }: { forImport?: boolean }) {
  const heading = useEntryHeading()
  const [query, setQuery] = useState('')

  return <main className="journal-main city-chooser">
    <Link className="back-link" to="/">← 返回首页</Link>
    <section className="journal-section" aria-labelledby="choose-city-title">
      <div className="page-heading">
        <div>
          <h1 id="choose-city-title" ref={heading} tabIndex={-1}>选择一座城市</h1>
          <p className="muted">{forImport ? '选择照片要保存到的城市。' : '找一座城市，翻看已有影集或创建新的年份影集。'}</p>
        </div>
      </div>
      {forImport ? <PhotoCityPicker mode="import" /> : <>
        <CitySearchForm query={query} clearLabel="返回省会列表" onSearch={setQuery} />
        {!query && <p className="field-help">每个省级地区一个入口，展示省会、自治区首府及直辖市、港澳。其他城市可在上方搜索。</p>}
        <CityCatalog key={query} query={query} choice={{ mode: 'browse' }} />
        <p className="scope-note">城市搜索独立于地图服务。草湖市等待地图供应商映射，暂未开放。</p>
      </>}
    </section>
    {!forImport && <SavedCityAlbums />}
  </main>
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
