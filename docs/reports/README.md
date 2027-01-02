# 验证与交付记录

当前任务状态见 [10 开发计划与进度](../10-开发计划与进度.md)。各阶段报告可通过[精简前的完整报告索引](https://github.com/Staid-hhq/city-memories/blob/0d4ab111c64f83a087f2fc1695b7e4fc4d892029/docs/reports/README.md)逐项查阅。历史测试条件、通过项和未测范围以当时记录为准。

## 准备阶段

保留早期地图、账号存储、原图显示的可行性记录，以及可点击原型的 Edge 复查。[准备阶段报告](https://github.com/Staid-hhq/city-memories/tree/0d4ab111c64f83a087f2fc1695b7e4fc4d892029/docs/reports/preparation)

## 第一版（T01–T16）

按任务编号记录账号、相册、原图导入与整理、回收恢复、备份及地图接入。T14 是实际 Edge 连续流程，T15 是合成原图规模和双账号验证，T16 是构建版空库交付。[第一版报告](https://github.com/Staid-hhq/city-memories/tree/0d4ab111c64f83a087f2fc1695b7e4fc4d892029/docs/reports/v1)

专项记录 · [T01 工程基础与首次验证](https://github.com/Staid-hhq/city-memories/blob/0e260f3e9f0cdea1e93b033283e384277f0b44b9/docs/current/planning/development-plan.md#t01-工程基础2026-09-22) · [T11 离线备份与恢复验证](https://github.com/Staid-hhq/city-memories/blob/0d4ab111c64f83a087f2fc1695b7e4fc4d892029/docs/reports/v1/t11-backup-verification.md)

## 第二版

[2026-12-28 · V2 最终验收汇总](2026-12-28-v2-acceptance.md)　7 项功能问题已修复并通过复测，本机核心流程与浏览细节通过。首页 AC-01 新用户首次选择待验。

[2026-12-28 · V2 最终核心流程与首页真人体验验收](2026-12-28-v2-final-core.md)　核心流程通过。首页复测 6 次选择均符合预期，新用户首次选择待验证。

[2026-12-28 · V2 手册核对与最终自动化回归](2026-12-28-v2-final-regression.md)　复核重新选图、损坏图片和队列恢复，记录修复后的前后端、Edge 与本机构建版检查结果。

[2026-12-28 · V2 第三阶段修复与复测](2026-12-28-v2-home-layout.md)　长用户名完整换行，桌面和窄屏均可在首屏看到三个入口。

[2026-12-27 · V2 第二阶段修复与复测](2026-12-27-v2-browsing-fixes.md)　关闭原图后一步后退，排序后同步封面，分页失败可见提示并能重试回到原位置。

[2026-12-27 · V2 第一阶段修复与复测](2026-12-27-v2-safety.md)　重复照片只在组内翻页，有未保存的导入草稿时主动退出需确认。

[2026-12-27 · V2 整体功能验收](2026-12-27-v2-overall.md)　记录导入到备份恢复的连续操作、账号隔离，以及重复照片翻页、导入草稿和自动封面问题。

[2026-12-27 · V2-04 浏览细节验收](2026-12-27-v2-browsing.md)　记录筛选、空状态、原图与返回路径，以及 3 项待处理问题的复现步骤。

[2026-12-26 · V2 验收准备与自动化回归](2026-12-26-v2-automation.md)　记录旧版合成样本、后端与 Edge 回归结果、依赖警告和待验范围。

[第二版历史报告](https://github.com/Staid-hhq/city-memories/tree/0d4ab111c64f83a087f2fc1695b7e4fc4d892029/docs/reports/v2)包括独立相册、静态中国市级地图、浏览和界面改进，以及账号专项。

数据库升级与旧备份兼容验证见 [V2-01 相册库交付记录](https://github.com/Staid-hhq/city-memories/blob/0d4ab111c64f83a087f2fc1695b7e4fc4d892029/docs/reports/v2/2026-10-21-v2-album-library.md)。

账号专项 · [密码规则](https://github.com/Staid-hhq/city-memories/blob/0d4ab111c64f83a087f2fc1695b7e4fc4d892029/docs/reports/v2/2026-11-07-account-password.md) · [认证等待与恢复](https://github.com/Staid-hhq/city-memories/blob/0d4ab111c64f83a087f2fc1695b7e4fc4d892029/docs/reports/v2/2026-11-07-auth-recovery.md) · [表单错误提示](https://github.com/Staid-hhq/city-memories/blob/0d4ab111c64f83a087f2fc1695b7e4fc4d892029/docs/reports/v2/2026-11-07-auth-fields.md) · [改密与会话撤销](https://github.com/Staid-hhq/city-memories/blob/0d4ab111c64f83a087f2fc1695b7e4fc4d892029/docs/reports/v2/2026-11-07-password-change.md)

## 首页改版

[2026-12-28 · 首页首次选择复测](2026-12-28-v2-final-core.md#1-首页首次选择)　记录首轮更正、同一参与者复测结果与待验范围。

[2026-12-27 · V2 首页功能与交互验收](2026-12-27-v2-home.md)　含首屏布局复现、地图与相册联动、换号隔离及新旧入口耗时。

[交互原型与评审步骤](../prototype/README.md)保留设计过程。[正式页面 Edge 回归](maintenance-log.md#2026-11-29-玻璃材质首页接入正式前端)记录了三入口和独立地图接入时的验证结果。产品验收按 [AC-01 至 AC-08](../07-测试与验收方案.md#3-首页改版验收)单独记录，进度见[近期任务](../10-开发计划与进度.md#1-近期任务)。

## 文档归档

以下原文保存在固定 Git 提交中，便于查阅当时的决策和验收条件。现行说明见[文档索引](../README.md)。

| 归档内容 | 原文 |
| --- | --- |
| 旧版产品与架构 | [项目定位](https://github.com/Staid-hhq/city-memories/blob/4ee8e06f6079a843751700a61a56f41e9ccace6b/docs/current/product/project-brief.md) · [技术架构与地图](https://github.com/Staid-hhq/city-memories/blob/4ee8e06f6079a843751700a61a56f41e9ccace6b/docs/current/architecture/tech-stack.md) |
| 首页改版 | [三入口设计依据](https://github.com/Staid-hhq/city-memories/blob/4ee8e06f6079a843751700a61a56f41e9ccace6b/docs/refactor/requirements.md) · [原评审流程](https://github.com/Staid-hhq/city-memories/blob/4ee8e06f6079a843751700a61a56f41e9ccace6b/docs/refactor/user-flows-and-prototype.md) |
| 目录合并前的导航 | [现行版本索引](https://github.com/Staid-hhq/city-memories/blob/4ee8e06f6079a843751700a61a56f41e9ccace6b/docs/current/README.md) · [重构索引](https://github.com/Staid-hhq/city-memories/blob/4ee8e06f6079a843751700a61a56f41e9ccace6b/docs/refactor/README.md) · [PyCharm 配置原文](https://github.com/Staid-hhq/city-memories/blob/4ee8e06f6079a843751700a61a56f41e9ccace6b/docs/current/guides/ide-startup.md) |
| 任务依赖与原始完成条件 | [重构前的任务清单](https://github.com/Staid-hhq/city-memories/blob/0e260f3e9f0cdea1e93b033283e384277f0b44b9/docs/current/planning/development-plan.md#第一版任务清单) |

## 项目维护

[2027-01-02 V3 地图足迹确认与全局搜索讨论](maintenance-log.md#2027-01-02-v3-地图足迹确认与全局搜索讨论)

[2027-01-01 V3 图片处理确认与地图足迹讨论](maintenance-log.md#2027-01-01-v3-图片处理确认与地图足迹讨论)

[2027-01-01 V3 数据保存方式确认与图片处理讨论](maintenance-log.md#2027-01-01-v3-数据保存方式确认与图片处理讨论)

[2027-01-01 V3 后端设计确认与数据库关系讨论](maintenance-log.md#2027-01-01-v3-后端设计确认与数据库关系讨论)

[2027-01-01 V3 前端选型确认与后端架构讨论](maintenance-log.md#2027-01-01-v3-前端选型确认与后端架构讨论)

[2027-01-01 V3 首轮架构确认与前端选型讨论](maintenance-log.md#2027-01-01-v3-首轮架构确认与前端选型讨论)

[2027-01-01 V3 界面设计确认与技术架构梳理](maintenance-log.md#2027-01-01-v3-界面设计确认与技术架构梳理)

[2026-12-31 V3 第三轮确认与全站交互复核](maintenance-log.md#2026-12-31-v3-第三轮确认与全站交互复核)

[2026-12-31 V3 城市足迹确认与第三轮设计评审](maintenance-log.md#2026-12-31-v3-城市足迹确认与第三轮设计评审)

[2026-12-31 V3 旅行确认与城市足迹评审](maintenance-log.md#2026-12-31-v3-旅行确认与城市足迹评审)

[2026-12-31 V3 四项交互确认与旅行页面评审](maintenance-log.md#2026-12-31-v3-四项交互确认与旅行页面评审)

[2026-12-31 V3 视觉规范确认与桌面端复盘](maintenance-log.md#2026-12-31-v3-视觉规范确认与桌面端复盘)

[2026-12-31 V3 页面状态确认与全站视觉评审](maintenance-log.md#2026-12-31-v3-页面状态确认与全站视觉评审)

[2026-12-30 V3 登录引导确认与页面状态评审](maintenance-log.md#2026-12-30-v3-登录引导确认与页面状态评审)

[2026-12-30 V3 外观确认与登录引导评审](maintenance-log.md#2026-12-30-v3-外观确认与登录引导评审)

[2026-12-30 V3 个人中心确认与外观评审](maintenance-log.md#2026-12-30-v3-个人中心确认与外观评审)

[2026-12-30 V3 搜索确认与个人中心评审](maintenance-log.md#2026-12-30-v3-搜索确认与个人中心评审)

[2026-12-30 V3 导入确认与全局搜索评审](maintenance-log.md#2026-12-30-v3-导入确认与全局搜索评审)

[2026-12-30 V3 重复照片核对确认与导入评审](maintenance-log.md#2026-12-30-v3-重复照片核对确认与导入评审)

[2026-12-30 V3 照片详情确认与重复照片评审](maintenance-log.md#2026-12-30-v3-照片详情确认与重复照片评审)

[2026-12-30 V3 照片浏览确认与详情评审](maintenance-log.md#2026-12-30-v3-照片浏览确认与详情评审)

[2026-12-30 V3 足迹布局确认与照片页面评审](maintenance-log.md#2026-12-30-v3-足迹布局确认与照片页面评审)

[2026-12-30 V3 设计目录精简与足迹评审](maintenance-log.md#2026-12-30-v3-设计目录精简与足迹评审)

[2026-12-30 V3 浅色风格确认与旅行页面评审](maintenance-log.md#2026-12-30-v3-浅色风格确认与旅行页面评审)

[2026-12-30 V3 概念图归档与首页对比](maintenance-log.md#2026-12-30-v3-概念图归档与首页对比)

[2026-12-30 V3 首版需求确认与界面讨论](maintenance-log.md#2026-12-30-v3-首版需求确认与界面讨论)

[2026-12-30 V3 旧影集与旅行记录](maintenance-log.md#2026-12-30-v3-旧影集与旅行记录)

[2026-12-30 V3 注册引导与个人导出](maintenance-log.md#2026-12-30-v3-注册引导与个人导出)

[2026-12-30 V3 全局搜索与组合筛选](maintenance-log.md#2026-12-30-v3-全局搜索与组合筛选)

[2026-12-30 V3 首页与旅行回忆](maintenance-log.md#2026-12-30-v3-首页与旅行回忆)

[2026-12-30 V3 地图定位与位置隐私](maintenance-log.md#2026-12-30-v3-地图定位与位置隐私)

[2026-12-30 V3 重复照片与回收站](maintenance-log.md#2026-12-30-v3-重复照片与回收站)

[2026-12-30 V3 导入草稿与批量整理](maintenance-log.md#2026-12-30-v3-导入草稿与批量整理)

[2026-12-30 V3 年份与城市足迹](maintenance-log.md#2026-12-30-v3-年份与城市足迹)

[2026-12-30 V3 照片转移与恢复](maintenance-log.md#2026-12-30-v3-照片转移与恢复)

[2026-12-29 V3 旅行归属与日期](maintenance-log.md#2026-12-29-v3-旅行归属与日期)

[2026-12-29 V3 产品需求整理](maintenance-log.md#2026-12-29-v3-产品需求整理) · [V3 需求与待讨论事项](../v3/01-产品需求说明.md)

[2026-12-24 文档一致性总检](maintenance-log.md#2026-12-24-文档一致性总检) · [根目录文档整理](maintenance-log.md#2026-12-22-根目录文档整理) · [文档目录合并与归档](maintenance-log.md#2026-12-22-文档目录合并与归档)

[01 产品需求说明](maintenance-log.md#2026-12-18-产品需求整理) · [02 系统架构设计](maintenance-log.md#2026-12-19-系统架构整理) · [03 开发环境配置](maintenance-log.md#2026-12-19-开发环境整理) · [04 数据库设计](maintenance-log.md#2026-12-19-数据库设计整理) · [05 界面与交互设计](maintenance-log.md#2026-12-19-前端设计整理) · [06 接口设计与联调](maintenance-log.md#2026-12-19-接口与联调整理)

[05 与 06 设计文档整合](maintenance-log.md#2026-12-19-界面与接口设计整合) · [07 测试与验收方案](maintenance-log.md#2026-12-20-测试与验收方案整理) · [08 用户使用手册](maintenance-log.md#2026-12-20-用户使用手册整理) · [09 部署与运维指南](maintenance-log.md#2026-12-20-部署与运维指南整理) · [10 开发计划与进度](maintenance-log.md#2026-12-21-开发计划与进度整理)

[2026-12-12 添加与移动照片共用选城](maintenance-log.md#2026-12-12-添加与移动照片共用选城)及更早的功能、原型和接口调整见[完整维护日志](maintenance-log.md)。
