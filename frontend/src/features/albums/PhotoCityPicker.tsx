import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router'
import { errorMessage } from '../../shared/api'
import { LoadError, Paged } from './PageResults'
import { useResource } from './pageHooks'
import type { Atlas, City, PageData } from './types'

type MoveCityChoice = { mode: 'move'; onSelect: (city: City) => void }
type PhotoCityChoice = { mode: 'import' } | MoveCityChoice
type CityChoice = { mode: 'browse' } | PhotoCityChoice

const provinceCentersPath = '/cities?view=province-centers&limit=100'
const previewSize = 3

export function CitySearchForm({ query, clearLabel, onSearch, focusSearch = false, placeholder = '搜索城市或所属地区，例如 深圳' }: {
  query: string; clearLabel: string; onSearch: (query: string) => void; focusSearch?: boolean; placeholder?: string
}) {
  const [input, setInput] = useState('')
  const id = useId()
  const field = useRef<HTMLInputElement>(null)
  useEffect(() => { if (focusSearch) field.current?.focus() }, [focusSearch])

  function search(event: FormEvent) {
    event.preventDefault()
    onSearch(input.trim())
  }

  function clearSearch() {
    setInput('')
    onSearch('')
    field.current?.focus()
  }

  return <form className="search-form" onSubmit={search}>
    <label className="sr-only" htmlFor={id}>搜索城市</label>
    <input id={id} ref={field} type="search" maxLength={80} placeholder={placeholder}
      value={input} onChange={event => setInput(event.target.value)} />
    <button className="quiet-button" type="submit">搜索</button>
    {query && <button className="quiet-button" type="button" onClick={clearSearch}>{clearLabel}</button>}
  </form>
}

function cityDescription(city: City, provinceCenter: boolean) {
  if (provinceCenter && city.unit_kind === 'prefecture') return city.parent_name?.endsWith('自治区') ? '首府' : '省会'
  if (provinceCenter && city.unit_kind === 'taiwan-destination') return '省会'
  return {
    prefecture: '地级城市',
    municipality: '直辖市',
    'special-region': '特别行政区',
    'direct-admin-unit': '省直辖县级单位',
    'taiwan-destination': '台湾地区市县',
  }[city.unit_kind] ?? '已审核目的地'
}

function CityChoiceCard({ city, choice, provinceCenter }: { city: City; choice: CityChoice; provinceCenter: boolean }) {
  const label = useId()
  const description = useId()
  const historical = choice.mode === 'move' && !city.can_create
  const content = <>
    <span className="city-initial" aria-hidden="true">{city.name[0]}</span>
    <span>
      <span id={label}>
        <strong>{city.name}</strong>
        <small>{city.parent_name ?? city.name} · {cityDescription(city, provinceCenter)}</small>
      </span>
      {historical && <small className="photo-city-hint" id={description}>暂停新建 · 可选已有年份</small>}
    </span>
    <span className="card-arrow" aria-hidden="true">↗</span>
  </>

  if (choice.mode === 'move') return <button className="city-card" type="button" aria-labelledby={label}
    aria-describedby={historical ? description : undefined} onClick={() => choice.onSelect(city)}>{content}</button>

  const importing = choice.mode === 'import'
  return <Link className="city-card" aria-labelledby={label} to={`/cities/${city.id}${importing ? '/import' : ''}`}
    state={importing ? { importOrigin: '/add' } : undefined}>{content}</Link>
}

function CityChoices({ cities, choice, provinceCenter = false }: {
  cities: City[]; choice: CityChoice; provinceCenter?: boolean
}) {
  return <div className="city-grid">
    {cities.map(city => <CityChoiceCard key={city.id} city={city} choice={choice} provinceCenter={provinceCenter} />)}
  </div>
}

function LimitedCityChoices({ cities, choice, provinceCenter = false, expandLabel, collapseLabel }: {
  cities: City[]; choice: PhotoCityChoice; provinceCenter?: boolean; expandLabel: string; collapseLabel: string
}) {
  const [expanded, setExpanded] = useState(false)
  const more = useId()

  return <>
    <CityChoices cities={cities.slice(0, previewSize)} choice={choice} provinceCenter={provinceCenter} />
    {cities.length > previewSize && <>
      <button className="quiet-button photo-city-more" type="button" aria-expanded={expanded} aria-controls={more}
        onClick={() => setExpanded(open => !open)}>{expanded ? collapseLabel : expandLabel}</button>
      <div id={more} hidden={!expanded}>
        {expanded && <CityChoices cities={cities.slice(previewSize)} choice={choice} provinceCenter={provinceCenter} />}
      </div>
    </>}
  </>
}

function CityLoadError({ message, error, retry, retryLabel }: {
  message: string; error: unknown; retry: () => void; retryLabel: string
}) {
  return <div className="load-error" role="alert">
    <p>{message} {errorMessage(error)}</p>
    <button className="quiet-button" type="button" onClick={retry}>{retryLabel}</button>
  </div>
}

export function CityCatalog({ query, choice, recommendedIds }: {
  query: string; choice: CityChoice; recommendedIds?: ReadonlySet<string>
}) {
  const browsing = choice.mode === 'browse'
  const provinceCenter = !query
  const path = provinceCenter ? provinceCentersPath : `/cities?q=${encodeURIComponent(query)}`
  const result = useResource<PageData<City>>(path)
  if (result.loading) return <p role="status">正在查找城市…</p>
  if (!result.data) return browsing ? <LoadError error={result.error} retry={result.retry} />
    : <CityLoadError message="城市目录读取失败。" error={result.error} retry={result.retry} retryLabel="重试查找城市" />

  return <Paged initial={result.data} path={path} moreLabel={browsing ? undefined : '加载更多城市'}>{items => {
    if (browsing) return items.length ? <CityChoices cities={items} choice={choice} provinceCenter={provinceCenter} />
      : <div className="empty-note" role="status">
        {provinceCenter ? '暂时没有可选的省会入口，请搜索城市或稍后重试。' : `当前开放的城市中没有“${query}”。试试城市全称或所属地区；待映射城市暂未开放。`}
      </div>

    const cities = items.filter(city => city.can_create && !recommendedIds?.has(city.id))
    if (!cities.length) return <div className="empty-note" role="status">
      {recommendedIds?.size ? '此处暂无其他城市，可查看上方的相册城市。'
        : query ? `当前可选城市中没有“${query}”。试试城市全称或所属地区。` : '暂时没有可选城市。'}
    </div>

    return provinceCenter ? <LimitedCityChoices cities={cities} choice={choice} provinceCenter
      expandLabel="显示全部省级入口" collapseLabel="收起省级入口" /> : <>
      <p className="sr-only" role="status">已列出 {cities.length} 个目录城市。</p>
      <CityChoices cities={cities} choice={choice} />
    </>
  }}</Paged>
}

export function PhotoCityPicker({ focusSearch, ...choice }: PhotoCityChoice & { focusSearch?: boolean }) {
  const [query, setQuery] = useState('')
  const atlas = useResource<Atlas>('/me/atlas')
  const savedHeading = useId()
  const catalogHeading = useId()
  const GroupHeading = choice.mode === 'import' ? 'h2' : 'h3'
  const term = query.toLowerCase()
  const saved = atlas.data?.items.map(item => item.city).filter(city =>
    (choice.mode === 'move' || city.can_create) &&
    (city.name.toLowerCase().includes(term) || city.parent_name?.toLowerCase().includes(term)),
  ) ?? []
  const recommendedIds = new Set(saved.map(city => city.id))

  return <div className="photo-city-picker">
    <CitySearchForm query={query} clearLabel="清除搜索" onSearch={setQuery} focusSearch={focusSearch}
      placeholder="城市名或所属地区" />
    {(atlas.loading || !atlas.data || saved.length > 0) && <section aria-labelledby={savedHeading}>
      <GroupHeading className="photo-city-heading" id={savedHeading}>我的城市相册</GroupHeading>
      {atlas.loading ? <p role="status">正在读取我的城市…</p>
        : !atlas.data ? <CityLoadError message="我的城市相册读取失败。" error={atlas.error}
          retry={atlas.retry} retryLabel="重试读取我的城市" />
        : <LimitedCityChoices key={query} cities={saved} choice={choice}
          expandLabel="显示更多我的城市" collapseLabel="收起我的城市" />}
    </section>}
    <section aria-labelledby={catalogHeading}>
      <GroupHeading className="photo-city-heading" id={catalogHeading}>{query ? '搜索结果' : '省级入口'}</GroupHeading>
      {!query && <p className="field-help">也可搜索全国城市。</p>}
      <CityCatalog key={query} query={query} choice={choice} recommendedIds={recommendedIds} />
    </section>
  </div>
}
