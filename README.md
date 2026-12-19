# 此间集（Cijianji）

按“城市相册 → 年份影集 → 照片”收藏原图、文字和旅行回忆的本地网页应用。登录后的首页可进入城市地图、我的相册和添加照片。每个账号管理自己的资料，地图只点亮本人有有效照片的城市。

目前提供照片导入与重试、文字/排序、跨影集移动、重复查看、回收站与恢复、到期清理及离线备份。中国地图、城市相册和本轮界面整理已实现；V2-04 与第二版整体验收、T17 部署仍待安排，尚未公开上线。当前进度以[开发计划](docs/current/planning/development-plan.md)为准。

产品原名「城影记」，英文展示现为 `CIJIANJI`；目录、代码包、配置和备份仍沿用原技术标识，无需迁移资料，见[改名记录](docs/current/reports/maintenance/maintenance-log.md#2026-11-06-产品改名)。

## 从这里开始

| 想做什么 | 入口 |
| --- | --- |
| 了解产品定位、功能和使用边界 | [01 产品需求说明](docs/01-产品需求说明.md) |
| 看运行架构、查模块入口和照片存储流程 | [02 系统架构设计](docs/02-系统架构设计.md) |
| 配置开发环境、启动项目和检查连接 | [03 开发环境配置](docs/03-开发环境配置.md) |
| 查表关系、数据约束和照片状态 | [04 数据库设计](docs/04-数据库设计.md) |
| 查页面层级、视觉规范和交互规则 | [05 界面与交互设计](docs/05-界面与交互设计.md) |
| 查接口字段，联调照片导入与编辑 | [06 接口设计与联调](docs/06-接口设计与联调.md) |
| 按改动选择测试，核对产品验收条件 | [07 测试与验收方案](docs/07-测试与验收方案.md) |
| 导入、浏览和整理照片 | [功能使用指南](docs/current/guides/user-guide.md) |
| 备份与恢复 | [备份操作说明](docs/current/guides/backup-restore.md) |
| 找代码、了解每个文件的作用 | [文件导航](docs/file-guide.md) |
| 查本机维护说明或历史交付 | [现行版本文档](docs/current/README.md) |
| 参与新版重构 | [重构文档与进度](docs/refactor/README.md) |

## 本机快速启动

首次运行先按 [03 开发环境配置](docs/03-开发环境配置.md)安装依赖、核对数据目录并迁移数据库。已有环境按以下步骤启动。

1. 在 PyCharm 打开 `backend/`，运行[此间集－后端](docs/current/guides/ide-startup.md)，等待 `Application startup complete`。
2. 在 VS Code 的 `frontend/` 终端运行 `npm run dev -- --strictPort`。
3. 在 Edge 打开 <http://127.0.0.1:5173>。首次使用自行注册。

[命令行启动与构建预览](docs/03-开发环境配置.md#3-日常启动) · [验证连接与排障](docs/03-开发环境配置.md#4-验证与排障)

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
