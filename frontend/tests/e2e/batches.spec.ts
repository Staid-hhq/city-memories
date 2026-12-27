import { expect, test } from '@playwright/test'
import type { Dialog, Page } from '@playwright/test'
import { canCommit, filenameNumbering, planJobs, prepare } from '../../src/features/imports/importQueue'
import type { Job } from '../../src/features/imports/importQueue'

const city = 'a03b8f10-06dd-4b56-aef1-33cfc3696301'
// Generated 32x24 solid-color PNG, verified by Pillow; no private photo.
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAACAAAAAYCAIAAAAUMWhjAAAANElEQVR4nGOUr9nFQEvARFPTGUYtIAKMxgFBMBpEBMFoEBEEo0FEEIwGEUEwGkQEAc2DCAD9vwGFvVB69QAAAABJRU5ErkJggg==', 'base64')
const photo = (name: string, buffer = png) => ({ name, mimeType: 'image/png', buffer })

async function login(page: Page, name = 'Batch_One') {
  await page.goto('/login')
  await page.getByLabel('用户名', { exact: true }).fill(name)
  await page.getByLabel('密码', { exact: true }).fill('E2E_T03_2026!')
  await page.getByRole('button', { name: '登录', exact: true }).click()
  await expect(page.getByRole('heading', { name: `你好，${name}` })).toBeVisible()
}
async function album(page: Page, year: number) {
  await login(page)
  await page.goto(`/cities/${city}`)
  await page.getByLabel('影集年份', { exact: true }).fill(String(year))
  await page.getByRole('button', { name: '创建或进入影集' }).click()
  await expect(page.getByRole('heading', { name: `${year} 年`, exact: true })).toBeVisible()
  const id = page.url().split('/albums/')[1]
  const batchEntry = page.getByRole('link', { name: '添加照片', exact: true })
  await expect(batchEntry).toHaveAttribute('href', `/albums/${id}/import`)
  await batchEntry.click()
  await expect(page).toHaveURL(new RegExp(`/albums/${id}/import$`))
  return id
}
const directSave = (page: Page) => page.getByRole('button', { name: /^保存 \d+ 张到/ })
const uploadFinished = (page: Page) => page.getByText('本轮上传已结束。请逐批检查结果并保存；失败项可重试，部分保存需要你明确选择。')
async function startStaging(page: Page) {
  await page.getByText('分步导入', { exact: true }).click()
  await page.getByRole('button', { name: '仅上传，稍后保存', exact: true }).click()
}
async function stage(page: Page) {
  await startStaging(page)
  await expect(uploadFinished(page)).toBeVisible()
}
async function retryUpload(page: Page) {
  await page.getByRole('button', { name: '上传队列 / 重试未完成项', exact: true }).click()
  await expect(uploadFinished(page)).toBeVisible()
}
async function names(page: Page, id: string) {
  const response = await page.request.get(`/api/v1/albums/${id}/photos?limit=100`)
  expect(response.status()).toBe(200)
  return (await response.json()).data.items.map((item: { original_filename: string }) => item.original_filename)
}
const job = (page: Page, index: number) => page.locator(`[data-job-index="${index}"]`)

test('从首页搜索深圳，两张无编号照片统一指定年份后直接入册', async ({ page }) => {
  await login(page)
  await page.getByRole('main').getByRole('link', { name: '添加照片', exact: true }).click()
  await page.getByLabel('搜索城市', { exact: true }).fill('深圳')
  await page.getByRole('button', { name: '搜索', exact: true }).click()
  await page.getByRole('link', { name: '深圳市 广东省 · 地级城市', exact: true }).click()
  await page.getByLabel('选择照片', { exact: true }).setInputFiles([photo('海边.png'), photo('午后.png')])
  await page.getByLabel('统一指定年份').fill('2032')
  await page.getByRole('button', { name: '应用到全部' }).click()
  await page.getByRole('button', { name: '保存 2 张到深圳 · 2032', exact: true }).click()
  await expect(job(page, 0).getByText('已加入影集 2 项。')).toBeVisible()
  const albumPath = await job(page, 0).getByRole('link', { name: '查看这个影集' }).getAttribute('href')
  expect(await names(page, albumPath!.split('/').pop()!)).toEqual(['海边.png', '午后.png'])
})

test('跨年份直接保存中途失败，保留前批回执，后批等待手动确认', async ({ page }) => {
  await login(page)
  await page.goto(`/cities/${city}/import`)
  await page.getByLabel('选择照片', { exact: true }).setInputFiles([
    photo('2077-1.png'), photo('2078-1.png'), photo('2079-1.png'),
  ])
  const commits: string[] = []
  await page.route('**/api/v1/imports/*/commit', async (route) => {
    commits.push(route.request().url())
    if (commits.length === 2) {
      await route.fulfill({ status: 503, json: { error: { code: 'STORAGE_UNAVAILABLE', message: '暂时无法保存' } } })
    } else await route.continue()
  })
  await page.getByRole('button', { name: '保存 3 张到深圳 · 3 个影集' }).click()
  await expect(job(page, 0).getByText('已加入影集 1 项。')).toBeVisible()
  await expect(job(page, 1).getByRole('alert')).toContainText('未确认保存结果')
  await expect(job(page, 2).getByText('本批等待保存')).toBeVisible()
  expect(commits).toHaveLength(2)
  await job(page, 1).getByRole('button', { name: '重试本批保存（相同参数）' }).click()
  await expect(job(page, 1).getByText('已加入影集 1 项。')).toBeVisible()
  expect(commits[2]).toBe(commits[1])
  await job(page, 2).getByRole('button', { name: '保存本批全部照片' }).click()
  await expect(page.getByText('共 3 项 · 已保存 3 项')).toBeVisible()
  expect(commits).toHaveLength(4)
  expect(new Set(commits).size).toBe(3)
})

test('拖入多张原图与文件选择共用核对流程，不自动上传或改变年份', async ({ page }, info) => {
  const id = await album(page, 2059)
  await page.getByLabel('选择照片', { exact: true }).setInputFiles(photo('old-selection.png'))
  const transfer = await page.evaluateHandle((base64) => {
    const bytes = Uint8Array.from(atob(base64), char => char.charCodeAt(0))
    const data = new DataTransfer()
    for (const name of ['24-1.png', '24-2.png']) data.items.add(new File([bytes], name, { type: 'image/png' }))
    return data
  }, png.toString('base64'))
  const dropzone = page.locator('.import-dropzone')
  await dropzone.dispatchEvent('dragover', { dataTransfer: transfer })
  await expect(dropzone).toHaveAttribute('data-dragging', 'true')
  await dropzone.dispatchEvent('drop', { dataTransfer: transfer })
  await transfer.dispose()
  await expect(page.getByRole('heading', { name: '核对 2 张照片', exact: true })).toBeVisible()
  await expect(page.locator('.queue-table tbody tr')).toHaveCount(2)
  await expect(page.locator('.queue-table')).not.toContainText('old-selection.png')
  await expect(page.locator('.queue-table tbody tr').first()).toContainText('2059 年')
  await expect(page.getByText(/文件名年份与当前影集不同/)).toBeVisible()
  await expect(directSave(page)).toHaveText('保存 2 张到深圳 · 2059')
  expect(await names(page, id)).toEqual([])
  await page.screenshot({ path: info.outputPath('unified-add-photos-desktop.png'), fullPage: true })
  await page.setViewportSize({ width: 360, height: 800 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  await page.screenshot({ path: info.outputPath('unified-add-photos-mobile.png'), fullPage: true })
})

test('窄屏可逐张改年份、调顺序，一次保存两张且按核对顺序入册', async ({ page }, info) => {
  await login(page, 'Batch_Two')
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto(`/cities/${city}`)
  await page.getByRole('link', { name: '添加第一张照片', exact: true }).click()
  const first = '深圳旅行照片-从海边步道回望城市的这张原图.png'
  const second = '日落.png'
  const writes: string[] = []
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname
    if (request.method() === 'POST' && /^\/api\/v1\/albums\/[^/]+\/imports$/.test(path)) writes.push('登记')
    if (request.method() === 'PUT' && /^\/api\/v1\/imports\/[^/]+\/items\/[^/]+\/content$/.test(path)) writes.push('上传')
    if (request.method() === 'POST' && /^\/api\/v1\/imports\/[^/]+\/commit$/.test(path)) writes.push('入册')
  })
  await page.getByLabel('选择照片', { exact: true }).setInputFiles([photo(first), photo(second), photo('选错的照片.png')])
  const remove = page.getByRole('button', { name: '移除第 3 项', exact: true })
  await expect(remove).toBeVisible()
  expect(await remove.evaluate((button) => {
    const bounds = button.getBoundingClientRect()
    return bounds.left >= 0 && bounds.right <= innerWidth
  })).toBe(true)
  await remove.scrollIntoViewIfNeeded()
  await expect(remove).toBeInViewport()
  await remove.click()
  const save = directSave(page)
  await expect(save).toHaveText('保存 2 张到深圳')
  await expect(save).toBeDisabled()
  const rows = page.locator('.queue-table tbody tr')
  await expect(rows).toHaveCount(2)
  await page.getByLabel('第 1 项年份', { exact: true }).fill('2024')
  await page.getByLabel('第 2 项年份', { exact: true }).fill('2024')
  await page.getByRole('button', { name: '上移第 2 项', exact: true }).click()
  await expect(rows.locator('strong')).toHaveText([second, first])
  await expect(save).toHaveText('保存 2 张到深圳 · 2024')
  await expect(save).toBeEnabled()
  const layout = await rows.evaluateAll((cards) => ({
    pageWidth: document.documentElement.scrollWidth,
    controlsFit: cards.map((card) => [...card.querySelectorAll('input, button')].every((control) => {
      const bounds = control.getBoundingClientRect()
      return bounds.width > 0 && bounds.left >= 0 && bounds.right <= innerWidth
    })),
  }))
  expect(layout).toEqual({ pageWidth: 360, controlsFit: [true, true] })
  expect(writes).toEqual([])
  await page.screenshot({ path: info.outputPath('direct-import-mobile-360.png'), fullPage: true })
  await page.setViewportSize({ width: 1360, height: 940 })
  await page.screenshot({ path: info.outputPath('direct-import-desktop.png'), fullPage: true })
  await page.setViewportSize({ width: 360, height: 800 })
  await save.click()
  await expect(job(page, 0).getByText('已加入影集 2 项。')).toBeVisible()
  expect(writes).toEqual(['登记', '上传', '上传', '入册'])
  await job(page, 0).getByRole('link', { name: '查看这个影集' }).click()
  await expect(page.getByRole('heading', { name: '2024 年', exact: true })).toBeVisible()
  const albumId = new URL(page.url()).pathname.split('/').pop()!
  expect(await names(page, albumId)).toEqual([second, first])
})

test('编号纯规则：数字顺序、重复编号稳定、无编号不强排和非法年份', () => {
  expect(filenameNumbering('24-10.jpg')).toEqual({ year: 2024, order: 10 })
  expect(filenameNumbering('1999-2 sunset.png')).toEqual({ year: 1999, order: 2 })
  for (const name of ['photo.png', '0000-1.png', '1-2.jpg', '24-999999999999999999.png']) expect(filenameNumbering(name)).toBeNull()
  const files = ['24-10.png', '24-2.png', '24-1.png', '24-9.png', '24-2 copy.png'].map((name) => new File(['synthetic'], name))
  expect(prepare(files).map((row) => row.file.name)).toEqual(['24-1.png', '24-2.png', '24-2 copy.png', '24-9.png', '24-10.png'])
  expect(prepare([...files, new File(['x'], 'no-year.png')]).map((row) => row.file.name)).toEqual([...files.map((file) => file.name), 'no-year.png'])
  expect(prepare([files[0]], null)[0].year).toBe('unmarked')
  expect(prepare([files[0]], 2049)[0].year).toBe('2049')
})

test('400/401/3000 拆批计划保持手动顺序，不代表真实大图性能验收', () => {
  for (const count of [400, 401, 3000]) {
    const rows = prepare(Array.from({ length: count }, (_, index) => new File(['synthetic'], `24-${index + 1}.png`)))
    rows.reverse()
    const jobs = planJobs(rows, 'album')
    expect(jobs.map((value) => value.entries.length)).toEqual(Array.from({ length: Math.ceil(count / 400) }, (_, index) => Math.min(400, count - index * 400)))
    expect(jobs.flatMap((value) => value.entries.map((entry) => entry.name))).toEqual(rows.map((row) => row.file.name))
    if (jobs.length > 1) {
      jobs[1].batch = { state: 'open' } as Job['batch']
      expect(canCommit(jobs[1], jobs)).toBe(false)
      jobs[0].batch = { state: 'committed' } as Job['batch']
      expect(canCommit(jobs[1], jobs)).toBe(true)
    }
  }
  const rows = prepare([new File(['x'], 'unknown.png')])
  expect(() => planJobs(rows)).toThrow()
  rows[0].year = 'unmarked'
  expect(planJobs(rows)[0].year).toBeNull()
})

test('城市跨年份核对、未知年份手动指定、独立失败与刷新恢复', async ({ page }, testInfo) => {
  await login(page)
  await page.goto(`/cities/${city}`)
  await page.getByRole('link', { name: /^添加(第一张)?照片$/ }).click()
  await page.getByLabel('选择照片').setInputFiles([photo('24-10.png'), photo('24-2.png'), photo('25-1.png', Buffer.from('not an image')), photo('unknown.png')])
  await expect(directSave(page)).toBeDisabled()
  await page.getByRole('button', { name: '未识别项设为未标年份' }).click()
  await page.getByRole('button', { name: '上移第 2 项', exact: true }).click()
  await page.screenshot({ path: testInfo.outputPath('batch-review.png'), fullPage: true })
  await stage(page)
  await expect(job(page, 0).getByRole('button', { name: '保存本批全部照片', exact: true })).toBeEnabled()
  await expect(job(page, 1).getByRole('alert')).toContainText('图片已损坏')
  await expect(job(page, 1).getByRole('button', { name: '保存本批全部照片', exact: true })).toBeDisabled()
  await expect(job(page, 2).getByRole('button', { name: '保存本批全部照片', exact: true })).toBeEnabled()
  const links = await page.locator('.import-job > a').evaluateAll((nodes) => nodes.map((node) => (node as HTMLAnchorElement).pathname.split('/').pop()!))
  expect(await names(page, links[0])).toEqual([])
  await job(page, 0).getByRole('button', { name: '保存本批全部照片', exact: true }).click()
  await job(page, 2).getByRole('button', { name: '保存本批全部照片', exact: true }).click()
  expect(await names(page, links[0])).toEqual(['24-2.png', '24-10.png'])
  expect(await names(page, links[1])).toEqual([])
  expect(await names(page, links[2])).toEqual(['unknown.png'])
  const url = page.url()
  await page.reload()
  await expect(page.locator('.import-job')).toHaveCount(3)
  await expect(job(page, 0).getByText('已加入影集 2 项。')).toBeVisible()
  await expect(job(page, 1).getByLabel('第 2 批第 1 项重选原图')).toBeVisible()
  expect(page.url()).toBe(url)
  await job(page, 1).getByRole('button', { name: '取消本批', exact: true }).click()
  await expect(job(page, 1).getByText('本批已取消。')).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('batch-results.png'), fullPage: true })
})

test('固定影集不改归属、数字排序后手动调整、并发完成不乱序、重名保留', async ({ page }) => {
  const id = await album(page, 2050)
  await expect(page.getByLabel('选择照片')).toHaveAttribute('multiple', '')
  await expect(page.getByText(/Ctrl/)).toContainText('Shift')
  await expect(page.getByText(/Ctrl/)).toContainText('Ctrl+A')
  const completion: string[] = []
  let first = true
  let parallel = 0
  let maximum = 0
  await page.route('**/api/v1/imports/*/items/*/content', async (route) => {
    parallel++; maximum = Math.max(maximum, parallel)
    const delay = first; first = false
    const response = await route.fetch()
    if (delay) await new Promise((resolve) => setTimeout(resolve, 400))
    completion.push(route.request().url()); parallel--
    await route.fulfill({ response })
  })
  await page.getByLabel('选择照片').setInputFiles([photo('24-10.png'), photo('24-2.png'), photo('24-1.png'), photo('24-9.png'), photo('24-2.png')])
  await expect(page.getByText(/文件名年份与当前影集不同/)).toBeVisible()
  await expect(page.getByText(/发现重复编号/)).toBeVisible()
  await expect(page.locator('.queue-table tbody tr strong')).toHaveText(['24-1.png', '24-2.png', '24-2.png', '24-9.png', '24-10.png'])
  await page.getByRole('button', { name: '下移第 1 项', exact: true }).click()
  await stage(page)
  expect(maximum).toBe(2)
  expect(completion).toHaveLength(5)
  await job(page, 0).getByRole('button', { name: '保存本批全部照片', exact: true }).click()
  await expect(job(page, 0).getByText('已加入影集 5 项。')).toBeVisible()
  expect(await names(page, id)).toEqual(['24-2.png', '24-1.png', '24-2.png', '24-9.png', '24-10.png'])
  expect((await (await page.request.get(`/api/v1/albums/${id}`)).json()).data.year).toBe(2050)
})

test('创建、上传、提交响应丢失后恢复和重试不重复入库', async ({ page }) => {
  const id = await album(page, 2051)
  await page.getByLabel('选择照片').setInputFiles([photo('51-1.png'), photo('51-2.png')])
  await page.route('**/api/v1/albums/*/imports', async (route) => { await route.fetch(); await route.abort('failed') })
  await stage(page)
  await expect(job(page, 0).getByRole('alert')).toContainText('暂时连接不上服务')
  await page.getByRole('button', { name: '退出登录', exact: true }).click()
  await expect(page.getByRole('dialog')).toContainText('未登记的文件需重新整理')
  await page.getByRole('button', { name: '继续整理', exact: true }).click()
  await expect(job(page, 0)).toBeVisible()
  await page.unroute('**/api/v1/albums/*/imports')
  await page.reload()
  await expect(job(page, 0)).toBeVisible()
  await page.getByLabel('重新选择未完成原图（可多选）', { exact: true }).setInputFiles([photo('51-1.png'), photo('51-2.png')])
  await expect(page.getByText(/已匹配 2 个文件/)).toBeVisible()
  await page.route('**/api/v1/imports/*/items/*/content', async (route) => { await route.fetch(); await route.abort('failed') })
  await retryUpload(page)
  await expect(job(page, 0).getByRole('alert')).toHaveCount(2)
  await page.unroute('**/api/v1/imports/*/items/*/content')
  await page.getByRole('button', { name: '查询队列状态', exact: true }).click()
  await expect(job(page, 0).getByRole('button', { name: '保存本批全部照片', exact: true })).toBeEnabled()
  expect(await names(page, id)).toEqual([])
  await page.route('**/api/v1/imports/*/commit', async (route) => { await route.fetch(); await route.abort('failed') })
  await job(page, 0).getByRole('button', { name: '保存本批全部照片', exact: true }).click()
  await expect(job(page, 0).getByRole('alert')).toContainText('未确认保存结果')
  await page.unroute('**/api/v1/imports/*/commit')
  await job(page, 0).getByRole('button', { name: '重试本批保存（相同参数）', exact: true }).click()
  await expect(job(page, 0).getByText('已加入影集 2 项。')).toBeVisible()
  expect(await names(page, id)).toEqual(['51-1.png', '51-2.png'])
  await page.reload()
  await expect(job(page, 0).getByText('已加入影集 2 项。')).toBeVisible()
  expect(await names(page, id)).toHaveLength(2)
})

test('逐项重试与明确选择部分保存，失败文件不能悄悄入库', async ({ page }) => {
  const id = await album(page, 2052)
  const commits: boolean[] = []
  page.on('request', (request) => {
    if (request.method() === 'POST' && /^\/api\/v1\/imports\/[^/]+\/commit$/.test(new URL(request.url()).pathname)) {
      commits.push(request.postDataJSON().allow_partial)
    }
  })
  let once = true
  await page.route('**/api/v1/imports/*/items/*/content', async (route) => {
    if (once) { once = false; await route.fulfill({ status: 429, headers: { 'Retry-After': '2' }, json: { error: { code: 'UPLOAD_BUSY', message: '请稍后重试' } } }); return }
    await route.continue()
  })
  await page.getByLabel('选择照片').setInputFiles([photo('52-1.png'), photo('52-2.png', Buffer.from('not an image')), photo('52-3.png')])
  await directSave(page).click()
  await expect(job(page, 0).getByRole('alert')).toHaveCount(2)
  await expect(job(page, 0).getByRole('button', { name: '保存本批全部照片', exact: true })).toBeDisabled()
  expect(await names(page, id)).toEqual([])
  expect(commits).toEqual([])
  await job(page, 0).getByRole('button', { name: '重试此项', exact: true }).first().click()
  await expect(job(page, 0).getByRole('button', { name: '先保存成功项（2 项），放弃其余项', exact: true })).toBeEnabled()
  await page.getByLabel('第 1 批第 2 项重选原图').setInputFiles(photo('wrong.png'))
  await expect(job(page, 0).getByRole('alert')).toContainText('同名、同大小')
  expect(await names(page, id)).toEqual([])
  expect(commits).toEqual([])
  await job(page, 0).getByRole('button', { name: '先保存成功项（2 项），放弃其余项', exact: true }).click()
  await expect(job(page, 0).getByText(/另有 1 项未保存且已废弃/)).toBeVisible()
  expect(await names(page, id)).toEqual(['52-1.png', '52-3.png'])
  expect(commits).toEqual([true])
})

test('直接保存遇临时上传失败，手动重试通过后仍需确认入册', async ({ page }) => {
  const id = await album(page, 2060)
  await page.getByLabel('选择照片').setInputFiles([photo('60-2.png'), photo('60-1.png')])
  await page.route('**/api/v1/imports/*/items/*/content', (route) => route.fulfill({
    status: 503,
    json: { error: { code: 'STORAGE_UNAVAILABLE', message: '合成的暂时传输失败' } },
  }), { times: 1 })
  await directSave(page).click()
  await expect(job(page, 0).getByRole('alert')).toContainText('合成的暂时传输失败')
  const save = job(page, 0).getByRole('button', { name: '保存本批全部照片', exact: true })
  await expect(save).toBeDisabled()
  expect(await names(page, id)).toEqual([])
  await job(page, 0).getByRole('button', { name: '重试此项', exact: true }).click()
  await expect(save).toBeEnabled()
  expect(await names(page, id)).toEqual([])
  await save.click()
  await expect(job(page, 0).getByText('已加入影集 2 项。')).toBeVisible()
  expect(await names(page, id)).toEqual(['60-1.png', '60-2.png'])
})

test('停止传输、查询暂存、取消批次，以及账号退出后隔离恢复标识', async ({ page }) => {
  const id = await album(page, 2053)
  let complete: () => void = () => {}
  const held = new Promise<void>((resolve) => { complete = resolve })
  let seen = 0
  await page.route('**/api/v1/imports/*/items/*/content', async (route) => {
    const response = await route.fetch()
    seen++
    await held
    await route.fulfill({ response }).catch(() => {})
  })
  await page.getByLabel('选择照片').setInputFiles([photo('53-1.png'), photo('53-2.png'), photo('53-3.png')])
  await startStaging(page)
  await expect.poll(() => seen).toBe(2)
  await expect(page.getByRole('progressbar')).toHaveCount(2)
  await page.getByRole('button', { name: '停止传输', exact: true }).click()
  await expect(page.getByText(/传输已停止，暂存不等于保存/)).toBeVisible()
  complete()
  await page.unroute('**/api/v1/imports/*/items/*/content')
  await page.getByRole('button', { name: '查询队列状态', exact: true }).click()
  await expect(job(page, 0).getByRole('button', { name: '先保存成功项（2 项），放弃其余项', exact: true })).toBeEnabled()
  expect(await names(page, id)).toEqual([])
  const queueId = new URL(page.url()).searchParams.get('queue')
  await job(page, 0).getByRole('button', { name: '取消本批', exact: true }).click()
  await expect(job(page, 0).getByText('本批已取消。')).toBeVisible()
  expect(await names(page, id)).toEqual([])
  await page.getByRole('button', { name: '退出登录', exact: true }).click()
  await expect(page).toHaveURL(/\/login$/)
  expect((await page.request.get(`/api/v1/imports/queue/${queueId}`)).status()).toBe(401)
  await login(page, 'Batch_Two')
  expect((await (await page.request.get(`/api/v1/imports/queue/${queueId}`)).json()).data.items).toEqual([])
  await expect(page.locator('.import-job')).toHaveCount(0)
})

test('影集并发更新要求重新核对，过期批次仍可取消清理', async ({ page }) => {
  await album(page, 2054)
  await page.setViewportSize({ width: 1024, height: 820 })
  await page.getByLabel('选择照片').setInputFiles([photo('54-1.png'), photo('54-2.png')])
  await stage(page)
  await page.route('**/api/v1/imports/*/commit', (route) => route.fulfill({ status: 409, json: { error: { code: 'ALBUM_CHANGED', message: '影集已有更新，请重新核对后保存' } } }))
  await job(page, 0).getByRole('button', { name: '保存本批全部照片', exact: true }).click()
  await expect(job(page, 0).getByRole('button', { name: '重试本批保存（相同参数）' })).toBeDisabled()
  await page.unroute('**/api/v1/imports/*/commit')
  await page.getByRole('button', { name: '查询队列状态 / 重新核对影集', exact: true }).click()
  await expect(job(page, 0).getByRole('button', { name: '保存本批全部照片', exact: true })).toBeEnabled()
  await page.route('**/api/v1/imports/queue/*', async (route) => {
    const response = await route.fetch()
    const json = await response.json()
    json.data.items[0].state = 'expired'
    await route.fulfill({ response, json })
  })
  await page.reload()
  await expect(page.getByText('本批已过期，不能继续上传或保存，可取消并清理暂存。')).toBeVisible()
  await expect(job(page, 0).getByRole('button', { name: '保存本批全部照片', exact: true })).toHaveCount(0)
  await job(page, 0).getByRole('button', { name: '取消本批并清理', exact: true }).click()
  await expect(job(page, 0).getByText('本批已取消。')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
})

test('401 张小型合成 PNG 真实上传拆成两批，后批不能先保存', async ({ page }) => {
  test.setTimeout(120_000)
  const id = await album(page, 2055)
  const count = 401
  await page.getByLabel('选择照片').setInputFiles(Array.from({ length: count }, (_, index) => photo(`55-${index + 1}.png`)))
  await expect(page.locator('.queue-table tbody tr')).toHaveCount(50)
  await startStaging(page)
  await expect(page.locator('.import-job')).toHaveCount(2)
  await expect(uploadFinished(page)).toBeVisible({ timeout: 90_000 })
  await expect(job(page, 0).getByRole('button', { name: '保存本批全部照片', exact: true })).toBeEnabled()
  await expect(job(page, 1).getByRole('button', { name: '保存本批全部照片', exact: true })).toBeDisabled()
  await job(page, 0).getByRole('button', { name: '保存本批全部照片', exact: true }).click()
  await expect(job(page, 0).getByText('已加入影集 400 项。')).toBeVisible({ timeout: 20_000 })
  await expect(job(page, 1).getByRole('button', { name: '保存本批全部照片', exact: true })).toBeEnabled()
  await job(page, 1).getByRole('button', { name: '保存本批全部照片', exact: true }).click()
  await expect(page.getByText('共 401 项 · 已保存 401 项')).toBeVisible()
  let cursor: string | null = null
  const filenames: string[] = []
  do {
    const response = await page.request.get(`/api/v1/albums/${id}/photos?limit=100${cursor ? '&cursor=' + encodeURIComponent(cursor) : ''}`)
    const data: { items: { original_filename: string }[]; next_cursor: string | null } = (await response.json()).data
    filenames.push(...data.items.map((item: { original_filename: string }) => item.original_filename))
    cursor = data.next_cursor
  } while (cursor)
  expect(filenames).toEqual(Array.from({ length: count }, (_, index) => `55-${index + 1}.png`))
})

test('上传中退出取消在途请求，晚到响应不污染下一账号', async ({ page }) => {
  await album(page, 2056)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  let release: () => void = () => {}
  const held = new Promise<void>((resolve) => { release = resolve })
  let entered = 0
  await page.route('**/api/v1/imports/*/items/*/content', async (route) => {
    entered++
    await held
    await route.fulfill({ status: 200, json: { data: { state: 'staged' } } }).catch(() => {})
  })
  await page.getByLabel('选择照片').setInputFiles([photo('56-1.png'), photo('56-2.png')])
  await startStaging(page)
  await expect.poll(() => entered).toBe(2)
  const queueId = new URL(page.url()).searchParams.get('queue')
  await page.getByRole('button', { name: '退出登录', exact: true }).click()
  await expect(page).toHaveURL(/\/login$/)
  release()
  await login(page, 'Batch_Two')
  await expect(page.locator('.import-job')).toHaveCount(0)
  expect((await (await page.request.get(`/api/v1/imports/queue/${queueId}`)).json()).data.items).toEqual([])
  expect(errors).toEqual([])
})

test('桌面和窄屏退出前保护导入草稿，继续整理保留年份与顺序，确认退出后换号无残留', async ({ page }) => {
  await login(page)
  await page.goto(`/cities/${city}/import`)
  await page.getByLabel('选择照片', { exact: true }).setInputFiles([photo('garden.png'), photo('lake.png')])
  await expect(page).toHaveURL(/\?queue=/)
  const importUrl = page.url()
  const firstYear = page.getByLabel('第 1 项年份', { exact: true })
  const secondYear = page.getByLabel('第 2 项年份', { exact: true })
  await firstYear.fill('2024')
  await secondYear.fill('2025')
  await page.getByRole('button', { name: '上移第 2 项', exact: true }).click()

  const logout = page.getByRole('button', { name: '退出登录', exact: true })
  const keep = page.getByRole('button', { name: '继续整理', exact: true })
  const discard = page.getByRole('button', { name: '放弃草稿并退出', exact: true })
  const rows = page.locator('.queue-table tbody tr strong')
  const requests: string[] = []
  page.on('request', (request) => {
    if (request.method() === 'POST' && new URL(request.url()).pathname === '/api/v1/auth/logout') requests.push(request.url())
  })
  for (const [width, height] of [[1280, 800], [375, 812]]) {
    await page.setViewportSize({ width, height })
    await page.getByRole('navigation', { name: '主导航' }).getByRole('link', { name: '我的相册', exact: true }).click()
    await expect(page.getByRole('button', { name: '放弃草稿', exact: true })).toBeVisible()
    await keep.click()
    await logout.click()
    await expect(discard).toBeInViewport({ ratio: 1 })
    await expect(keep).toBeFocused()
    if (width === 1280) await page.keyboard.press('Escape')
    else await keep.click()
    await expect(logout).toBeFocused()
    await expect(discard).toHaveCount(0)
    await expect(page).toHaveURL(importUrl)
    await expect(rows).toHaveText(['lake.png', 'garden.png'])
    await expect(firstYear).toHaveValue('2025')
    await expect(secondYear).toHaveValue('2024')
    await expect(directSave(page)).toBeEnabled()
    expect(requests).toHaveLength(0)
  }

  await logout.click()
  await discard.click()
  await expect(page).toHaveURL(/\/login$/)
  expect(requests).toHaveLength(1)
  await login(page, 'Batch_Two')
  await page.goto(importUrl)
  await expect(page.getByText(/没有找到本账号已登记的批次/)).toBeVisible()
  await expect(rows).toHaveCount(0)
  await expect(page.locator('.import-job')).toHaveCount(0)
})

test('无效替换和继续整理保留原草稿，放弃才离开，正常保存后可直接打开影集', async ({ page }) => {
  await login(page)
  await page.getByRole('main').getByRole('link', { name: '添加照片', exact: true }).click()
  async function selectCity() {
    await page.getByLabel('搜索城市', { exact: true }).fill('深圳')
    await page.getByRole('button', { name: '搜索', exact: true }).click()
    await page.getByRole('link', { name: '深圳市 广东省 · 地级城市', exact: true }).click()
    await expect(page.getByRole('heading', { name: '添加照片', exact: true })).toBeVisible()
  }
  await selectCity()
  const chooser = page.getByLabel('选择照片', { exact: true })
  const rows = page.locator('.queue-table tbody tr strong')
  await chooser.setInputFiles([photo('draft-first.png'), photo('draft-second.png')])
  await expect(page).toHaveURL(/\?queue=/)
  const importUrl = page.url()
  await page.getByLabel('第 1 项年份', { exact: true }).fill('2281')
  await page.getByLabel('第 2 项年份', { exact: true }).fill('2282')
  await page.getByRole('button', { name: '上移第 2 项', exact: true }).click()
  async function expectDraft() {
    await expect(rows).toHaveText(['draft-second.png', 'draft-first.png'])
    await expect(page.getByLabel('第 1 项年份', { exact: true })).toHaveValue('2282')
    await expect(page.getByLabel('第 2 项年份', { exact: true })).toHaveValue('2281')
    await expect(directSave(page)).toHaveText('保存 2 张到深圳 · 2 个影集')
    await expect(directSave(page)).toBeEnabled()
  }
  await chooser.setInputFiles([])
  await expectDraft()
  await chooser.setInputFiles([photo('replacement.png'), photo('empty.png', Buffer.alloc(0))])
  await expect(page.getByRole('alert')).toContainText('空文件')
  await expect(page.getByRole('alert')).toContainText('原清单已保留')
  await expectDraft()

  const keep = page.getByRole('button', { name: '继续整理', exact: true })
  const leave = page.getByRole('button', { name: '放弃草稿', exact: true })
  const backToCities = page.getByRole('link', { name: '重新选择城市' })
  const library = page.getByRole('navigation', { name: '主导航' }).getByRole('link', { name: '我的相册', exact: true })
  for (const destination of [backToCities, library]) {
    await destination.click()
    await expect(leave).toBeVisible()
    await expect(page).toHaveURL(importUrl)
    await keep.click()
    await expect(leave).toHaveCount(0)
    await expectDraft()
  }

  await page.goBack()
  await expect(leave).toBeVisible()
  await expect(page).toHaveURL(importUrl)
  await leave.click()
  await expect(page).toHaveURL(/\/add$/)
  await selectCity()
  await expect(rows).toHaveCount(0)

  await chooser.setInputFiles(photo('2283-1.png'))
  await directSave(page).click()
  await expect(job(page, 0).getByText('已加入影集 1 项。')).toBeVisible()
  await job(page, 0).getByRole('link', { name: '查看这个影集' }).click()
  await expect(page.getByRole('heading', { name: '2283 年', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: '查看原图：2283-1.png', exact: true })).toBeVisible()
  await expect(leave).toHaveCount(0)
})

test('未登记、读取失败与批次恢复各自显示，重试沿用原队列并正常保存', async ({ page }) => {
  const id = await album(page, 2058)
  const files = [photo('58-1.png'), photo('58-2.png')]
  const chooser = page.getByLabel('选择照片', { exact: true })
  const unregistered = page.getByText('没有找到本账号已登记的批次。', { exact: false })
  const recovered = page.getByText(/已恢复 \d+ 个已登记批次，共 \d+ 项。/)
  const readFailure = page.getByRole('alert').filter({ hasText: '队列读取失败' })
  const startOver = page.getByRole('button', { name: '开始新队列', exact: true })
  async function restartUnregistered(url: string) {
    const accept = (dialog: Dialog) => dialog.accept()
    page.on('dialog', accept)
    try { await page.reload() } finally { page.off('dialog', accept) }
    await expect(unregistered).toBeVisible()
    await expect(recovered).toHaveCount(0)
    await expect(readFailure).toHaveCount(0)
    await expect(page.locator('.import-job')).toHaveCount(0)
    await expect(page).toHaveURL(url)
    await startOver.click()
    await expect(chooser).toBeVisible()
  }

  await chooser.setInputFiles(files)
  await expect(page).toHaveURL(/\?queue=/)
  const beforeConfirm = page.url()
  await restartUnregistered(beforeConfirm)

  await chooser.setInputFiles(files)
  await expect(page).toHaveURL(/\?queue=/)
  const beforeUpload = page.url()
  expect(beforeUpload).not.toBe(beforeConfirm)
  const batchRegistration = `**/api/v1/albums/${id}/imports`
  await page.route(batchRegistration, (route) => route.abort('failed'))
  await stage(page)
  await expect(job(page, 0).getByRole('alert')).toContainText('暂时连接不上服务')
  await page.unroute(batchRegistration)
  await expect(page).toHaveURL(beforeUpload)
  await page.getByRole('button', { name: '查询队列状态', exact: true }).click()
  await expect(unregistered).toBeVisible()
  await expect(page.locator('.import-job')).toHaveCount(1)
  await expect(startOver).toHaveCount(0)
  await restartUnregistered(beforeUpload)

  await chooser.setInputFiles(files)
  await stage(page)
  const registered = page.url()
  const queueId = new URL(registered).searchParams.get('queue')
  expect(queueId).toBeTruthy()
  expect(registered).not.toBe(beforeUpload)
  await page.getByRole('link', { name: '返回年份影集' }).click()
  await expect(page).toHaveURL(new RegExp(`/albums/${id}$`))
  const registeredQueue = (url: URL) => url.pathname === `/api/v1/imports/queue/${queueId}`
  await page.route(registeredQueue, (route) => route.fulfill({
    status: 503,
    json: { error: { code: 'STORAGE_UNAVAILABLE', message: '暂时无法保存或读取，请稍后重试' } },
  }))
  await page.goto(registered)
  await expect(readFailure).toBeVisible()
  await expect(unregistered).toHaveCount(0)
  await expect(recovered).toHaveCount(0)
  await expect(startOver).toHaveCount(0)
  await expect(page).toHaveURL(registered)

  await page.unroute(registeredQueue)
  await page.getByRole('button', { name: '重试查询队列状态', exact: true }).click()
  await expect(recovered).toContainText('已恢复 1 个已登记批次，共 2 项。')
  await expect(unregistered).toHaveCount(0)
  await expect(readFailure).toHaveCount(0)
  await expect(page.locator('.import-job')).toHaveCount(1)
  await expect(page).toHaveURL(registered)
  await job(page, 0).getByRole('button', { name: '保存本批全部照片', exact: true }).click()
  await expect(job(page, 0).getByText('已加入影集 2 项。')).toBeVisible()
  expect(await names(page, id)).toEqual(['58-1.png', '58-2.png'])
})
