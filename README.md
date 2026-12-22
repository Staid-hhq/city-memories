# 此间集（Cijianji）

此间集是一个在 Windows 本机运行的私人旅行相册。原图和文字按 **城市相册 → 年份影集 → 照片** 归档，每个账号只看到自己的相册和足迹。

- **添加照片**　选好城市和年份就能批量保存原图，无需预建影集。
- **我的相册**　按城市和年份找照片，写下回忆、调整顺序或移动照片。误删后可在 30 天内从回收站恢复。
- **城市地图**　有照片的城市会自动点亮，点击城市即可翻看历年影集。地图随应用提供，无需申请地图 Key。

[用户使用手册](docs/08-用户使用手册.md) · [本机部署与备份](docs/09-部署与运维指南.md) · [开发进度](docs/10-开发计划与进度.md) · [全部文档](docs/README.md)

## 本机快速启动

**首次运行**　准备 Windows 版 Python 3.13、uv 和 Node.js（推荐 24，含 npm）。按[开发环境配置](docs/03-开发环境配置.md#1-首次准备)安装依赖、核对数据目录并迁移数据库。服务启动时不会自动迁移。已有资料请在迁移前[备份并校验](docs/09-部署与运维指南.md#4-创建与校验备份)。

**日常启动**　在仓库根目录打开两个 PowerShell 终端。

在第一个终端启动后端，也可使用 [PyCharm 运行配置](docs/03-开发环境配置.md#pycharm-运行配置)。

```powershell
Set-Location .\backend
& .\.venv\Scripts\python.exe -m uvicorn city_memories.main:app --host 127.0.0.1 --port 8000 --no-proxy-headers --no-access-log
```

看到 `Application startup complete` 后，在第二个终端启动前端。

```powershell
Set-Location .\frontend
npm run dev -- --strictPort
```

用 Edge 打开 <http://127.0.0.1:5173>。新库没有默认账号，首次使用请注册。连接失败时先[检查前后端服务](docs/03-开发环境配置.md#4-验证与排障)。

## 数据与备份

- **使用范围**　当前仅供本机使用，尚未开放公网或跨电脑访问。
- **存放位置**　默认使用仓库根目录的 `.local-data/`，可在根目录 `.env` 中设置 `CITY_MEMORIES_DATA_DIR`。配置和私人数据留在本机，勿当作缓存清理或提交到 Git。
- **离线备份**　应用保存独立的原图副本。请同时备份数据库和原图，仅备份源码无法恢复相册。

## 开发导航

| 位置 | 主要内容 |
| --- | --- |
| [frontend/](frontend/README.md) | React、TypeScript 与 Vite，包含页面交互、[地图数据](frontend/public/map-data/NOTICE.md)和浏览器测试 |
| [backend/](backend/README.md) | FastAPI、SQLAlchemy 与 SQLite，负责账号、相册、原图存储和数据库迁移 |
| [docs/](docs/README.md) | [系统架构](docs/02-系统架构设计.md)、[交互原型](docs/prototype/README.md)、[测试与验收](docs/07-测试与验收方案.md)和[交付记录](docs/reports/README.md) |
| [validation/](validation/README.md) | 构建版交付验收和原图规模测试 |
| `scripts/` | [仓库检查](scripts/check-repository.mjs)和[公共地图数据生成](scripts/build-china-map-data.py) |

[仓库文件导航](docs/file-guide.md) · [协作约定](AGENTS.md) · [从「城影记」更名后的兼容说明](docs/reports/maintenance-log.md#2026-11-06-产品改名)
