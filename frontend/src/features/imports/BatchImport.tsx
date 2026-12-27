import { useEffect, useRef, useState } from 'react'
import type { Ref } from 'react'
import { Link, useBlocker, useLocation, useSearchParams } from 'react-router'
import { api, ApiError, errorMessage, isAbort, uploadFile } from '../../shared/api'
import { OperationFeedback } from '../../shared/OperationFeedback'
import { ImportReview } from './ImportReview'
import { applyBatch, canCommit, photoTypes, planJobs, yearLabel } from './importQueue'
import type { Draft, ImportBatch, ImportItem, ImportReceipt, Job, QueueBatch } from './importQueue'

export type ImportLogout = { prompt: Ref<HTMLDialogElement>; confirm: () => void }
type Props = { cityId: string; cityName: string; albumId?: string; year?: number | null; logout: ImportLogout }
const stateLabels: Record<string, string> = { pending: '等待上传', receiving: '服务端接收中，请查询状态', staged: '已传输，待保存', committed: '已加入影集', failed: '失败，可重试', discarded: '已废弃' }

function needsUpload(job: Job) {
  return !job.canceled && (!job.batch || job.batch.state === 'open') &&
    job.entries.some((entry) => !['staged', 'committed', 'discarded'].includes(entry.item?.state ?? 'pending'))
}

export function BatchImport({ cityId, cityName, albumId, year, logout }: Props) {
  const location = useLocation()
  const [search, setSearch] = useSearchParams()
  const [initialQueue] = useState(search.get('queue'))
  const queueId = useRef(initialQueue ?? crypto.randomUUID())
  const jobsRef = useRef<Job[]>([])
  const [jobs, setJobs] = useState<Job[]>([])
  const [draft, setDraft] = useState<Draft[]>([])
  const [locked, setLocked] = useState(initialQueue !== null)
  const [busy, setBusy] = useState<string | null>(initialQueue !== null ? '恢复队列' : null)
  const [lookupAttempt, setLookupAttempt] = useState(initialQueue === null ? 0 : 1)
  const [lookupState, setLookupState] = useState<'unread' | 'found' | 'empty' | 'failed' | 'invalid'>('unread')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const active = useRef<AbortController | null>(null)
  const alive = useRef(true)
  const keepEditing = useRef<HTMLButtonElement>(null)
  const previousFocus = useRef<HTMLElement | null>(null)
  const hasLocalFiles = draft.length > 0 || jobs.some((job) =>
    !job.canceled && (!job.batch || job.batch.state === 'open') && job.entries.some((entry) => entry.file))
  const draftWarning = locked
    ? '离开后，未登记的文件需重新整理，未传完的原图需重新选择。已登记的批次可以从当前队列地址恢复。'
    : '离开后，这次选择的照片、年份和顺序都需要重新整理。'
  const blocker = useBlocker(({ currentLocation, nextLocation }) =>
    hasLocalFiles && currentLocation.pathname !== nextLocation.pathname)
  const publish = () => { if (alive.current) setJobs([...jobsRef.current]) }

  useEffect(() => {
    alive.current = true
    return () => { alive.current = false; active.current?.abort() }
  }, [])
  useEffect(() => {
    if (!hasLocalFiles) return
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault() }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [hasLocalFiles])

  useEffect(() => {
    if (blocker.state !== 'blocked') return
    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    keepEditing.current?.focus()
  }, [blocker.state])

  useEffect(() => {
    if (!lookupAttempt) return
    const controller = new AbortController()
    active.current = controller
    void readQueue(queueId.current, controller.signal, cityId, albumId).then((batches) => {
      if (controller.signal.aborted) return
      const existing = jobsRef.current
      if (!batches.length) {
        setLookupState('empty')
        let guidance = '如需导入，请开始新队列并重新选择原图。'
        if (existing.some((job) => !job.batch && !job.canceled)) guidance = '本页已确认的队列仍保留，可继续上传。'
        else if (existing.length) guidance = '本页已有的队列状态仍保留，请核对账号和队列地址后再次查询。'
        setNotice('没有找到本账号已登记的批次。' + guidance)
        return
      }
      const restoring = existing.length === 0
      const byIndex = new Map(existing.map((job) => [job.index, job]))
      for (const batch of batches) {
        const job = byIndex.get(batch.queue_index)
        if (job) {
          applyBatch(job, batch); job.error = undefined
          if (job.review) { job.commit = undefined; job.review = false }
        } else existing.push(restoredJob(batch))
      }
      existing.sort((a, b) => a.index - b.index)
      setJobs([...existing])
      setLookupState('found')
      const itemCount = batches.reduce((count, batch) => count + batch.items.length, 0)
      const summary = `${restoring ? '已恢复' : '已核对'} ${batches.length} 个已登记批次，共 ${itemCount} 项。`
      let guidance = '接收中的项可稍后查询，未传完的原图可在对应行重选。'
      if (restoring) guidance = '刷新前未登记的文件需另开队列重选，未传完的原图可在对应行重选。'
      else if (existing.some((job) => !job.batch && !job.canceled)) guidance = '本页未登记的批次仍保留，可继续上传。'
      setNotice(summary + guidance)
    }).catch((reason: unknown) => {
      if (controller.signal.aborted || isAbort(reason)) return
      const invalid = reason instanceof ApiError && ['INVALID_QUEUE', 'WRONG_QUEUE'].includes(reason.code)
      setLookupState(invalid ? 'invalid' : 'failed')
      setError(invalid ? errorMessage(reason) : '队列读取失败，尚未确认服务端登记情况。' + errorMessage(reason))
    })
      .finally(() => { if (!controller.signal.aborted) setBusy(null) })
    return () => controller.abort()
  }, [lookupAttempt, cityId, albumId])

  async function run(label: string, task: (signal: AbortSignal) => Promise<void>) {
    if (active.current && busy) return
    const controller = new AbortController()
    active.current = controller
    setBusy(label); setError(''); setNotice('')
    try { await task(controller.signal) }
    catch (reason) { if (!isAbort(reason)) setError(errorMessage(reason)) }
    finally {
      if (alive.current && active.current === controller) {
        for (const job of jobsRef.current) for (const entry of job.entries) entry.activity = undefined
        setBusy(null); publish()
        if (controller.signal.aborted) setNotice('传输已停止，暂存不等于保存。请查询状态后重试或取消批次；已保存照片不受影响。')
      }
    }
  }

  function updateDraft(rows: Draft[]) {
    if (!draft.length && rows.length) updateQueueAddress(queueId.current)
    if (!rows.length) updateQueueAddress(null)
    setDraft(rows)
  }
  function updateQueueAddress(id: string | null) {
    const next = new URLSearchParams(search)
    if (id) next.set('queue', id)
    else next.delete('queue')
    setSearch(next, { replace: true, state: location.state })
  }
  function startImport(mode: 'save' | 'stage') {
    if (jobsRef.current.length || !draft.length) return
    jobsRef.current = planJobs(draft, albumId)
    publish()
    setLocked(true)
    setDraft([])
    uploadAll(mode)
  }

  async function ensureBatch(job: Job, signal: AbortSignal) {
    if (job.batch) return
    if (jobsRef.current.some((earlier) => earlier.index < job.index && earlier.year === job.year && !earlier.batch && !earlier.canceled)) throw new ApiError(409, 'PREVIOUS_BATCH_PENDING', '请先创建或取消同影集前批，避免刷新后遗漏顺序')
    for (const entry of job.entries) {
      signal.throwIfAborted()
      if (entry.metadata) continue
      if (!entry.file) throw new ApiError(422, 'FILE_REQUIRED', '请重新选择未上传的原文件')
      entry.activity = '正在计算内容校验值'; publish()
      const digest = await crypto.subtle.digest('SHA-256', await entry.file.arrayBuffer())
      signal.throwIfAborted()
      entry.metadata = { original_filename: entry.name, byte_size: entry.size,
        sha256: [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('') }
      entry.activity = undefined
    }
    if (!job.albumId) {
      const album = await api<{ id: string }>(`/cities/${cityId}/albums`, {
        method: 'POST', signal, body: JSON.stringify({ year: job.year }),
      })
      job.albumId = album.id
    }
    job.createAttempted = true
    const batch = await api<ImportBatch>(`/albums/${job.albumId}/imports`, {
      method: 'POST', signal, headers: { 'Idempotency-Key': `${queueId.current}_${String(job.index).padStart(6, '0')}` },
      body: JSON.stringify({ items: job.entries.map((entry) => entry.metadata) }),
    })
    applyBatch(job, batch); publish()
  }
  async function uploadJob(job: Job, signal: AbortSignal, only?: number) {
    job.error = undefined
    await ensureBatch(job, signal)
    if (job.batch!.state !== 'open') return
    const pending = job.entries.map((entry, index) => ({ entry, index })).filter(({ entry, index }) =>
      (only === undefined || only === index) && !['staged', 'committed', 'discarded'].includes(entry.item?.state ?? 'pending'))
    let cursor = 0
    const worker = async () => {
      while (cursor < pending.length) {
        signal.throwIfAborted()
        const { entry } = pending[cursor++]
        if (!entry.file) { entry.error = '请在本行重新选择同一原文件'; publish(); continue }
        entry.error = undefined; entry.progress = 0; entry.activity = '正在传输'; publish()
        try {
          const item = await uploadFile<ImportItem>(`/imports/${job.batch!.id}/items/${entry.item!.id}/content`, entry.file, signal, (percent) => {
            entry.progress = percent; entry.activity = percent === 100 ? '已发送，服务端校验中' : '正在传输'; publish()
          })
          entry.item = item
          job.batch!.items[item.item_index] = item
          entry.progress = 100; entry.file = undefined
        } catch (reason) {
          if (isAbort(reason)) throw reason
          entry.error = errorMessage(reason)
        } finally { entry.activity = undefined; publish() }
      }
    }
    // Wait for both workers to settle before unlocking controls after a stop.
    const results = await Promise.allSettled([worker(), worker()])
    signal.throwIfAborted()
    for (const result of results) if (result.status === 'rejected') throw result.reason
  }
  function uploadAll(mode: 'save' | 'stage') {
    void run('上传队列', async (signal) => {
      const blockedYears = new Set<number | null>()
      for (const job of jobsRef.current) {
        signal.throwIfAborted()
        if (!needsUpload(job)) continue
        if (blockedYears.has(job.year)) { job.error = '同影集前批创建未确认，请先重试或取消前批'; continue }
        try { await uploadJob(job, signal) }
        catch (reason) {
          if (isAbort(reason)) throw reason
          job.error = errorMessage(reason); if (!job.batch) blockedYears.add(job.year)
        }
        publish()
      }
      signal.throwIfAborted()
      if (mode === 'stage') {
        setNotice('本轮上传已结束。请逐批检查结果并保存；失败项可重试，部分保存需要你明确选择。')
        return
      }

      // Only the original save action can advance directly from upload to commit.
      // A retry or a restored queue always leaves the final decision to the user.
      const queue = jobsRef.current
      const allStaged = queue.every((job) => !job.error && job.batch?.state === 'open' &&
        job.entries.every((entry) => entry.item?.state === 'staged' && !entry.error))
      if (!allStaged) {
        setNotice('有照片未通过校验或未传完。请重试后逐批保存，也可以只保存已通过的照片。')
        return
      }
      setBusy('保存到影集')
      for (const job of queue) {
        signal.throwIfAborted()
        if (!canCommit(job, queue)) break
        await commitJob(job, false, signal)
        publish()
        if (job.error) {
          setNotice(`第 ${job.index + 1} 批的保存结果需要核对。请查询队列状态，再处理尚未保存的批次。`)
          break
        }
      }
    })
  }
  function query() {
    if (busy) return
    setBusy('查询队列状态'); setError(''); setNotice('')
    setLookupAttempt((attempt) => attempt + 1)
  }
  async function commitJob(job: Job, partial: boolean, signal: AbortSignal) {
    try {
      const payload = job.commit ?? { expected_album_revision: job.batch!.album_revision, allow_partial: partial }
      job.commit = payload; job.error = undefined
      const result = await api<ImportReceipt>(`/imports/${job.batch!.id}/commit`, { method: 'POST', signal, body: JSON.stringify(payload) })
      job.batch!.state = 'committed'; job.batch!.result = result; job.batch!.album_revision = result.album_revision
      for (const entry of job.entries) {
        if (entry.item) entry.item.state = result.failed_item_ids.includes(entry.item.id) ? 'discarded' : 'committed'
        entry.file = undefined; entry.error = undefined
      }
      // Only our own sequential commit advances subsequent batches locally.
      for (const next of jobsRef.current) if (next.index > job.index && next.albumId === job.albumId && next.batch && !next.commit) next.batch.album_revision = result.album_revision
    } catch (reason) {
      if (isAbort(reason)) throw reason
      job.error = errorMessage(reason) + ' 未确认保存结果时请查询或用相同参数重试，不会重复添加。'
      job.review = reason instanceof ApiError && reason.code === 'ALBUM_CHANGED'
    }
  }
  function save(job: Job, partial: boolean) {
    void run('保存到影集', (signal) => commitJob(job, partial, signal))
  }
  function cancel(job: Job) {
    void run('取消本批', async (signal) => {
      try {
        // Resolve a possibly lost creation response using exactly the same key
        // before canceling; never claim a network-ambiguous create was canceled.
        if (!job.batch && job.createAttempted) await ensureBatch(job, signal)
        if (job.batch) {
          await api<void>(`/imports/${job.batch.id}`, { method: 'DELETE', signal })
          job.batch.state = 'canceled'
        }
        job.canceled = true; job.error = undefined
        for (const entry of job.entries) { entry.file = undefined; entry.activity = undefined; entry.error = undefined; if (entry.item) entry.item.state = 'discarded' }
      } catch (reason) {
        if (isAbort(reason)) throw reason
        job.error = '取消尚未确认，请查询状态。' + errorMessage(reason)
      }
    })
  }
  function reselect(job: Job, index: number, file?: File) {
    const entry = job.entries[index]
    if (!file) return
    if (file.name !== entry.name || file.size !== entry.size) { entry.file = undefined; entry.error = '请选择本行同名、同大小的原文件；服务端还会核对内容'; publish(); return }
    entry.file = file; entry.error = undefined; publish()
  }
  function reselectMany(files: File[]) {
    const entries = jobsRef.current.filter((job) => !job.canceled && (!job.batch || job.batch.state === 'open')).flatMap((job) => job.entries)
      .filter((entry) => !['staged', 'committed', 'discarded'].includes(entry.item?.state ?? ''))
    let matched = 0
    for (const file of files) {
      const candidates = entries.filter((entry) => entry.name === file.name && entry.size === file.size)
      if (candidates.length !== 1 || files.filter((other) => other.name === file.name && other.size === file.size).length !== 1) continue
      candidates[0].file = file; candidates[0].error = undefined; matched++
    }
    publish(); setNotice(`已匹配 ${matched} 个文件；同名同大小存在歧义时请逐行选择，其余不匹配文件未加入。服务端仍会核对内容。`)
  }
  function reset() {
    jobsRef.current = []; publish(); setLocked(false); setDraft([]); setError(''); setNotice('')
    setLookupAttempt(0); setLookupState('unread')
    queueId.current = crypto.randomUUID()
    updateQueueAddress(null)
  }

  const done = jobs.length > 0 && jobs.every((job) => job.canceled || ['committed', 'canceled'].includes(job.batch?.state ?? ''))
  const showUploadRetry = !busy && jobs.some(needsUpload)
  const total = jobs.reduce((count, job) => count + job.entries.length, 0)
  const saved = jobs.reduce((count, job) => count + (job.batch?.result?.photo_ids.length ?? 0), 0)
  return <section className="batch-import" aria-labelledby="batch-title">
    <div className="page-heading import-heading"><div><h1 id="batch-title">添加照片</h1>
      <p className="muted">保存到：{cityName}{albumId ? ` / ${yearLabel(year ?? null)}` : ' · 按核对后的年份分组'}</p></div><span className="chapter-mark">选照片 → 核对城市和年份 → 保存到影集</span></div>
    {/* During a transfer, logout must still cancel requests immediately. */}
    {hasLocalFiles && !busy && <dialog className="note-leave draft-logout" ref={logout.prompt}
      aria-labelledby="draft-logout-title" aria-describedby="draft-logout-warning">
      <strong id="draft-logout-title">还有未保存的导入草稿，要退出登录吗？</strong>
      <p id="draft-logout-warning">{draftWarning}</p>
      <form method="dialog" className="upload-actions">
        <button className="primary-button" type="submit">继续整理</button>
        <button className="quiet-button" type="button" onClick={logout.confirm}>放弃草稿并退出</button>
      </form>
    </dialog>}
    {blocker.state === 'blocked' && <div className="note-leave" role="alert">
      <strong>要离开添加照片吗？</strong>
      <p>{draftWarning}</p>
      <div className="upload-actions"><button ref={keepEditing} className="primary-button" onClick={() => { blocker.reset(); previousFocus.current?.focus() }}>继续整理</button>
        <button className="quiet-button" onClick={() => blocker.proceed()}>放弃草稿</button></div>
    </div>}
    {!locked ? <ImportReview cityName={cityName} fixedYear={albumId ? year ?? null : undefined}
      draft={draft} onChange={updateDraft} onStart={startImport} /> : <>
      {jobs.length > 0 && <div className="queue-summary"><strong>共 {total} 项 · 已保存 {saved} 项</strong>{!done && <span>通过校验后，以各批保存结果为准。</span>}</div>}
      <div className="upload-actions">
        {showUploadRetry && <button className="primary-button" onClick={() => uploadAll('stage')}>上传队列 / 重试未完成项</button>}
        {lookupState !== 'invalid' && <button className="quiet-button" disabled={!!busy} onClick={query}>{lookupState === 'failed' ? '重试查询队列状态' : '查询队列状态'}{jobs.some((job) => job.review) ? ' / 重新核对影集' : ''}</button>}
        {(busy === '上传队列' || busy === '重试单项') && <button className="quiet-button" onClick={() => active.current?.abort()}>停止传输</button>}
        {(done || (lookupState === 'empty' && !jobs.length)) && <button className="quiet-button" disabled={!!busy} onClick={reset}>开始新队列</button>}
      </div>
      {busy && <OperationFeedback tone="progress" title={`正在${busy}…`} />}
      {error && <OperationFeedback tone="error" title="队列操作需要处理"><p>{error}</p></OperationFeedback>}
      {notice && !busy && !error && <OperationFeedback tone={notice.startsWith('传输已停止') || jobs.some((job) => job.error || job.entries.some((entry) => entry.error)) ? 'warning' : 'info'} title="队列提示"><p>{notice}</p></OperationFeedback>}
      {showUploadRetry && <div className="file-picker"><label htmlFor="reselect-files">重新选择未完成原图（可多选）</label><input id="reselect-files" type="file" multiple accept={photoTypes} onChange={(event) => reselectMany(Array.from(event.target.files ?? []))} /></div>}
      {jobs.map((job) => {
        const staged = job.entries.filter((entry) => entry.item?.state === 'staged').length
        const receiving = job.entries.some((entry) => entry.item?.state === 'receiving')
        const receipt = job.batch?.result
        const closed = job.canceled || ['committed', 'canceled', 'expired'].includes(job.batch?.state ?? '')
        const ready = canCommit(job, jobs) && !busy && !receiving && staged > 0
        return <article className="import-job" key={job.index} data-job-index={job.index}>
          <div className="section-heading"><h2>{yearLabel(job.year)} · 第 {job.index + 1} 批</h2><span>{job.entries.length} 项 · {staged} 项待保存{receipt ? ` · 已保存 ${receipt.photo_ids.length} 项` : ''}</span></div>
          {job.albumId && <Link to={`/albums/${job.albumId}`} state={location.state}>查看这个影集 ↗</Link>}
          {job.batch && !receipt && !job.canceled && <p className="scope-note">{job.batch.state === 'expired' ? '本批已过期，不能继续上传或保存，可取消并清理暂存。' : `暂存截止：${new Date(job.batch.expires_at).toLocaleString()}`}</p>}
          <details open={job.entries.length <= 10}><summary>逐文件状态（{job.entries.length} 项）</summary>
            <ol className="upload-list">{job.entries.map((entry, index) => <li key={index}>
              <div><strong>{index + 1}. {entry.name}</strong><small>{entry.activity ?? stateLabels[entry.item?.state ?? 'pending']}{entry.item?.failure_code ? ` · ${entry.item.failure_code}` : ''}</small>
                {entry.activity && <><progress max={100} value={entry.progress} aria-label={`${entry.name} 传输进度`} /><small>{entry.progress}% · 100% 后仍需服务端校验</small></>}
                {entry.error && <OperationFeedback tone="error" title="这张原图需要处理"><p>{entry.error}</p></OperationFeedback>}
              </div>
              {!busy && !closed && !['staged', 'committed'].includes(entry.item?.state ?? '') && <div className="entry-retry">
                <input type="file" accept={photoTypes} disabled={!!busy} aria-label={`第 ${job.index + 1} 批第 ${index + 1} 项重选原图`} onChange={(event) => reselect(job, index, event.target.files?.[0])} />
                <button className="quiet-button" disabled={!!busy || !entry.file} onClick={() => void run('重试单项', async (signal) => { try { await uploadJob(job, signal, index) } catch (reason) { if (isAbort(reason)) throw reason; job.error = errorMessage(reason) } })}>重试此项</button>
              </div>}
            </li>)}</ol>
          </details>
          {job.error && <OperationFeedback tone="error" title={job.commit ? '本批保存结果尚未确认' : '本批操作需要处理'}><p>{job.error}</p></OperationFeedback>}
          {receipt && <OperationFeedback tone={receipt.failed_item_ids.length > 0 ? 'warning' : 'success'} title={receipt.failed_item_ids.length > 0 ? '本批已部分保存' : '本批已保存'}>
            <p>已加入影集 {receipt.photo_ids.length} 项。</p><p>保存位置：{cityName} / {yearLabel(job.year)}。原图已独立保存，其他批次的失败不影响本批结果。</p>
            {receipt.failed_item_ids.length > 0 && <p>另有 {receipt.failed_item_ids.length} 项未保存且已废弃；可开始新队列重新导入，追加在末尾。</p>}
          </OperationFeedback>}
          {!receipt && !closed && !job.error && !busy && staged > 0 && <OperationFeedback tone={staged < job.entries.length ? 'warning' : 'info'} title="本批等待保存">
            <p>{staged} 项原图已通过校验，尚未加入影集。请核对 {cityName} / {yearLabel(job.year)} 后选择下方保存操作。</p>
          </OperationFeedback>}
          {!busy && !closed && <div className="upload-actions">
            <button className="primary-button" disabled={!ready || (!job.commit && staged !== job.entries.length)} onClick={() => save(job, false)}>{job.commit ? '重试本批保存（相同参数）' : '保存本批全部照片'}</button>
            {staged > 0 && staged < job.entries.length && !job.commit && <button className="quiet-button" disabled={!ready} onClick={() => save(job, true)}>先保存成功项（{staged} 项），放弃其余项</button>}
            {!canCommit(job, jobs) && job.batch && <span className="scope-note">请先完成同影集前批，或查询重新核对。</span>}
          </div>}
          {!busy && !receipt && !job.canceled && job.batch?.state !== 'canceled' && <button className="quiet-button cancel-batch" onClick={() => cancel(job)}>取消本批{job.batch?.state === 'expired' ? '并清理' : ''}</button>}
          {job.canceled || job.batch?.state === 'canceled' ? <OperationFeedback title="本批导入已取消"><p>本批已取消。</p><p>未加入影集的暂存副本已请求清理；源文件和已保存照片不受影响。</p></OperationFeedback> : null}
        </article>
      })}
    </>}
    <details className="import-help"><summary>离开或刷新后，如何继续上传？</summary><p className="scope-note">保留当前页面地址，可重新打开并查询已经登记的导入。尚未登记或传完的原图需要重新选择；重新选择后会从头传输。上传可停止或取消，保存结果不明时先查询状态，避免另开一次导入造成重复。</p></details>
  </section>
}

function restoredJob(batch: QueueBatch): Job {
  const job: Job = { index: batch.queue_index, year: batch.year, albumId: batch.album_id, entries: batch.items.map((item) => ({ name: item.original_filename, size: item.byte_size, progress: 0 })) }
  applyBatch(job, batch)
  return job
}

async function readQueue(id: string, signal: AbortSignal, cityId: string, albumId?: string) {
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)) throw new ApiError(422, 'INVALID_QUEUE', '队列标识无效，请返回正确入口')
  const batches: QueueBatch[] = []
  let after: number | null = -1
  while (after !== null) {
    const result: { items: QueueBatch[]; next_index: number | null } = await api(`/imports/queue/${id}?after=${after}`, { signal })
    if (result.items.some((batch) => batch.city_id !== cityId || (albumId && batch.album_id !== albumId))) throw new ApiError(409, 'WRONG_QUEUE', '该队列不属于本入口，请返回原城市或影集')
    batches.push(...result.items)
    after = result.next_index
  }
  return batches
}
