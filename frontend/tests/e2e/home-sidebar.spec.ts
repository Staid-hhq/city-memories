import { expect, test } from '@playwright/test'
import type { Locator, Page, TestInfo } from '@playwright/test'
import type { Album, Atlas } from '../../src/features/albums/types'

const shenzhen = 'a03b8f10-06dd-4b56-aef1-33cfc3696301'
const guangzhou = 'a03b8f10-06dd-4b56-aef1-33cfc3696302'
const recentRoute = '**/api/v1/me/albums?sort=recent&limit=3'

async function login(page: Page, username: string) {
  await page.goto('/login')
  await page.getByLabel('用户名', { exact: true }).fill(username)
  await page.getByLabel('密码', { exact: true }).fill('E2E_T03_2026!')
  await page.getByRole('button', { name: '登录', exact: true }).click()
  await expect(page.getByRole('heading', { name: `你好，${username}` })).toBeVisible()
}

async function openMap(page: Page) {
  await page.getByRole('main').getByRole('link', { name: '城市地图', exact: true }).click()
  await expect(page).toHaveURL(/\/map$/)
}

async function read<T>(page: Page, path: string): Promise<T> {
  const response = await page.request.get(`/api/v1${path}`)
  expect(response.ok()).toBeTruthy()
  return (await response.json()).data
}

async function createAlbum(page: Page, cityId: string, year: number, notify = false) {
  if (notify) {
    return page.evaluate(async ({ cityId, year }) => {
      const modulePath = '/src/shared/api.ts'
      const { api } = await import(/* @vite-ignore */ modulePath)
      return api(`/cities/${cityId}/albums`, { method: 'POST', body: JSON.stringify({ year }) })
    }, { cityId, year })
  }
  const { csrf_token } = await read<{ csrf_token: string }>(page, '/auth/csrf')
  const response = await page.request.post(`/api/v1/cities/${cityId}/albums`, {
    headers: { Origin: new URL(page.url()).origin, 'X-CSRF-Token': csrf_token }, data: { year },
  })
  expect(response.status()).toBe(201)
  return (await response.json()).data
}

function sidebar(page: Page) { return page.getByRole('complementary', { name: '我的旅行概览', exact: true }) }

async function assertStats(panel: Locator, atlas: Atlas) {
  for (const [label, value] of [
    ['已点亮城市', atlas.items.filter(item => item.lit && item.photo_count > 0).length],
    ['年份影集', atlas.album_count], ['照片数', atlas.photo_count],
  ] as const) {
    await expect(panel.getByText(label, { exact: true }).locator('..').locator('dd')).toHaveText(String(value))
  }
}

async function assertRecent(page: Page) {
  const albums = (await read<{ items: Album[] }>(page, '/me/albums?sort=recent&limit=3')).items
  const links = sidebar(page).locator('.recent-album')
  await expect(links).toHaveCount(albums.length)
  for (const [index, album] of albums.entries()) {
    await expect(links.nth(index)).toHaveAttribute('href', `/albums/${album.id}`)
    await expect(links.nth(index)).toContainText(album.city.name)
    await expect(links.nth(index)).toContainText(album.year === null ? '未标年份' : `${album.year}`)
    await expect(links.nth(index)).toContainText(`${album.photo_count} 张照片`)
  }
  return albums
}

const homeEntries = ['城市地图', '我的相册', '添加照片']

async function checkFirstScreen(page: Page, info: TestInfo, username: string) {
  const main = page.getByRole('main')
  const greeting = main.getByRole('heading', { level: 1 })
  await expect(greeting).toHaveText(`你好，${username}`)
  for (const [width, height] of [[1280, 800], [1366, 768], [1280, 720], [375, 812], [360, 640], [320, 700]]) {
    await page.setViewportSize({ width, height })
    const size = `${width}x${height}`
    await expect(greeting).toBeInViewport({ ratio: 1 })
    expect(await greeting.evaluate(el => getComputedStyle(el).overflow), size).toBe('visible')
    for (const name of homeEntries) {
      await expect.soft(main.getByRole('link', { name, exact: true }), `${size} ${name}`).toBeInViewport({ ratio: 1 })
    }
    expect(await page.evaluate(() => [window.scrollY, document.documentElement.scrollWidth])).toEqual([0, width])
    await page.screenshot({ path: info.outputPath(`home-${size}.png`) })
  }
}

test('首页三个入口都在首屏，翻相册和进入添加照片不依赖地图', async ({ page }, info) => {
  const main = page.getByRole('main')
  const requestPaths: string[] = []
  const isMapRequest = (path: string) => path === '/map-data/china-cities.v1.json' || path.startsWith('/api/v1/map/')
  page.on('request', request => requestPaths.push(new URL(request.url()).pathname))
  await login(page, 'Map_Empty')

  await checkFirstScreen(page, info, 'Map_Empty')
  const albums = main.getByRole('link', { name: '我的相册', exact: true })
  await albums.focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/albums$/)
  await expect(page.getByRole('heading', { name: '我的相册', exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: '我的相册', exact: true })).toBeVisible()
  await page.goto('/')
  await main.getByRole('link', { name: '添加照片', exact: true }).click()
  await expect(page).toHaveURL(/\/add$/)
  await page.getByLabel('搜索城市', { exact: true }).fill('广州')
  await page.getByRole('button', { name: '搜索', exact: true }).click()
  await main.getByRole('link', { name: /广州市/ }).click()
  await expect(page).toHaveURL(new RegExp(`/cities/${guangzhou}/import$`))
  await expect(page.getByLabel('选择照片', { exact: true })).toBeVisible()
  await main.getByRole('link', { name: '重新选择城市' }).click()
  await expect(page).toHaveURL(/\/add$/)
  await expect(page.getByRole('heading', { name: '选择一座城市', exact: true })).toBeFocused()
  expect(requestPaths.filter(isMapRequest)).toEqual([])

  let releaseMap!: () => void
  const held = new Promise<void>(resolve => { releaseMap = resolve })
  let requested = false
  await page.route('**/map-data/china-cities.v1.json', async route => {
    requested = true
    await held
    await route.continue().catch(() => {})
  })
  try {
    await page.goto('/')
    await openMap(page)
    await expect.poll(() => requested).toBeTruthy()
    await expect(page.locator('[data-city-region]')).toHaveCount(0)
    await page.getByRole('navigation', { name: '主导航' }).getByRole('link', { name: '我的相册', exact: true }).click()
    await expect(page.getByRole('heading', { name: '我的相册', exact: true })).toBeVisible()
  } finally {
    releaseMap()
  }
})

async function registerAndLogin(page: Page, name: string) {
  const password = 'E2E_T03_2026!'
  await page.goto('/register')
  await page.getByLabel('用户名', { exact: true }).fill(name)
  await page.getByLabel('密码', { exact: true }).fill(password)
  await page.getByLabel('确认密码', { exact: true }).fill(password)
  await page.getByRole('button', { name: '创建账号', exact: true }).click()
  await expect(page).toHaveURL(/\/login$/)
  await login(page, name)
}

test('最长用户名完整显示，首页三个入口都在首屏且可用键盘进入添加页', async ({ page }, info) => {
  const username = 'W'.repeat(32)
  await registerAndLogin(page, username)
  await page.reload()
  await checkFirstScreen(page, info, username)
  await page.getByRole('button', { name: '退出登录', exact: true }).focus()
  for (const name of homeEntries) {
    await page.keyboard.press('Tab')
    await expect(page.getByRole('main').getByRole('link', { name, exact: true })).toBeFocused()
  }
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/add$/)
  await expect(page.getByLabel('搜索城市', { exact: true })).toBeVisible()
})

test('首页添加首张原图后点亮城市，添加入口优先列出当前账号的相册城市', async ({ page }, info) => {
  await registerAndLogin(page, 'Landing_FirstPhoto')
  await page.getByRole('main').getByRole('link', { name: '添加照片', exact: true }).click()
  await page.getByLabel('搜索城市', { exact: true }).fill('广州')
  await page.getByRole('button', { name: '搜索', exact: true }).click()
  await page.getByRole('main').getByRole('link', { name: /广州市/ }).click()
  const buffer = Buffer.from(await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 16
    canvas.getContext('2d')!.fillRect(0, 0, 16, 16)
    return canvas.toDataURL('image/png').split(',')[1]
  }), 'base64')
  await page.getByLabel('选择照片', { exact: true }).setInputFiles({ name: '广州首张原图.png', mimeType: 'image/png', buffer })
  await page.getByLabel('第 1 项年份', { exact: true }).fill('2026')
  const save = page.getByRole('button', { name: /^保存 1 张到/ })
  await expect(save).toHaveAccessibleName(/广州.*2026/)
  const countsBeforeCommit: number[] = []
  await page.route('**/api/v1/imports/*/commit', async route => {
    countsBeforeCommit.push((await read<Atlas>(page, '/me/atlas')).photo_count)
    await route.continue()
  })
  await save.click()
  await expect(page.getByText('已加入影集 1 项。', { exact: true })).toBeVisible()
  expect(countsBeforeCommit).toEqual([0])
  await page.goto('/')
  await openMap(page)
  await expect(page.locator(`[data-city-region="${guangzhou}"]`)).toHaveAttribute('data-lit', 'true')
  await expect(page.locator(`[data-city-region="${shenzhen}"]`)).toHaveAttribute('data-lit', 'false')
  await page.locator(`[data-city-region="${guangzhou}"]`).press('Enter')
  await expect(page.getByRole('heading', { name: '广州市', exact: true })).toBeVisible()
  await page.getByRole('link', { name: /2026 年/ }).click()
  await expect(page.getByRole('button', { name: '查看原图：广州首张原图.png', exact: true })).toBeVisible()

  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/')
  const addPhotos = page.getByRole('main').getByRole('link', { name: '添加照片', exact: true })
  await addPhotos.click()
  const savedCities = page.getByRole('region', { name: '我的城市相册', exact: true })
  const savedLinks = savedCities.getByRole('link')
  await expect(savedLinks).toHaveCount(1)
  await expect(savedLinks.first()).toHaveAttribute('href', `/cities/${guangzhou}/import`)
  await expect(savedLinks.first()).toBeInViewport({ ratio: 1 })
  const searchBox = await page.getByRole('searchbox', { name: '搜索城市' }).boundingBox()
  const searchButton = await page.getByRole('button', { name: '搜索', exact: true }).boundingBox()
  expect(searchBox && searchButton && Math.abs(searchBox.y - searchButton.y)).toBeLessThan(2)
  await page.screenshot({ path: info.outputPath('add-saved-city-mobile.png') })
  await savedLinks.first().click()
  await expect(page.getByLabel('选择照片', { exact: true })).toBeVisible()

  await page.getByRole('button', { name: '退出登录', exact: true }).click()
  await expect(page).toHaveURL(/\/login$/)
  await login(page, 'Photos_One')
  await addPhotos.click()
  await expect(savedLinks).toHaveCount(1)
  await expect(savedLinks.first()).toHaveAttribute('href', `/cities/${shenzhen}/import`)
})

test('添加选城时，本人相册与公共目录可分别重试，另一组城市仍可选择', async ({ page }) => {
  await login(page, 'Photos_One')
  const atlas = '**/api/v1/me/atlas'
  await page.route(atlas, route => route.abort('failed'))
  await page.goto('/add')
  const saved = page.getByRole('region', { name: '我的城市相册', exact: true })
  await expect(saved.getByRole('alert')).toBeVisible()
  const search = page.getByRole('searchbox', { name: '搜索城市', exact: true })
  await search.fill('深圳')
  await search.press('Enter')
  const results = page.getByRole('region', { name: '搜索结果', exact: true })
  const shenzhenPath = `/cities/${shenzhen}/import`
  await expect(results.getByRole('link', { name: /深圳市/ })).toHaveAttribute('href', shenzhenPath)
  await page.unroute(atlas)
  await saved.getByRole('button', { name: /重试|重新/ }).click()
  await expect(saved.getByRole('link', { name: /深圳市/ })).toHaveAttribute('href', shenzhenPath)
  await expect(page.getByRole('link', { name: /深圳市/ })).toHaveCount(1)

  const directory = (url: URL) => url.pathname === '/api/v1/cities'
  await page.route(directory, route => route.abort('failed'))
  await page.reload()
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(saved.getByRole('link', { name: /深圳市/ })).toHaveAttribute('href', shenzhenPath)
  await page.unroute(directory)
  await page.getByRole('alert').getByRole('button', { name: /重试|重新/ }).click()
  await expect(page.getByRole('alert')).toHaveCount(0)
  const provinceCenters = page.getByRole('region', { name: '省级入口', exact: true })
  await expect(provinceCenters.getByRole('link', { name: /北京市/ })).toBeVisible()
  await provinceCenters.getByRole('button', { name: '显示全部省级入口' }).click()
  await expect(provinceCenters.getByRole('link')).toHaveCount(34)
})

test('独立地图与旅行侧栏左右排列，最近整理按真实更新时间展示并返回地图，手机无横向溢出', async ({ page }, info) => {
  await login(page, 'Map_Return')
  await openMap(page)
  for (const year of [2088, 2091, 2089, 2087]) await createAlbum(page, year % 2 ? shenzhen : guangzhou, year)
  // A real cover edit must bring the existing photographed album back to the top.
  const photographed = (await read<{ items: Album[] }>(page, '/me/albums')).items.find(album => album.cover_photo_id)!
  const { csrf_token } = await read<{ csrf_token: string }>(page, '/auth/csrf')
  const coverUpdate = await page.request.patch(`/api/v1/albums/${photographed.id}/cover`, {
    headers: { Origin: new URL(page.url()).origin, 'X-CSRF-Token': csrf_token },
    data: { photo_id: photographed.cover_photo_id, expected_revision: photographed.revision },
  })
  expect(coverUpdate.ok()).toBeTruthy()
  await page.reload()
  const panel = sidebar(page)
  await expect(panel.getByRole('heading', { name: '最近整理', exact: true })).toBeVisible()
  await expect(page.locator('[data-city-region]')).toHaveCount(391)
  await assertStats(panel, await read<Atlas>(page, '/me/atlas'))
  const recent = await assertRecent(page)
  expect(recent).toHaveLength(3)
  expect(recent[0].id).toBe(photographed.id)
  // Creation order differs from year order: the side panel must use recent API.
  expect(recent.map(album => album.year)).not.toEqual([...recent].sort((a, b) => (b.year ?? 0) - (a.year ?? 0)).map(album => album.year))
  const cover = panel.locator('.recent-album').filter({ has: page.locator('img') })
  await expect(cover).toHaveCount(1)
  await expect(cover.locator('img')).toBeVisible()
  const map = page.locator('.city-map')
  const mapBox = (await map.boundingBox())!, panelBox = (await panel.boundingBox())!
  expect(panelBox.x).toBeGreaterThan(mapBox.x + mapBox.width - 1)
  expect(Math.abs(panelBox.y - mapBox.y)).toBeLessThan(4)
  expect(panelBox.width).toBeGreaterThan(250)
  expect(panelBox.width).toBeLessThan(400)
  expect(mapBox.width / (mapBox.width + panelBox.width)).toBeGreaterThan(.6)
  expect(mapBox.width / (mapBox.width + panelBox.width)).toBeLessThan(.76)
  const stageBox = (await page.getByRole('region', { name: '中国城市地图', exact: true }).boundingBox())!
  expect(stageBox.height).toBeGreaterThan(600)
  expect(stageBox.height).toBeLessThan(700)
  await page.setViewportSize({ width: 1699, height: 935 })
  await page.evaluate(() => window.scrollTo(0, 0))
  const firstScreenMap = (await page.getByRole('region', { name: '中国城市地图', exact: true }).boundingBox())!
  const firstScreenSearch = (await page.getByLabel('在地图中定位城市', { exact: true }).boundingBox())!
  const firstScreenZoom = (await page.getByRole('button', { name: '放大地图', exact: true }).boundingBox())!
  expect(firstScreenMap.y).toBeLessThanOrEqual(300)
  expect(firstScreenMap.height).toBe(640)
  expect(firstScreenMap.y + firstScreenMap.height).toBeLessThanOrEqual(935)
  expect(firstScreenSearch.y + firstScreenSearch.height).toBeLessThan(firstScreenMap.y)
  expect(Math.abs(firstScreenSearch.y - firstScreenZoom.y)).toBeLessThanOrEqual(4)
  console.info('首页首屏尺寸', JSON.stringify({ viewport: '1699x935', mapTop: firstScreenMap.y, mapHeight: firstScreenMap.height }))
  await page.screenshot({ path: info.outputPath('home-round-one-desktop.png') })
  await page.setViewportSize({ width: 1360, height: 940 })
  await page.locator('.home-overview-grid').screenshot({ path: info.outputPath('home-sidebar-overview.png') })
  await page.screenshot({ path: info.outputPath('home-sidebar-desktop.png'), fullPage: true })
  await panel.locator('.recent-album').first().click()
  await expect(page).toHaveURL(new RegExp(`/albums/${recent[0].id}$`))
  await page.getByRole('link', { name: '← 返回城市地图', exact: true }).click()
  await expect(page).toHaveURL(/\/map$/)
  await expect(panel).toBeVisible()
  await panel.getByRole('link', { name: '我的相册', exact: true }).click()
  await expect(page.getByRole('heading', { name: '我的相册', exact: true })).toBeVisible()
  await page.goto('/map')
  await panel.getByRole('link', { name: '选择城市', exact: true }).click()
  await expect(page.getByRole('heading', { name: '选择一座城市', exact: true })).toBeInViewport()
  await expect(page.locator('.city-card').first()).toBeAttached()
  await page.goBack()
  await expect(page).toHaveURL(/\/map$/)
  await expect(page.locator('[data-city-region]')).toHaveCount(391)
  for (const width of [1000, 360, 320]) {
    await page.setViewportSize({ width, height: 850 })
    await page.evaluate(() => window.scrollTo(0, 0))
    const left = (await map.boundingBox())!, right = (await panel.boundingBox())!
    expect(right.y).toBeGreaterThanOrEqual(left.y + left.height - 1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
    if (width <= 760) {
      for (const card of await panel.locator('.home-sidebar-panel').all()) {
        expect(Math.abs((await card.boundingBox())!.width - right.width)).toBeLessThan(1)
      }
      const cover = (await panel.locator('.recent-album-featured .home-recent-cover').boundingBox())!
      expect(cover.width).toBeGreaterThan(right.width * .8)
      expect(Math.abs(cover.width / cover.height - 1.6)).toBeLessThan(.01)
    }
    if (width === 360) {
      await page.screenshot({ path: info.outputPath('home-sidebar-mobile.png'), fullPage: true })
      await page.screenshot({ path: info.outputPath('home-round-one-mobile.png') })
    }
  }
})

test('旅行侧栏空态、加载和请求失败可手动重试，退出后迟到相册不串号', async ({ page }) => {
  await login(page, 'Map_Empty')
  await openMap(page)
  const panel = sidebar(page)
  await assertStats(panel, await read<Atlas>(page, '/me/atlas'))
  await expect(panel.locator('.recent-album')).toHaveCount(0)
  await expect(panel).toContainText(/还没有|第一本|先选/)
  await page.route(recentRoute, route => route.abort('failed'))
  await page.reload()
  await expect(panel.getByRole('alert')).toContainText('暂时连接不上服务')
  await page.unroute(recentRoute)
  await panel.getByRole('button', { name: /重新加载|重试/ }).click()
  await expect(panel.getByRole('alert')).toHaveCount(0)
  await expect(panel).toContainText(/还没有|第一本|先选/)
  await page.route('**/api/v1/me/atlas', route => route.abort('failed'))
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect(panel).toContainText('足迹统计暂时不可用')
  await expect(panel.locator('dd')).toHaveCount(0)
  await page.unroute('**/api/v1/me/atlas')
  await panel.getByRole('button', { name: '重读足迹统计', exact: true }).click()
  await assertStats(panel, await read<Atlas>(page, '/me/atlas'))
  await page.getByRole('button', { name: '退出登录', exact: true }).click()
  await expect(page).toHaveURL(/\/login$/)
  await login(page, 'Map_Return')
  let release!: () => void
  let captured = false
  const held = new Promise<void>(resolve => { release = resolve })
  await page.route(recentRoute, async route => {
    const response = await route.fetch()
    captured = true
    await held
    await route.fulfill({ response }).catch(() => {})
  })
  try {
    await openMap(page)
    await expect.poll(() => captured).toBeTruthy()
    await expect(panel.getByRole('status').filter({ hasText: /读取|整理|相册|加载/ })).toBeVisible()
    await expect(panel.locator('.recent-album')).toHaveCount(0)
    await page.getByRole('button', { name: '退出登录', exact: true }).click()
    await expect(page).toHaveURL(/\/login$/)
    await page.unroute(recentRoute)
    await login(page, 'Map_Two')
    await openMap(page)
  } finally { release() }
  await assertStats(panel, await read<Atlas>(page, '/me/atlas'))
  await expect(panel.locator('.recent-album')).toHaveCount(0)
  await expect(panel).toContainText(/还没有|第一本|先选/)
})

test('本人统计与最近整理在同页写入、跨窗口和回到页面时刷新', async ({ page, context }) => {
  await login(page, 'Map_Failure')
  await openMap(page)
  const panel = sidebar(page)
  await assertRecent(page)
  let recentReads = 0
  await page.route(recentRoute, route => { recentReads++; return route.continue() })
  await createAlbum(page, guangzhou, 2081, true)
  await expect.poll(() => recentReads).toBeGreaterThan(0)
  await assertStats(panel, await read<Atlas>(page, '/me/atlas'))
  await assertRecent(page)
  const other = await context.newPage()
  await other.goto('/map')
  await expect(sidebar(other)).toBeVisible()
  let before = recentReads
  await createAlbum(other, shenzhen, 2082, true)
  await expect.poll(() => recentReads).toBeGreaterThan(before)
  await assertStats(panel, await read<Atlas>(page, '/me/atlas'))
  await assertRecent(page)
  await other.close()
  before = recentReads
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect.poll(() => recentReads).toBeGreaterThan(before)
  before = recentReads
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await expect.poll(() => recentReads).toBeGreaterThan(before)
})
