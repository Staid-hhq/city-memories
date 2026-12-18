# 本轮重构文档

正式前端已接入三入口首页和独立城市地图。从首页可进入「城市地图」「我的相册」或「添加照片」，在地图上可按城市回看年份和照片。[查看流程和页面预览](user-flows-and-prototype.md) · [打开离线原型](prototype/index.html)

| 文档或记录 | 当前进度 |
| --- | --- |
| [01 产品需求说明](../01-产品需求说明.md) | 现行产品范围与业务规则。首页改版的 [AC-01 至 AC-08 验收场景](requirements.md#怎样验收前端)单独保留。 |
| [用户流程与页面原型](user-flows-and-prototype.md) | 原型和正式前端均可走查三入口、地图选城、首次保存和逐级返回。 |
| [02 系统架构设计](../02-系统架构设计.md) | 现行运行架构、模块分工、地图与相册的数据来源、原图保存及失败重试。 |
| [03 开发环境配置](../03-开发环境配置.md) | 首次安装与迁移、日常开发、构建预览和连接检查。专项命令见[前端](../../frontend/README.md)和[后端](../../backend/README.md)。 |
| [04 数据库设计](../04-数据库设计.md) | 表关系、关键约束、照片状态、版本变化与迁移兼容性。 |
| [接口契约](../current/architecture/data-api-design.md) | 联调时核对请求与响应字段、错误码及失败恢复规则。 |
| 测试与验收记录 | 已记录本机 Edge 回归。产品验收待安排，AC-08 待测改版前基线、确定耗时上限并测量新版三个入口。[前端改版记录](../current/reports/maintenance/maintenance-log.md#2026-11-29-玻璃材质首页接入正式前端) |
| 部署与运维手册 | 公开部署和跨电脑访问属于 T17，待安排。本机已有[使用手册](../current/guides/local-first-release.md)和[备份说明](../current/guides/backup-restore.md)。 |
| 发布说明与变更记录 | 本机版本变更可查[维护日志](../current/reports/maintenance/maintenance-log.md)，新版发布说明待交付时补充。 |

当前应用的使用与维护入口见[现行版本文档](../current/README.md)。全部项目文档见[总索引](../README.md)。
