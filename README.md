# 此间集（Cijianji）

按“城市相册 → 年份影集 → 照片”收藏原图、文字和旅行回忆的本地网页应用。登录后的首页可进入城市地图、我的相册和添加照片。每个账号管理自己的资料，地图只点亮本人有有效照片的城市。

目前提供照片导入与重试、文字/排序、跨影集移动、重复查看、回收站与恢复、到期清理及离线备份。中国地图、城市相册和本轮界面整理已实现；V2-04 与第二版整体验收、T17 部署仍待安排，尚未公开上线。当前进度以[开发计划](docs/current/planning/development-plan.md)为准。

产品原名「城影记」，英文展示现为 `CIJIANJI`；目录、代码包、配置和备份仍沿用原技术标识，无需迁移资料，见[改名记录](docs/current/reports/maintenance/maintenance-log.md#2026-11-06-产品改名)。

## 从这里开始

| 想做什么 | 入口 |
| --- | --- |
| 了解产品定位、功能和使用边界 | [01 产品需求说明](docs/01-产品需求说明.md) |
| 看运行架构、查模块入口和照片存储流程 | [02 系统架构设计](docs/02-系统架构设计.md) |
| 在本机启动项目 | [首次准备、日常开发和构建预览](#本机快速启动) |
| 导入、浏览和整理照片 | [功能使用指南](docs/current/guides/user-guide.md) |
| 备份与恢复 | [备份操作说明](docs/current/guides/backup-restore.md) |
| 找代码、了解每个文件的作用 | [文件导航](docs/file-guide.md) |
| 查接口契约或历史交付 | [现行版本文档](docs/current/README.md) |
| 参与新版重构 | [重构文档与进度](docs/refactor/README.md) |

## 本机快速启动

| 场景 | 怎么做 |
| --- | --- |
| 首次准备 | 按[本地使用手册](docs/current/guides/local-first-release.md)安装锁定依赖、核对数据目录并完成迁移。第一次用 PyCharm 单开 `backend/` 时，按[运行按钮配置](docs/current/guides/ide-startup.md#首次配置-pycharm-后端运行按钮)选择项目解释器和 `uvicorn` 模块。 |
| 日常开发 | PyCharm 打开 `backend/`，点 **「此间集－后端」**。VS Code 打开 `frontend/`，在终端运行 `npm run dev -- --strictPort`，保存前端代码即可看到热更新。[双 IDE 开发步骤](docs/current/guides/ide-startup.md#双-ide-日常开发) |
| 本地构建预览 | 保持后端运行，在 VS Code 停掉开发服务器，运行 `npm run build`，成功后运行 `npm run start:local`。[构建预览步骤](docs/current/guides/ide-startup.md#本地构建预览) |

前后端就绪后，在 Edge 打开 <http://127.0.0.1:5173>。开发服务器和构建预览共用 5173，切换时先停旧的前端。两种模式都连接 8000 上的同一个后端。首次使用自行注册。[停止与切换](docs/current/guides/ide-startup.md#3-停止与下次再开)

## 目录结构

| 目录 | 放什么 |
| --- | --- |
| `frontend/` | 正式页面、公共地图资产和前端测试 |
| `backend/` | 接口、数据模型、数据库迁移和后端测试 |
| `docs/` | [文档总索引](docs/README.md)，含现行版本手册、任务进度及[本轮离线原型](docs/refactor/prototype/index.html) |
| `scripts/` | 仓库检查、公共地图数据生成 |
| `validation/` | 构建版交付验收、原图规模测试及[早期工具的 Git 归档](validation/README.md#历史原型与探针) |
| `.run/` | 在 PyCharm 打开整个仓库时可选用的共享运行配置 |

日常开发主要看 `frontend/src/` 和 `backend/src/city_memories/`。完整职责与本机生成目录说明见[文件导航](docs/file-guide.md)。

## 开发与验证

前端命令见[前端说明](frontend/README.md)，后端环境与命令见[后端说明](backend/README.md)。根目录运行 `node scripts/check-repository.mjs` 检查文档目标、文件导航和本地模块导入。

测试使用隔离数据和合成图片；重量级规模验证须单独执行，见[验证工具索引](validation/README.md)。历次测试条件、通过项与未测范围见[历史报告索引](docs/current/reports/README.md)。

## 使用边界

根目录 `.env`、`.local-data/` 或自定义数据目录属于本机私人资料；不上传 GitHub，不作为缓存删除。依赖、构建和测试产物也不入库。源码版本管理不能代替照片与数据库的独立备份。

当前仅监听本机，Vite 预览不是公网生产服务器。公开访问、HTTPS、容量及备份保留策略属于 T17。地图使用固定公共数据快照，覆盖 391 个已审核城市及同级目的地，草湖市仍待映射；来源与使用边界见[地图数据说明](frontend/public/map-data/NOTICE.md)。
