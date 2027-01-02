# 仓库文件导航

更新于 2026-12-29。各节标明路径起点，点击文件名可打开对应文件。

日常开发从 `frontend/src/` 和 `backend/src/city_memories/` 入手。启动前后端看 [03 开发环境配置](03-开发环境配置.md)，查验收工具看[验证索引](../validation/README.md)。

## 根目录与维护工具

| 文件 | 用途 |
| --- | --- |
| [README.md](../README.md) | 项目首页、当前状态、启动入口和目录导航 |
| [AGENTS.md](../AGENTS.md) | 协作约定、提交推送规则和隐私边界 |
| [.gitignore](../.gitignore) | 防止密钥、私人数据、缓存、构建和测试产物入库 |
| [.gitattributes](../.gitattributes) | 固定公共地图资产的 LF 换行，保持 Windows 检出与生成校验一致 |
| [.run/local.run.xml](../.run/local.run.xml) | PyCharm 构建版预览入口，同时运行后端和已构建的前端 |
| [.run/backend.run.xml](../.run/backend.run.xml) | 用项目虚拟环境运行后端，不复制密钥或自动迁移 |
| [.run/frontend.run.xml](../.run/frontend.run.xml) | npm 构建预览，固定本机 5173 端口 |
| [.run/build.run.xml](../.run/build.run.xml) | PyCharm 中执行前端类型检查并生成构建版页面 |
| [scripts/check-repository.mjs](../scripts/check-repository.mjs) | 只读检查文档文件链接、逐文件导航覆盖和本地模块导入 |
| [scripts/build-china-map-data.py](../scripts/build-china-map-data.py) | 从固定公开源校验并生成中国市级矢量及独立省界线，只用标准库，不读私人资料 |

## 前端

以下表格的路径相对于 `frontend/`。

### 入口与配置

| 文件 | 用途 |
| --- | --- |
| [README.md](../frontend/README.md) | 前端结构、开发命令和测试分区说明 |
| [package.json](../frontend/package.json) | npm 命令和直接依赖版本 |
| [package-lock.json](../frontend/package-lock.json) | 固定完整 npm 依赖树，安装时使用，不手改 |
| [index.html](../frontend/index.html) | 网页 HTML 外壳及 React 挂载节点 |
| [vite.config.ts](../frontend/vite.config.ts) | 开发/构建配置、本地 API 代理、有界连接池及独立测试后端端口 |
| [eslint.config.js](../frontend/eslint.config.js) | TypeScript、React Hooks 等静态检查规则 |
| [tsconfig.json](../frontend/tsconfig.json) | TypeScript 项目引用入口 |
| [tsconfig.app.json](../frontend/tsconfig.app.json) | 浏览器应用代码的类型检查设置 |
| [tsconfig.node.json](../frontend/tsconfig.node.json) | Vite 配置的 Node 环境类型检查设置 |
| [playwright.config.ts](../frontend/playwright.config.ts) | 默认 Edge 测试及隔离服务配置，可覆盖测试端口避开日常实例 |
| [playwright.delivery.config.ts](../frontend/playwright.delivery.config.ts) | 构建版空库验收及独立测试端口，复用连续流程 |
| [playwright.scale.config.ts](../frontend/playwright.scale.config.ts) | 显式启用的重量级规模测试配置 |
| [scripts/test-e2e.mjs](../frontend/scripts/test-e2e.mjs) | 默认既有业务/认证专项/导入/地图/连续流程/首页与相册六组运行，各自重建隔离服务，避免测试登录累计限流 |
| [scripts/test-scale.mjs](../frontend/scripts/test-scale.mjs) | 先规模浏览器测试，再执行离线维护与哈希审计 |

### 公共地图、配图与字体

| 文件 | 用途 |
| --- | --- |
| [public/map-data/china-cities.v1.json](../frontend/public/map-data/china-cities.v1.json) | 391 个已审核入口的公共市界、独立省界、背景与源国界/海岸/南海线，无私人统计 |
| [public/home/footprint-cover.webp](../frontend/public/home/footprint-cover.webp) | 首页地图入口的轻量全国轮廓图，沿用公共地图数据快照 |
| [public/home/lake-cover.webp](../frontend/public/home/lake-cover.webp) | 首页相册入口的合成湖景 |
| [public/auth/street-illustration.webp](../frontend/public/auth/street-illustration.webp) | 登录和注册共用的合成骑楼街景插画 |
| [public/auth/cijianji-brand.woff2](../frontend/public/auth/cijianji-brand.woff2) | 登录和注册品牌区专用的思源黑体可变字体子集 |
| [public/auth/OFL.txt](../frontend/public/auth/OFL.txt) | 品牌字体所附的 Adobe 版权说明和 SIL Open Font License 1.1 |
| [public/map-data/NOTICE.md](../frontend/public/map-data/NOTICE.md) | 地图来源、固定版本、处理方式与复现入口 |
| [public/map-data/LICENSES.txt](../frontend/public/map-data/LICENSES.txt) | 随公共地图分发的 GeoCode-Release 与 taiwan-atlas MIT 许可文本 |

### 应用与业务代码

| 文件 | 用途 |
| --- | --- |
| [src/main.tsx](../frontend/src/main.tsx) | 创建 React 根节点和 Router，加载全局样式 |
| [src/vite-env.d.ts](../frontend/src/vite-env.d.ts) | Vite 客户端的 TypeScript 类型声明 |
| [src/app/App.tsx](../frontend/src/app/App.tsx) | 注册/登录、连接与会话核对、退出清理、改密后的显式登录门禁和顶层路由 |
| [src/shared/api.ts](../frontend/src/shared/api.ts) | HTTP 请求及响应状态分类、错误翻译、CSRF、账号切换隔离、上传及原图字节读取 |
| [src/shared/auth.ts](../frontend/src/shared/auth.ts) | 认证操作整体 15 秒期限、未知结果分类及 CSRF/当前身份核对，不改变通用上传请求期限 |
| [src/shared/authFields.ts](../frontend/src/shared/authFields.ts) | 登录/注册字段校验、首错顺序和注册服务端错误精确白名单，不改变密码规则 |
| [src/shared/passwords.ts](../frontend/src/shared/passwords.ts) | 新注册密码与确认密码的长度、可见 ASCII 和有限常见弱密码校验，与登录兼容规则分离 |
| [src/shared/OperationFeedback.tsx](../frontend/src/shared/OperationFeedback.tsx) | 页面内持续的操作进度、成功、警示及失败反馈，含无障碍状态和就近操作 |
| [src/styles/global.css](../frontend/src/styles/global.css) | 公共样式、独立地图和相册的白底配色、手机控件及查看原图层 |
| [src/styles/auth-page.css](../frontend/src/styles/auth-page.css) | 登录与注册的品牌区、磨砂表单和窄屏布局 |
| [src/styles/home-landing.css](../frontend/src/styles/home-landing.css) | 首页玻璃材质、三入口排版和窄屏样式 |
| [src/features/albums/Journal.tsx](../frontend/src/features/albums/Journal.tsx) | 登录后的路由与旧选城书签跳转，组装独立地图、城市年份、影集和导入页面 |
| [src/features/albums/HomeLanding.tsx](../frontend/src/features/albums/HomeLanding.tsx) | 城市地图、我的相册与添加照片的首页入口 |
| [src/features/albums/AlbumLibrary.tsx](../frontend/src/features/albums/AlbumLibrary.tsx) | 一城市一卡的相册库、城市聚合筛选/排序分页、条件/返回位置记忆及城市/年份封面卡 |
| [src/features/albums/CityChooser.tsx](../frontend/src/features/albums/CityChooser.tsx) | 文字选城和添加照片的页面入口、省级地区代表城市、本人已有城市相册 |
| [src/features/albums/PhotoCityPicker.tsx](../frontend/src/features/albums/PhotoCityPicker.tsx) | 添加与移动照片共用的选城交互，按当前账号展示已有相册的城市，支持全国目录搜索 |
| [src/features/albums/HomeSidebar.tsx](../frontend/src/features/albums/HomeSidebar.tsx) | 城市地图旁的足迹统计、最近三本影集和选城入口 |
| [src/features/albums/PageResults.tsx](../frontend/src/features/albums/PageResults.tsx) | 列表分页与重试提示、年份列表已读页和滚动位置恢复 |
| [src/features/albums/pageHooks.ts](../frontend/src/features/albums/pageHooks.ts) | 页面请求取消与重试、资料变化刷新及入口标题聚焦 |
| [src/features/albums/types.ts](../frontend/src/features/albums/types.ts) | 城市、城市相册聚合、年份影集、个人地图统计、游标分页和页面位置记忆类型 |
| [src/features/account/PasswordChange.tsx](../frontend/src/features/account/PasswordChange.tsx) | 当前/新/确认密码表单、字段错误、账号预检、15 秒等待及未知结果转登录核对 |
| [src/features/imports/UploadPanel.tsx](../frontend/src/features/imports/UploadPanel.tsx) | 旧 ?import= 单张任务恢复、原图校验/保存、重试/取消，更新查询参数保留返回来源 |
| [src/features/imports/BatchImport.tsx](../frontend/src/features/imports/BatchImport.tsx) | 添加照片、切页与退出时的草稿提醒、快捷保存、分步上传、队列恢复和按批重试 |
| [src/features/imports/ImportReview.tsx](../frontend/src/features/imports/ImportReview.tsx) | 选择与拖入原图、年份和顺序核对、宽屏表格与窄屏逐张卡片 |
| [src/features/imports/importQueue.ts](../frontend/src/features/imports/importQueue.ts) | 文件编号/年份解析、批次拆分、队列数据和提交规则 |
| [src/features/photos/PhotoGallery.tsx](../frontend/src/features/photos/PhotoGallery.tsx) | 图库分页与空态引导、卡片更多操作、完整文件名/像素原图层、前后浏览、排序和封面选择 |
| [src/features/photos/usePhotoNavigation.ts](../frontend/src/features/photos/usePhotoNavigation.ts) | 影集和重复照片共用的原图打开、翻页、关闭与直达链接处理 |
| [src/features/photos/OriginalImage.tsx](../frontend/src/features/photos/OriginalImage.tsx) | 视野附近按需取原图，取消请求和释放 Blob URL/图片资源 |
| [src/features/photos/NoteEditor.tsx](../frontend/src/features/photos/NoteEditor.tsx) | 照片文字编辑、草稿离开提醒和版本冲突处理 |
| [src/features/photos/MovePhoto.tsx](../frontend/src/features/photos/MovePhoto.tsx) | 目标城市/年份选择、创建目标影集、确认跨影集移动 |
| [src/features/photos/Duplicates.tsx](../frontend/src/features/photos/Duplicates.tsx) | 同内容照片分组、组内原图浏览和失效后的列表核对 |
| [src/features/photos/photos.ts](../frontend/src/features/photos/photos.ts) | 照片、文字、分页和详情的 TypeScript 数据类型 |
| [src/features/map/CityMap.tsx](../frontend/src/features/map/CityMap.tsx) | 中国全市级 SVG、省界及状态市界、南海附图、顶部搜索/缩放与更多工具、小城快捷定位/选中卡、拖缩与返回视角；触摸滚页和移动切换 |
| [src/features/map/mapGeometry.ts](../frontend/src/features/map/mapGeometry.ts) | 经纬度投影、屏幕坐标换算、WKT 边界解析和 SVG 路径生成 |
| [src/features/map/mapCityView.ts](../frontend/src/features/map/mapCityView.ts) | 按全部真实市界适配定位视角、信息卡空间预留、最大缩放与缺失/退化回退 |
| [src/features/map/mapService.ts](../frontend/src/features/map/mapService.ts) | 加载静态市界、核对城市标识、管理请求缓存与取消，保留第一版边界查询 |
| [src/features/trash/Trash.tsx](../frontend/src/features/trash/Trash.tsx) | 回收站列表、照片删除确认、原图查看和恢复流程 |

### 测试

| 文件 | 用途 |
| --- | --- |
| [tests/e2e/auth.spec.ts](../frontend/tests/e2e/auth.spec.ts) | 注册/登录/退出、启动异常与超时重连、会话核对、草稿和权限隔离 |
| [tests/e2e/auth-recovery.spec.ts](../frontend/tests/e2e/auth-recovery.spec.ts) | 登录/注册/退出等待期限、真实提交后丢响应、当前身份核对及迟到结果隔离 |
| [tests/e2e/auth-fields.spec.ts](../frontend/tests/e2e/auth-fields.spec.ts) | 多字段就近错误、ARIA 关联、首错焦点、编辑依赖、服务端字段映射及窄屏状态 |
| [tests/e2e/password-change.spec.ts](../frontend/tests/e2e/password-change.spec.ts) | 修改密码、旧凭据兼容、全会话撤销、异常恢复/显式登录门禁与窄屏导航 |
| [tests/e2e/albums.spec.ts](../frontend/tests/e2e/albums.spec.ts) | 城市搜索、空影集、年份和账号隔离 |
| [tests/e2e/library.spec.ts](../frontend/tests/e2e/library.spec.ts) | 城市相册/多个年份影集层级、分页/逐级返回、空态/失败/换号隔离、跨页封面选择和冲突核对 |
| [tests/e2e/library-filters.spec.ts](../frontend/tests/e2e/library-filters.spec.ts) | 城市聚合筛选/排序及全市统计、完整年份选项、分页返回及失败/迟到请求/账号隔离 |
| [tests/e2e/home-sidebar.spec.ts](../frontend/tests/e2e/home-sidebar.spec.ts) | 长短用户名首屏布局与键盘操作、本人统计和最近相册、错误/空态/换号及刷新联动 |
| [tests/e2e/uploads.spec.ts](../frontend/tests/e2e/uploads.spec.ts) | 统一入口单张流程、暂存/保存及原字节、图库布局；旧单张任务恢复、取消、失败和账号隔离 |
| [tests/e2e/photos.spec.ts](../frontend/tests/e2e/photos.spec.ts) | 分页、按需原图、查看层、返回位置和授权 |
| [tests/e2e/batches.spec.ts](../frontend/tests/e2e/batches.spec.ts) | 队列纯规则、统一文件选择/拖入核对、批量上传、拆批、重试和恢复流程 |
| [tests/e2e/editing.spec.ts](../frontend/tests/e2e/editing.spec.ts) | 文字草稿、冲突、离开提醒、拖动和跨页排序 |
| [tests/e2e/organizing.spec.ts](../frontend/tests/e2e/organizing.spec.ts) | 跨影集移动、重复分组及错误恢复 |
| [tests/e2e/trash.spec.ts](../frontend/tests/e2e/trash.spec.ts) | 删除确认、回收站、恢复和状态冲突 |
| [tests/e2e/maps.spec.ts](../frontend/tests/e2e/maps.spec.ts) | 静态几何、市界按状态显示、桌面及触屏滚页/移动交互、本人统计和请求隔离 |
| [tests/e2e/map-service.spec.ts](../frontend/tests/e2e/map-service.spec.ts) | 地图请求调度、复用和错误规则 |
| [tests/e2e/map-city-view.spec.ts](../frontend/tests/e2e/map-city-view.spec.ts) | 港澳珠海及其他小城的真实几何适配、多面/孔洞、视口边距与异常回退 |
| [tests/e2e/map-live.spec.ts](../frontend/tests/e2e/map-live.spec.ts) | 实际公共矢量 391 项覆盖、搜索展开与小城快捷定位/相册返回、更多工具、触控与零在线请求检查 |
| [tests/e2e/journey.spec.ts](../frontend/tests/e2e/journey.spec.ts) | 从注册到导入、整理、恢复、重登的连续流程与双账号检查 |
| [tests/delivery/local.spec.ts](../frontend/tests/delivery/local.spec.ts) | 空库、真实构建资源、深链接、代理与端口冲突验收 |
| [tests/scale/scale.spec.ts](../frontend/tests/scale/scale.spec.ts) | 400 张导入、3000 张账号、双账号并发与重复浏览内存 |

## 后端

以下表格的路径相对于 `backend/`。

### 环境与运行模块

| 文件 | 用途 |
| --- | --- |
| [README.md](../backend/README.md) | 后端启动、接口与维护行为说明 |
| [.env.example](../backend/.env.example) | 可公开的配置示例，实际配置放项目根目录 `.env` |
| [pyproject.toml](../backend/pyproject.toml) | Python 项目、依赖、构建、pytest 和 Ruff 设置 |
| [uv.lock](../backend/uv.lock) | 固定 Python 依赖版本与校验信息，不手改 |
| [alembic.ini](../backend/alembic.ini) | Alembic 迁移工具设置 |
| [src/city_memories/__init__.py](../backend/src/city_memories/__init__.py) | Python 应用包入口声明 |
| [src/city_memories/main.py](../backend/src/city_memories/main.py) | 创建 FastAPI、组装服务/路由、启动与关闭生命周期、健康检查 |
| [src/city_memories/config.py](../backend/src/city_memories/config.py) | 配置读取、默认数据位置和安全校验 |
| [src/city_memories/database.py](../backend/src/city_memories/database.py) | SQLite/SQLAlchemy 连接、事务和外键/WAL 设置 |
| [src/city_memories/models.py](../backend/src/city_memories/models.py) | 数据表 ORM 模型、字段、索引与约束 |
| [src/city_memories/errors.py](../backend/src/city_memories/errors.py) | 统一业务错误及 API 响应格式，提供 `not_found` 和 `invalid_cursor` |
| [src/city_memories/api_contracts.py](../backend/src/city_memories/api_contracts.py) | 成功响应和分页模型、游标和页大小的参数约束、签名游标的编码与校验 |
| [src/city_memories/boundary.py](../backend/src/city_memories/boundary.py) | 请求边界：CSRF、请求体限制、安全缓存头和异常转换 |
| [src/city_memories/auth.py](../backend/src/city_memories/auth.py) | 密码哈希、会话、CSRF、注册登录、改密及全会话撤销与限流 |
| [src/city_memories/passwords.py](../backend/src/city_memories/passwords.py) | 新注册/改密密码错误分类、可见 ASCII 及有限常见弱密码表，不改变旧账号登录密码 |
| [src/city_memories/albums.py](../backend/src/city_memories/albums.py) | 城市相册聚合、省会/全目录视图分页、城市/年份影集查找及年份选项、本人封面/统计，以及相册查询的排序和游标作用域 |
| [src/city_memories/province_centers.py](../backend/src/city_memories/province_centers.py) | 各省级地区默认城市的稳定业务 ID 与明确拼音排序键，不改城市目录或状态 |
| [src/city_memories/imports.py](../backend/src/city_memories/imports.py) | 导入批次、上传租约、内容接收、幂等提交、取消及队列查询 |
| [src/city_memories/storage.py](../backend/src/city_memories/storage.py) | 私有原图/暂存文件的校验、路径边界与文件操作 |
| [src/city_memories/photos.py](../backend/src/city_memories/photos.py) | 照片列表分页、详情及影集或重复组内的前后位置 |
| [src/city_memories/editing.py](../backend/src/city_memories/editing.py) | 纯文本更新、版本检查和事务内排序 |
| [src/city_memories/organizing.py](../backend/src/city_memories/organizing.py) | 跨影集移动和重复内容分组 |
| [src/city_memories/trash.py](../backend/src/city_memories/trash.py) | 软删除、30 天回收站、恢复和期限检查 |
| [src/city_memories/cleanup.py](../backend/src/city_memories/cleanup.py) | 单实例锁、到期清理、后台循环及失败重试 |
| [src/city_memories/backup.py](../backend/src/city_memories/backup.py) | 离线一致备份、完整性校验与新目录恢复 CLI |
| [src/city_memories/maps.py](../backend/src/city_memories/maps.py) | 启动时补齐城市目录，提供地图城市列表和旧版地图配置接口 |
| [src/city_memories/city-catalog.json](../backend/src/city_memories/city-catalog.json) | 公共业务城市目录和映射审核状态，不是用户照片/地点数据 |

### 数据库迁移

| 文件 | 用途 |
| --- | --- |
| [migrations/env.py](../backend/migrations/env.py) | 迁移环境、数据库连接和维护锁保护 |
| [migrations/script.py.mako](../backend/migrations/script.py.mako) | 新迁移文件模板 |
| [migrations/versions/4a097ff7fccb_create_initial_schema.py](../backend/migrations/versions/4a097ff7fccb_create_initial_schema.py) | 首次创建正式数据库结构 |
| [migrations/versions/b61e24f803a7_seed_verified_cities.py](../backend/migrations/versions/b61e24f803a7_seed_verified_cities.py) | 初始已核对城市种子迁移；后续目录补齐由应用负责 |
| [migrations/versions/c7e9a162b4d8_add_album_cover_preference.py](../backend/migrations/versions/c7e9a162b4d8_add_album_cover_preference.py) | 为相册增加可空封面偏好；旧行默认使用自动封面 |

迁移历史不是可随意删除的旧代码；实际数据库结构以迁移与模型为准，不用设计草稿覆盖数据库。

### 后端测试

| 文件 | 用途 |
| --- | --- |
| [tests/photo_fixtures.py](../backend/tests/photo_fixtures.py) | 合成照片及导入等共享测试辅助 |
| [tests/serve_e2e.py](../backend/tests/serve_e2e.py) | 为默认 Edge 回归启动隔离数据库与测试服务 |
| [tests/test_database.py](../backend/tests/test_database.py) | 迁移、约束、配置和数据库基础检查 |
| [tests/test_auth.py](../backend/tests/test_auth.py) | 认证、CSRF、限流、授权边界 |
| [tests/test_albums.py](../backend/tests/test_albums.py) | 城市、年份影集筛选/选项与封面、稳定分页及游标/账号隔离 |
| [tests/test_city_album_library.py](../backend/tests/test_city_album_library.py) | 本人城市相册聚合、全市统计/封面、筛选/稳定分页、游标隔离及旧接口兼容 |
| [tests/test_province_centers.py](../backend/tests/test_province_centers.py) | 34 个省级入口覆盖/拼音排序、分页/游标隔离、状态门禁及全目录搜索兼容 |
| [tests/test_imports.py](../backend/tests/test_imports.py) | 原图导入、校验、幂等提交及失败边界 |
| [tests/test_import_queue.py](../backend/tests/test_import_queue.py) | 批量队列状态查询与恢复协议 |
| [tests/test_photos.py](../backend/tests/test_photos.py) | 原图/详情授权、分页和数据变化 |
| [tests/test_editing.py](../backend/tests/test_editing.py) | 文字、排序、并发版本和事务回滚 |
| [tests/test_organizing.py](../backend/tests/test_organizing.py) | 移动、重复分组、并发与回滚 |
| [tests/test_trash.py](../backend/tests/test_trash.py) | 删除/恢复、到期边界和分页授权 |
| [tests/test_cleanup.py](../backend/tests/test_cleanup.py) | 清理、锁、故障重试、文件系统安全及竞争 |
| [tests/test_backup.py](../backend/tests/test_backup.py) | 一致备份、WAL、校验、恢复、路径和故障边界 |
| [tests/test_maps.py](../backend/tests/test_maps.py) | 城市目录门禁、配置和地图 API |
| [tests/test_process_restart.py](../backend/tests/test_process_restart.py) | 真实子进程停止/重启后的持久性与恢复 |

## 文档

以下表格的路径相对于 `docs/`。

| 文件 | 用途 |
| --- | --- |
| [README.md](README.md) | 按阅读目的分类的文档与交付索引 |
| [01-产品需求说明.md](01-产品需求说明.md) | 现行产品定位、首页场景、照片归档与保护规则、使用范围 |
| [02-系统架构设计.md](02-系统架构设计.md) | 本机运行架构、模块与源码入口、地图与相册查询、原图导入、账号隔离和数据一致性 |
| [03-开发环境配置.md](03-开发环境配置.md) | 依赖安装、数据目录与迁移、开发和预览启动、PyCharm 运行配置、健康检查 |
| [04-数据库设计.md](04-数据库设计.md) | SQLite 表关系、关键约束、导入与清理、版本变化和迁移兼容性 |
| [05-界面与交互设计.md](05-界面与交互设计.md) | 页面层级、视觉与控件规范、响应式布局、返回路径和操作反馈 |
| [06-接口设计与联调.md](06-接口设计与联调.md) | HTTP 接口契约、请求示例、联调流程、错误码和重试规则 |
| [07-测试与验收方案.md](07-测试与验收方案.md) | 按改动选择测试、业务通过条件、首页 AC-01 至 AC-08、交付验证与结果记录 |
| [08-用户使用手册.md](08-用户使用手册.md) | 注册登录、保存与查找照片、整理影集、回收站恢复和导入中断处理 |
| [09-部署与运维指南.md](09-部署与运维指南.md) | 本机部署与自检、配置与停机升级、离线备份校验、恢复切换和故障排查 |
| [10-开发计划与进度.md](10-开发计划与进度.md) | 近期任务与完成条件、版本交付进度、待确认事项和 T17 部署计划 |
| [file-guide.md](file-guide.md) | 当前逐文件职责表及私人/生成文件边界 |
| [prototype/README.md](prototype/README.md) | 离线原型的演示流程、桌面与窄屏截图及评审任务 |
| [prototype/index.html](prototype/index.html) | 可双击打开的离线页面原型与首页入口 |
| [prototype/styles.css](prototype/styles.css) | 原型的桌面、窄屏布局及卡片和图形样式 |
| [prototype/prototype.js](prototype/prototype.js) | 模拟浏览、切换账号和明确保存照片的前端交互 |
| [prototype/lake-sample.webp](prototype/lake-sample.webp) | 原型使用的 AI 合成杭州湖景样片 |
| [prototype/street-sample.webp](prototype/street-sample.webp) | 原型使用的合成横向街景样片 |
| [prototype/street-cover.webp](prototype/street-cover.webp) | 杭州城市和年份相册使用的轻量街景封面 |
| [prototype/arcade-sample.webp](prototype/arcade-sample.webp) | 广州示例相册的合成骑楼街景照片 |
| [prototype/arcade-cover.webp](prototype/arcade-cover.webp) | 广州骑楼样片的轻量封面及首页相册入口配图 |
| [prototype/footprint-cover.webp](prototype/footprint-cover.webp) | 首页地图入口的静态全国缩略图 |
| [prototype/map-overview.svg](prototype/map-overview.svg) | 进入独立城市地图页后加载的全国底图 |
| [prototype/city-outlines.js](prototype/city-outlines.js) | 与全国底图投影一致的五个示例城市轮廓 |
| [prototype/lane-sample.webp](prototype/lane-sample.webp) | 原型使用的合成竖向街巷样片 |
| [prototype/album-preview.webp](prototype/album-preview.webp) | 摄影版原型的相册浏览预览 |
| [prototype/viewer-preview.webp](prototype/viewer-preview.webp) | 摄影版原型的单张查看预览 |
| [prototype/map-preview.webp](prototype/map-preview.webp) | 独立中国地图页、按城市点亮和选城的桌面预览 |
| [prototype/home-desktop.png](prototype/home-desktop.png) | 桌面尺寸的原型首页预览 |
| [prototype/home-mobile.png](prototype/home-mobile.png) | 窄屏尺寸的原型首页预览 |
| [reference/t13-city-catalog.md](reference/t13-city-catalog.md) | T13 第一版目录审核、稳定 ID 和特殊地区口径，附现行地图来源入口 |
| [reports/README.md](reports/README.md) | 阶段交付与验收记录、历史文档归档和维护日志索引 |
| [reports/2026-12-26-v2-automation.md](reports/2026-12-26-v2-automation.md) | V2 验收样本、自动化结果与待验范围 |
| [reports/2026-12-27-v2-home.md](reports/2026-12-27-v2-home.md) | 首页交互验收、首屏布局问题和入口耗时对照 |
| [reports/2026-12-27-v2-browsing.md](reports/2026-12-27-v2-browsing.md) | V2-04 浏览细节验收、分页与返回问题复现 |
| [reports/2026-12-27-v2-overall.md](reports/2026-12-27-v2-overall.md) | V2 整体功能验收、相册与地图联动、备份恢复和遗留问题 |
| [reports/2026-12-27-v2-safety.md](reports/2026-12-27-v2-safety.md) | V2 第一阶段修复与复测，覆盖重复组浏览和导入草稿保护 |
| [reports/2026-12-27-v2-browsing-fixes.md](reports/2026-12-27-v2-browsing-fixes.md) | V2 第二阶段修复与复测，覆盖原图返回、排序封面与分页恢复 |
| [reports/2026-12-28-v2-home-layout.md](reports/2026-12-28-v2-home-layout.md) | V2 第三阶段修复与复测，覆盖长用户名下的首页布局和键盘操作 |
| [reports/2026-12-28-v2-final-regression.md](reports/2026-12-28-v2-final-regression.md) | V2 收尾阶段的手册核对、最终自动化回归及警告记录 |
| [reports/2026-12-28-v2-final-core.md](reports/2026-12-28-v2-final-core.md) | V2 最终核心流程、首页真人首次选择及所选路径补测 |
| [reports/2026-12-28-v2-acceptance.md](reports/2026-12-28-v2-acceptance.md) | V2 最终验收汇总、7 项问题复测结果与遗留事项 |
| [reports/maintenance-log.md](reports/maintenance-log.md) | 维护记录、改名兼容约定与验证摘要 |

### V3 桌面 Web 规划

| 文件 | 用途 |
| --- | --- |
| [v3/00-V3重构总览.md](v3/00-V3重构总览.md) | V3 入口、七个重构方面和版本边界 |
| [v3/01-产品需求说明.md](v3/01-产品需求说明.md) | 已确认需求、首版范围与验证目标、暂缓范围和场景核对 |
| [v3/02-界面与交互设计.md](v3/02-界面与交互设计.md) | 当前设计稿、B2 视觉规范、[旅行页面评审](v3/02-界面与交互设计.md#旅行页面评审)和[桌面端整体复盘](v3/02-界面与交互设计.md#桌面端整体复盘) |
| [v3/03-技术架构设计.md](v3/03-技术架构设计.md) | V2 运行架构、含[地图与足迹](v3/03-技术架构设计.md#第六轮地图与足迹)的前六轮决策与[第七轮搜索讨论](v3/03-技术架构设计.md#第七轮全局搜索与筛选) |
| [v3/04-数据库设计与迁移.md](v3/04-数据库设计与迁移.md) | [核心关系图](v3/04-数据库设计与迁移.md#核心关系图)、[数据保存方式](v3/04-数据库设计与迁移.md#已确认的数据保存方式)与迁移核对事项 |
| [v3/05-后端设计.md](v3/05-后端设计.md) | [已确认的后端设计](v3/05-后端设计.md#已确认的后端设计)、接口示例与恢复场景 |
| [v3/06-前端设计.md](v3/06-前端设计.md) | [已确认的前端选型](v3/06-前端设计.md#已确认的前端选型)、页面状态、路由与后端配合 |
| [v3/07-测试与验收方案.md](v3/07-测试与验收方案.md) | V3 验证场景与待收集证据，含[图片处理](v3/07-测试与验收方案.md#图片处理验证场景)、[地图与足迹](v3/07-测试与验收方案.md#地图与足迹验证场景)和[搜索查询对照](v3/07-测试与验收方案.md#搜索与筛选验证场景) |
| [v3/08-开发计划与进度.md](v3/08-开发计划与进度.md) | 需求评审记录、界面与交互进度及后续安排 |
| [浅色首页](v3/design/01-首页/首页.webp) · [深色首页](v3/design/01-首页/深色首页.webp) · [精选管理](v3/design/01-首页/精选管理.webp) | 已确认的 B2 深浅色首页与首页精选管理 |
| [我的旅行](v3/design/02-旅行/我的旅行.webp) · [旅行详情](v3/design/02-旅行/旅行详情.webp) | 已确认的 B2 旅行列表与详情 |
| [新建旅行](v3/design/02-旅行/新建旅行.webp) · [编辑旅行](v3/design/02-旅行/编辑旅行.webp) · [每日回忆编辑](v3/design/02-旅行/每日回忆编辑.webp) | 已确认的 B2 旅行与日记编辑 |
| [删除旅行确认](v3/design/02-旅行/删除旅行确认.webp) | 已确认的 B2 照片去向、记录保留期与受影响精选 |
| [足迹地图](v3/design/03-足迹/足迹地图.webp) · [时光轴](v3/design/03-足迹/时光轴.webp) · [年度回忆](v3/design/03-足迹/年度回忆.webp) · [年册编辑](v3/design/03-足迹/年册编辑.webp) | 已确认的 B2 足迹三页与年册编辑 |
| [城市详情](v3/design/03-足迹/城市详情.webp) · [原影集](v3/design/03-足迹/原影集.webp) | 已确认的 B2 历次到访与旧影集浏览 |
| [照片分布](v3/design/03-足迹/照片分布.webp) · [旅行路线](v3/design/03-足迹/旅行路线.webp) · [手动记录到访](v3/design/03-足迹/手动记录到访.webp) | 已确认的 B2 地图照片组、行程示意和无照片到访 |
| [所有照片](v3/design/04-照片/所有照片.webp) · [我的收藏](v3/design/04-照片/我的收藏.webp) · [照片整理](v3/design/04-照片/照片整理.webp) | 已确认的 B2 照片浏览、收藏与整理入口 |
| [原图查看](v3/design/04-照片/原图查看.webp) · [照片信息编辑](v3/design/04-照片/照片信息编辑.webp) · [批量整理](v3/design/04-照片/批量整理.webp) | 已确认的 B2 照片详情与批量整理 |
| [重复照片列表](v3/design/04-照片/重复照片列表.webp) · [左右对比](v3/design/04-照片/左右对比.webp) · [回收站](v3/design/04-照片/回收站.webp) | 已确认的 B2 重复照片核对、文字合并与恢复 |
| [恢复旅行记录](v3/design/04-照片/恢复旅行记录.webp) · [永久删除结果](v3/design/04-照片/永久删除结果.webp) | 已确认的 B2 旅行记录恢复与照片永久删除结果 |
| [批量导入](v3/design/05-照片导入/批量导入.webp) · [自动识别](v3/design/05-照片导入/自动识别.webp) · [信息核对](v3/design/05-照片导入/信息核对.webp) | 已确认的 B2 跨城市照片导入三步流程 |
| [导入草稿](v3/design/05-照片导入/导入草稿.webp) · [入册预览](v3/design/05-照片导入/入册预览.webp) | 已确认的 B2 原图补选与入册前核对 |
| [搜索联想](v3/design/06-搜索/搜索联想.webp) · [搜索结果](v3/design/06-搜索/搜索结果.webp) · [高级筛选](v3/design/06-搜索/高级筛选.webp) | 已确认的 B2 全局搜索、城市结果与组合筛选 |
| [账号管理](v3/design/07-个人中心/账号管理.webp) · [隐私与位置](v3/design/07-个人中心/隐私与位置.webp) · [回忆偏好](v3/design/07-个人中心/回忆偏好.webp) · [数据与备份](v3/design/07-个人中心/数据备份.webp) | 已确认的 B2 个人中心四页 |
| [旧照片补识别](v3/design/07-个人中心/旧照片补识别.webp) · [清除历史坐标](v3/design/07-个人中心/清除历史坐标.webp) · [个人导出下载](v3/design/07-个人中心/个人导出下载.webp) | 已确认的 B2 位置核对、坐标清除与个人资料下载 |
| [外观与显示](v3/design/07-个人中心/外观与显示.webp) | 已确认的 B2 主题选择、照片网格预览与浏览偏好 |
| [登录](v3/design/08-登录与引导/登录.webp) · [注册](v3/design/08-登录与引导/注册.webp) · [首次使用引导](v3/design/08-登录与引导/首次使用引导.webp) | 已确认的 B2 账号入口与单页引导 |
| [新账号空首页](v3/design/09-空状态与异常/新账号空首页.webp) · [照片网格加载](v3/design/09-空状态与异常/照片网格加载.webp) · [导入异常与重试](v3/design/09-空状态与异常/导入异常与重试.webp) | 已确认的 B2 空白、加载与异常状态 |
| [字体与配色](v3/design/10-视觉规范/字体与配色.webp) · [按钮与弹窗](v3/design/10-视觉规范/按钮与弹窗.webp) · [动效与过渡](v3/design/10-视觉规范/动效与过渡.webp) · [深色模式](v3/design/10-视觉规范/深色模式.webp) | 已确认的 B2 全站视觉与交互规范 |

## 独立验证工具

以下路径相对于 `validation/`。构建验收使用空库，规模测试需要单独准备磁盘空间。

| 文件 | 用途 |
| --- | --- |
| [README.md](../validation/README.md) | 区分当前专项工具、历史探针与私有结果 |
| [local-delivery/README.md](../validation/local-delivery/README.md) | 构建版空库验收命令与测试数据说明 |
| [local-delivery/serve.py](../validation/local-delivery/serve.py) | 构建版空库迁移、独立端口合成服务与启动状态记录 |
| [scale/README.md](../validation/scale/README.md) | 样本生成、运行、复核、资源需求与安全限制 |
| [scale/generate.py](../validation/scale/generate.py) | 生成不同内容的 JPEG/PNG/WebP 合成大图与清单 |
| [scale/serve.py](../validation/scale/serve.py) | 专用隔离运行库和规模测试服务器 |
| [scale/harness.py](../validation/scale/harness.py) | 规模准备、正式协议导入、离线维护及完整性审计 CLI |
| [scale/memory.py](../validation/scale/memory.py) | Windows 进程内存采样辅助 |
| [scale/test_harness.py](../validation/scale/test_harness.py) | 工具对目录标记、数据库和审计边界的安全检查 |

## 历史原型

早期旅行手帐和三组验证工具已存入 [Git 归档](../validation/README.md#历史原型与探针)，该页附离线复现命令。首页评审使用[交互原型](prototype/README.md)，产品验收使用[正式构建版](07-测试与验收方案.md#3-首页改版验收)。

## 本机可能看到、但不提交的目录和文件

| 路径/类别 | 用途与操作边界 |
| --- | --- |
| 根目录 `.env`、`validation/map-probe/.env.local` | 应用的本机配置与旧探针使用过的地图 Key，均只在本机保存 |
| `.local-data/` 或自定义数据目录 | 私人账号、数据库、原图、暂存和认证密钥；不要当缓存清空 |
| `backend/.venv/` | 项目 Python 虚拟环境，按锁文件可重建，不当源码编辑 |
| `.uv-cache/`、`backend/.uv-cache/` | uv 下载与构建缓存 |
| `frontend/node_modules/` | npm 安装依赖，按锁文件可重建，不手改依赖源码 |
| `frontend/dist/` | 前端构建页面，`npm run build` 生成；日常预览需要它 |
| `frontend/test-results/`、`frontend/playwright-report/` | 本机回归结果与截图，不上传 |
| `validation/**/results/` 等工具输出 | 合成样本、隔离数据库、运行日志/证据及固定公共地图源下载缓存；可能很大，只按工具说明核对清理 |
| `__pycache__/`、`.pytest_cache/`、`.ruff_cache/` | Python/测试/静态检查自动缓存 |
| `.git/` | 版本历史和远程信息，不手动移动内部文件 |
| `.idea/`、`.vscode/` 和系统临时文件 | 按 `.gitignore` 排除。共享运行配置保存在 `.run/` |
