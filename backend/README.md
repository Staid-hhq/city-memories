# 此间集后端

FastAPI、SQLAlchemy 与 Alembic 工程，采用 Python `src` 布局。以下命令从 `backend/` 执行，依赖声明见 [pyproject.toml](pyproject.toml)，版本由 `uv.lock` 锁定。表关系与约束见 [04 数据库设计](../docs/04-数据库设计.md)，接口字段与错误码见 [06 接口设计与联调](../docs/06-接口设计与联调.md)。

## 环境与启动

首次安装、PowerShell 启动命令及健康检查见 [03 开发环境配置](../docs/03-开发环境配置.md)。单独打开 `backend/` 时，可设置 [PyCharm 运行按钮](../docs/current/guides/ide-startup.md)。

只运行一个应用实例，不加多 `workers`。日常不需要 `--reload`；后端代码变更后正常停止并重启。`--no-proxy-headers` 保留真实连接来源的限流口径，未来部署的代理信任范围另在 T17 配置。

配置来自工程根目录 `.env` 或 `CITY_MEMORIES_` 环境变量，环境变量优先；[.env.example](.env.example) 仅有占位示例。默认数据在根目录 `.local-data/`，配置与数据不提交 GitHub。产品更名未改变包名、环境变量前缀、Cookie、数据库或备份标识。

## 代码职责

| 模块 | 职责 |
| --- | --- |
| [main.py](src/city_memories/main.py)、[config.py](src/city_memories/config.py) | 应用工厂、生命周期与配置 |
| [auth.py](src/city_memories/auth.py)、[boundary.py](src/city_memories/boundary.py) | 会话、CSRF、来源/频率限制及请求边界 |
| [errors.py](src/city_memories/errors.py) | API 错误响应及 `not_found`、`invalid_cursor` 通用错误 |
| [api_contracts.py](src/city_memories/api_contracts.py) | `Envelope`、`PageData`、`Cursor`、`Limit`，以及签名游标的编码与校验 |
| [passwords.py](src/city_memories/passwords.py) | 新注册/改密的新密码规则、固定错误和有限常见弱密码表；不限制旧密码登录字符 |
| [models.py](src/city_memories/models.py)、[database.py](src/city_memories/database.py)、`migrations/` | 数据模型、连接及迁移链 |
| [albums.py](src/city_memories/albums.py)、[province_centers.py](src/city_memories/province_centers.py) | 城市/年份影集、城市聚合、封面和省会视图 |
| [imports.py](src/city_memories/imports.py)、[storage.py](src/city_memories/storage.py) | 导入、暂存、原图存储与恢复状态 |
| [photos.py](src/city_memories/photos.py)、[editing.py](src/city_memories/editing.py)、[organizing.py](src/city_memories/organizing.py) | 原图/分页、文字/排序、移动与重复查看 |
| [trash.py](src/city_memories/trash.py)、[cleanup.py](src/city_memories/cleanup.py)、[backup.py](src/city_memories/backup.py) | 回收恢复、到期/遗留清理与离线备份 |
| [maps.py](src/city_memories/maps.py)、[city-catalog.json](src/city_memories/city-catalog.json) | 已审核城市目录、稳定业务 ID 及第一版地图兼容接口 |
| `tests/` | 临时数据和合成图片的接口/维护/重启测试 |

`POST /api/v1/auth/password` 仅供已登录账号凭当前密码主动修改，沿用 CSRF 与来源检查并增加独立账号/来源限流。新密码哈希与撤销本人全部会话在同一事务内完成，不涉及迁移；当前密码兼容旧规则。接口与限流见[注册与会话](../docs/06-接口设计与联调.md#3-注册与会话)。

完整职责见[文件导航](../docs/file-guide.md#后端)。

## 数据库升级

当前迁移头为 `c7e9a162b4d8`。新建库或升级旧库时，先停服，按[目录核对与迁移步骤](../docs/03-开发环境配置.md#2-核对数据目录并迁移)显式升级。旧版备份先[恢复到全新目录](../docs/current/guides/backup-restore.md#3-恢复到全新目录并检查)，只升级恢复结果。

## 接口与实现约束

所有业务路径位于 `/api/v1`，OpenAPI 由运行服务的 `/docs` 提供。除健康、注册/登录等必要入口外，私人资源必须检查当前账号归属；修改请求沿用 Cookie、可信 Origin/Referer 和 `X-CSRF-Token`。

- 分页接口共用响应模型、查询参数约束、`encode_cursor` 和 `decode_cursor`。各业务模块负责查询、游标作用域、排序和排序键。[共享 API 契约](src/city_memories/api_contracts.py)
- `/me/city-albums` 读取本人按城市聚合的相册；`/cities/{id}/albums` 读取年份影集；`/me/albums` 仍服务最近整理等年份列表。城市聚合不新增表或改变既有照片归属。
- 搜索、年份、排序及游标绑定账号和条件；年份筛选选出城市后，城市卡统计和封面仍覆盖该城市所有年份。
- 导入分为登记、传输/校验与明确提交，重试保持原批次和幂等参数；只有提交成功才进入影集。文件就绪与数据库关系提交须保持一致，原字节不重编码。
- 文字、排序、移动、封面及回收/恢复使用既有版本核对；冲突不覆盖新内容，不以新建操作掩盖结果不明。
- 后端保存城市业务身份和本人统计；当前前端使用公共静态矢量，不请求旧 `/map/config` 或在线瓦片，无需新增地图 Key。

验证导入与重试见[联调步骤](../docs/06-接口设计与联调.md#1-联调一张照片)和[导入协议](../docs/06-接口设计与联调.md#5-导入与重试)，历史记录见[报告索引](../docs/current/reports/README.md)。

## T10 到期清理及故障恢复

默认在启动时补做清理，再在运行中每轮结束等待 60 秒。**启动真实数据目录会按规则永久清理到期副本**；测试必须使用临时目录。

| 配置 | 默认 | 说明 |
| --- | --- | --- |
| `CITY_MEMORIES_CLEANUP_ENABLED` | `true` | 控制启动及周期清理，改变后重启生效 |
| `CITY_MEMORIES_CLEANUP_INTERVAL_SECONDS` | `60` | 两轮之间等待秒数，整数 1–3600 |

关闭清理不会延长回收站/上传期限，也不取消中断接收状态恢复、访问校验或单实例保护。回收站保留 30×24 小时，到期立即禁止查看/恢复，物理删除失败留待重试。

清理协调未提交/过期导入、遗留临时文件、到期回收站、会话及限流资料；保留已提交导入的幂等收据，永久删除照片后也不能因重放旧请求重新生成。实例锁在关闭清理时仍保留，不手动删除锁文件。日志仅输出固定错误和汇总，不输出密钥、私人内容或完整异常；服务停机、积压或故障时不保证准点释放空间。

[每轮清理上限](src/city_memories/cleanup.py)按类别分别计算。标记到期照片、处理清理中的照片和过期批次各 100 条，处理关闭批次中的上传项和过期接收租约各 200 条，会话和限流记录各 500 条。每个私有目录完整枚举排序后轮转检查至多 200 项。缺少元数据但符合系统命名的文件至少保留 24 小时，未知名称不处理。有效租约、未到期的暂存文件和提交失败后待重试的原图受保护。

排障先核对磁盘、权限和占用，解除后重试。不手工清空 `originals/`、`staging/` 或修改数据库。参阅[照片清理顺序](../docs/04-数据库设计.md#3-从导入到清理)、[离线备份与恢复](#离线备份与恢复)及[历史验证](https://github.com/Staid-hhq/city-memories/blob/0d4ab111c64f83a087f2fc1695b7e4fc4d892029/docs/reports/v1/t10-cleanup-verification.md)。

## 离线备份与恢复

`python -m city_memories.backup` 提供 `create`、`verify`、`restore`，没有网页入口。使用项目 Python，先正常停止后端，再按[备份指南](../docs/current/guides/backup-restore.md)选择实际数据目录、工作区外全新目标并校验。

备份保留有效照片和未到期回收站，不携带 `.env`、认证密钥或旧会话；恢复保留账号密码哈希、原图、关系、文字和顺序，期限不重置。工具接受第一版和当前迁移版本并保留源 schema，不自动升级恢复结果。不覆盖或合并旧资料，不内置加密、定时任务或自动轮换。

## 测试与检查

接口、持久化与跨端回归的通过条件见 [07 测试与验收方案](../docs/07-测试与验收方案.md#2-核心业务通过条件)。

已有项目环境时执行：

```powershell
& .\.venv\Scripts\python.exe -m ruff check .
& .\.venv\Scripts\python.exe -m pytest -q
```

测试使用临时数据库；`test_process_restart.py` 会在临时端口启动真实 Uvicorn。`tests/serve_e2e.py` 仅供前端隔离回归，不能用作日常服务入口。前端测试和独立端口说明见[前端 README](../frontend/README.md#隔离测试)。

已有可用环境无需为运行测试重装全局包；使用模块入口可避开某些环境对 `pytest.exe` 包装器的限制。结果、截图和运行库留在忽略目录，实际通过项及未测范围只记录在对应交付报告中。
