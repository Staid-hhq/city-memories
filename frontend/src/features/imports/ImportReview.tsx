import { useState } from 'react'
import { OperationFeedback } from '../../shared/OperationFeedback'
import { draftYear, photoTypes, prepare, validYear, yearLabel } from './importQueue'
import type { Draft } from './importQueue'

type Props = {
  cityName: string
  fixedYear?: number | null
  draft: Draft[]
  onChange: (rows: Draft[]) => void
  onStart: (mode: 'save' | 'stage') => void
}

const pageSize = 50

function invalidFile(file: File) {
  return !file.size || file.size > 50 * 1024 * 1024 || !file.name || file.name.length > 255 ||
    [...file.name].some((char) => char.charCodeAt(0) < 32 || '/\\:'.includes(char))
}

export function ImportReview({ cityName, fixedYear, draft, onChange, onStart }: Props) {
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')
  const [page, setPage] = useState(0)
  const [allYear, setAllYear] = useState('')

  function choose(files: File[]) {
    if (!files.length) return
    if (files.some(invalidFile)) {
      setError('选择中有空文件、超过 50 MiB 的文件或不合法文件名。' + (draft.length ? '原清单已保留。' : '') + '请修正后重新选择。')
      return
    }
    setError('')
    setPage(0)
    setAllYear('')
    onChange(prepare(files, fixedYear))
  }

  function remove(index: number) {
    const remaining = draft.filter((_, position) => position !== index)
    if (page && remaining.length === page * pageSize) setPage(page - 1)
    setError('')
    onChange(remaining)
  }

  function edit(index: number, year: string) {
    onChange(draft.map((row, position) => position === index ? { ...row, year } : row))
  }

  function move(index: number, step: number) {
    const next = [...draft]
    const target = index + step
    next[index] = draft[target]
    next[target] = draft[index]
    setPage(Math.floor(target / pageSize))
    onChange(next)
  }

  const missing = draft.filter((row) => !validYear(row.year)).length
  const numbered = draft.filter((row) => row.numbering)
  const conflict = fixedYear !== undefined && numbered.some((row) => row.numbering!.year !== fixedYear)
  const duplicates = new Set(numbered.map((row) => `${row.year}-${row.numbering!.order}`)).size !== numbered.length
  const years = new Set(draft.map((row) => draftYear(row.year)))
  const city = cityName.length > 2 ? cityName.replace(/市$/, '') : cityName
  const destination = years.size === 1 ? [...years][0] ?? '未标年份' : `${years.size} 个影集`
  const saveLabel = `保存 ${draft.length} 张到${city}` + (missing ? '' : ` · ${destination}`)
  const start = page * pageSize

  return <>
    <div className="file-picker import-dropzone" data-dragging={dragging || undefined} data-review={draft.length > 0 || undefined}
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes('Files')) return
        event.preventDefault()
        event.dataTransfer.dropEffect = 'copy'
        setDragging(true)
      }}
      onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false) }}
      onDrop={(event) => {
        event.preventDefault()
        setDragging(false)
        choose(Array.from(event.dataTransfer.files))
      }}>
      {draft.length > 0 && <h2>核对 {draft.length} 张照片</h2>}
      <label className="review-picker" htmlFor="batch-files">
        选择照片
        <input id="batch-files" type="file" multiple accept={photoTypes} aria-describedby="batch-selection-help"
          onChange={(event) => {
            choose(Array.from(event.currentTarget.files ?? []))
            event.currentTarget.value = ''
          }} />
      </label>
      <p className="field-help" id="batch-selection-help">{draft.length
        ? '重新选择或拖入照片会替换当前清单。'
        : '支持拖入照片，也可按 Ctrl 多选、Shift 连选或 Ctrl+A 全选。'}</p>
      {error && <OperationFeedback tone="error" title="请检查新选的文件"><p>{error}</p></OperationFeedback>}
    </div>
    {draft.length > 0 && <>
      {conflict && <p className="import-warning">文件名年份与当前影集不同，保存时仍全部加入 {yearLabel(fixedYear)}。</p>}
      {duplicates && <p className="import-warning">发现重复编号，照片会分别保留。可以调整下方顺序。</p>}
      {fixedYear === undefined && draft.length > 1 && <div className="batch-year-tools">
        <label>统一指定年份 <input aria-label="统一指定年份" inputMode="numeric" maxLength={4} value={allYear} onChange={(event) => setAllYear(event.target.value)} /></label>
        <button className="quiet-button" disabled={!validYear(allYear) || allYear === 'unmarked'}
          onClick={() => onChange(draft.map((row) => ({ ...row, year: allYear })))}>应用到全部</button>
        {draft.some((row) => !row.year) && <button className="quiet-button"
          onClick={() => onChange(draft.map((row) => row.year ? row : { ...row, year: 'unmarked' }))}>未识别项设为未标年份</button>}
      </div>}
      <div className="queue-table-wrap" role="region" aria-label="待确认原图列表">
        <table className="queue-table">
          <thead><tr><th>顺序</th><th>原文件</th><th>归属年份</th><th>调整</th></tr></thead>
          <tbody>{draft.slice(start, start + pageSize).map((row, offset) => {
            const index = start + offset
            const position = index + 1
            return <tr key={row.id}>
              <td className="review-position">{position}</td>
              <td className="review-name"><strong>{row.file.name}</strong>
                <small>{(row.file.size / 1024).toFixed(1)} KiB{row.numbering && ` · 识别编号 ${row.numbering.order}`}</small>
              </td>
              <td className="review-year">{fixedYear !== undefined ? yearLabel(fixedYear) : <>
                <label><span>年份</span><input aria-label={`第 ${position} 项年份`} inputMode="numeric" maxLength={4} placeholder="待指定"
                  disabled={row.year === 'unmarked'} value={row.year === 'unmarked' ? '' : row.year}
                  onChange={(event) => edit(index, event.target.value)} /></label>
                <label className="checkbox-label"><input type="checkbox" checked={row.year === 'unmarked'}
                  onChange={(event) => edit(index, event.target.checked ? 'unmarked' : '')} />未标年份</label>
              </>}</td>
              <td className="review-adjust"><div className="queue-row-actions">
                <button className="quiet-button" aria-label={`上移第 ${position} 项`} disabled={index === 0} onClick={() => move(index, -1)}>↑</button>
                <button className="quiet-button" aria-label={`下移第 ${position} 项`} disabled={position === draft.length} onClick={() => move(index, 1)}>↓</button>
                <button className="quiet-button" aria-label={`移除第 ${position} 项`} onClick={() => remove(index)}>移除</button>
              </div></td>
            </tr>
          })}</tbody>
        </table>
      </div>
      {draft.length > pageSize && <div className="upload-actions">
        <button className="quiet-button" disabled={!page} onClick={() => setPage(page - 1)}>上一页</button>
        <span>{page + 1} / {Math.ceil(draft.length / pageSize)}</span>
        <button className="quiet-button" disabled={start + pageSize >= draft.length} onClick={() => setPage(page + 1)}>下一页</button>
      </div>}
      <div className="review-save">
        {missing > 0 && <p className="field-help">还有 {missing} 张需填写年份（1–9999）或选「未标年份」。</p>}
        <button className="primary-button" disabled={missing > 0} onClick={() => onStart('save')}>{saveLabel}</button>
      </div>
      <details className="import-help">
        <summary>分步导入</summary>
        <p className="scope-note">先上传并校验原图，再逐批决定保存或取消。</p>
        <button className="quiet-button" disabled={missing > 0} onClick={() => onStart('stage')}>仅上传，稍后保存</button>
      </details>
    </>}
    <details className="import-help">
      <summary>照片格式与文件名规则</summary>
      <p className="scope-note">支持 JPEG、PNG、静态 WebP，单张最多 50 MiB、8000 万像素。保留原图，每批最多 400 张，超出后自动拆批。</p>
      <p className="scope-note">24-1.jpg 表示 2024 年第 1 张。两位年份按 2000–2099 识别。全部有编号时按数字排序，否则保留选择顺序。重名和相同编号的照片分别保留。</p>
    </details>
  </>
}
