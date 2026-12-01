# 此间集（Cijianji）

按“城市相册 → 年份影集 → 照片”收藏原图、文字和旅行回忆的本地网页应用。登录后的首页可进入城市地图、我的相册和添加照片。每个账号管理自己的资料，地图只点亮本人有有效照片的城市。

目前提供照片导入与重试、文字/排序、跨影集移动、重复查看、回收站与恢复、到期清理及离线备份。中国地图、城市相册和本轮界面整理已实现；V2-04 与第二版整体验收、T17 部署仍待安排，尚未公开上线。当前进度以[开发计划](docs/current/planning/development-plan.md)为准。

产品原名「城影记」，英文展示现为 `CIJIANJI`；目录、代码包、配置和备份仍沿用原技术标识，无需迁移资料，见[改名记录](docs/current/reports/maintenance/maintenance-log.md#2026-11-06-产品改名)。

## 从这里开始

| 想做什么 | 入口 |
| --- | --- |
| 用 PyCharm 和 VS Code 日常开发，或启动构建预览 | [软件启动指南](docs/current/guides/ide-startup.md) |
| 首次安装、更新或排查启动问题 | [本地使用手册](docs/current/guides/local-first-release.md) |
| 导入、浏览和整理照片 | [功能使用指南](docs/current/guides/user-guide.md) |
| 备份与恢复 | [备份操作说明](docs/current/guides/backup-restore.md) |
| 找代码、了解每个文件的作用 | [文件导航](docs/file-guide.md) |
| 查现行架构、接口或历史交付 | [现行版本文档](docs/current/README.md) |
| 参与新版重构 | [重构文档与进度](docs/refactor/README.md) |

## 本机快速启动

| 场景 | 怎么做 |
| --- | --- |
| 首次安装或需要迁移 | 按锁文件安装项目依赖，核对实际数据目录。在后端停止时备份已有资料，然后执行数据库迁移。[首次准备步骤](docs/current/guides/ide-startup.md#首次准备) |
| 日常开发 | PyCharm 打开仓库根目录，运行 **「此间集－后端」**。VS Code 打开仓库中的 `frontend/`，在集成终端运行 `npm run dev -- --strictPort`，编辑前端后可在浏览器看到更新。[双 IDE 开发步骤](docs/current/guides/ide-startup.md#双-ide-日常开发) |
| 本地构建预览 | 保持 PyCharm 后端运行。在 VS Code 的 `frontend/` 终端运行 `npm run build`，成功后运行 `npm run start:local`。两个服务都已停止时，也可在 PyCharm 先构建，再用 **「此间集－启动」** 一起启动。[构建预览步骤](docs/current/guides/ide-startup.md#本地构建预览) |

前后端就绪后，在 Edge 打开 <http://127.0.0.1:5173>。开发服务器和构建预览共用 5173，切换时先停旧的前端。两种模式都连接 8000 上的同一个后端。首次使用自行注册。[停止与切换](docs/current/guides/ide-startup.md#3-停止与下次再开)

## 目录结构

| 目录 | 放什么 |
| --- | --- |
| `frontend/` | 正式页面、公共地图资产和前端测试 |
| `backend/` | 接口、数据模型、数据库迁移和后端测试 |
| `docs/` | [文档总索引](docs/README.md)，分为现行版本与本轮重构 |
| `scripts/` | 仓库检查、公共地图数据生成 |
| `validation/` | 交付/规模验证，以及保留原路径的历史探针 |
| `prototype/` | 历史可点击原型，供设计和验证复现参考 |
| `.run/` | PyCharm 共享运行配置 |

日常开发主要看 `frontend/src/` 和 `backend/src/city_memories/`。完整职责与本机生成目录说明见[文件导航](docs/file-guide.md)。

## 开发与验证

前端命令见[前端说明](frontend/README.md)，后端环境与命令见[后端说明](backend/README.md)。根目录运行 `node scripts/check-repository.mjs` 检查文档目标、文件导航和本地模块导入。

测试使用隔离数据和合成图片；重量级规模验证须单独执行，见[验证工具索引](validation/README.md)。历次测试条件、通过项与未测范围见[历史报告索引](docs/current/reports/README.md)。

## 使用边界

根目录 `.env`、`.local-data/` 或自定义数据目录属于本机私人资料；不上传 GitHub，不作为缓存删除。依赖、构建和测试产物也不入库。源码版本管理不能代替照片与数据库的独立备份。

当前仅监听本机，Vite 预览不是公网生产服务器。公开访问、HTTPS、容量及备份保留策略属于 T17。地图使用固定公共数据快照，覆盖 391 个已审核城市及同级目的地，草湖市仍待映射；来源与使用边界见[地图数据说明](frontend/public/map-data/NOTICE.md)。
