# 此间集前端

React + TypeScript + Vite 工程，依赖版本以 [package.json](package.json) 和锁文件为准。用 VS Code 打开 `frontend/`，在集成终端执行本页命令。首次安装、后端启动与前端模式切换见 [03 开发环境配置](../docs/03-开发环境配置.md)，用户操作见[功能指南](../docs/current/guides/user-guide.md)。

## 从哪里读代码

| 位置 | 职责 |
| --- | --- |
| [src/main.tsx](src/main.tsx)、[src/app/App.tsx](src/app/App.tsx) | 挂载页面、登录/注册、会话与连接状态、账号切换清理 |
| `src/features/albums/` | 三入口首页、城市选择、城市相册库、年份影集和地图页的本人足迹与最近整理 |
| `src/features/imports/` | 统一添加照片、批次队列与重试；保留旧单张任务恢复 |
| `src/features/account/` | 登录后的修改密码表单、错误反馈及未知结果转登录核对 |
| `src/features/map/` | 公共中国地图、城市定位、交互与资料加载 |
| `src/features/photos/`、`src/features/trash/` | 原图查看、文字/顺序/移动、重复查看和回收恢复 |
| `src/shared/`、`src/styles/` | API 请求、共享操作提示及全站样式 |
| [public/map-data/NOTICE.md](public/map-data/NOTICE.md) | 地图来源、固定版本和许可 |
| `tests/`、`scripts/` | 业务/交付/规模测试，以及隔离分组启动器 |

完整逐文件说明见[文件导航](../docs/file-guide.md#前端)。

## 开发时先看什么

路由、返回位置、布局和异常处理统一见 [05 界面与交互设计](../docs/05-界面与交互设计.md)。调整实现时，重点核对以下边界。

| 改动范围 | 源码与注意事项 |
| --- | --- |
| 导航与刷新 | [Journal.tsx](src/features/albums/Journal.tsx) 管理登录后的相册路由。[pageHooks.ts](src/features/albums/pageHooks.ts) 处理请求取消、数据变化通知和入口标题聚焦。旧选城书签和单张导入仍有兼容入口 |
| 城市与照片 | [PhotoCityPicker.tsx](src/features/albums/PhotoCityPicker.tsx) 分别读取本人足迹 `/me/atlas` 和公共城市搜索 `/cities?q=…`。保留两组独立重试。写入前按[照片与影集版本](../docs/04-数据库设计.md#4-版本与并发修改)核对最新资料 |
| 注册与登录 | [passwords.ts](src/shared/passwords.ts) 与后端的新密码规则一致，登录兼容旧密码。[authFields.ts](src/shared/authFields.ts) 维护字段校验和注册错误白名单，通用登录错误在表单级显示 |
| 认证与改密 | [auth.ts](src/shared/auth.ts) 的 15 秒总期限覆盖 CSRF 准备和响应正文，照片请求与上传另行处理。[改密](src/features/account/PasswordChange.tsx)带上 `expected_user_id` 防止跨标签换号误改，结果未知时不自动重放 |

页面通过 [api.ts](src/shared/api.ts) 访问同源 `/api/v1`。字段、请求顺序和失败重试见 [06 接口设计与联调](../docs/06-接口设计与联调.md)，历史测试结果见[报告索引](../docs/current/reports/README.md)。

## 常用命令

| 命令 | 用途 |
| --- | --- |
| `npm ci` | 首次准备或锁文件变化时安装锁定依赖，日常不重复执行 |
| `npm run dev -- --strictPort` | 源码开发与即时刷新，默认本机 5173 |
| `npm run build` | TypeScript 检查并生成 `dist/` |
| `npm run start:local` | 在 127.0.0.1:5173 预览已构建页面，不自动重新构建 |
| `npm run lint` | 检查源码、测试与配置 |
| `npm run test:e2e` | 默认六组隔离回归 |
| `npm run test:delivery` | 构建后使用全新空库验收 |
| `npm run test:scale` | 显式重量级规模验证，先读[工具说明](../validation/scale/README.md) |

开发服务器与构建预览共用 5173。页面可以打开但无法访问后端时，先[检查两端连接](../docs/03-开发环境配置.md#4-验证与排障)。

## 隔离测试

按 [07 测试与验收方案](../docs/07-测试与验收方案.md)选择回归范围。首页改版的[产品验收](../docs/07-测试与验收方案.md#3-首页改版验收)还需核对首次选择、独立冷启动请求和入口耗时。

测试需要本机 Microsoft Edge、项目 Python 环境及空闲端口，使用临时库和合成照片，不复用日常服务。默认六组为“既有业务 / 认证专项 / 导入 / 地图 / 连续流程 / 首页与相册”，每组重建独立服务；不要合并后削弱正式限流。认证专项包含字段提示、修改密码与异常恢复，覆盖真实提交后响应丢失，不挤占其他组的认证配额。

| 目录 | 覆盖 |
| --- | --- |
| `tests/e2e/` | 账号、导入、整理、地图、相册与连续流程；含少量纯队列/几何规则检查 |
| `tests/delivery/` | 构建资源、深链接、代理与端口冲突；交付配置同时复用连续流程 |
| `tests/scale/` | 400/3000 张与两账号并发等规模验证，不进入默认回归 |

在独立测试终端使用空闲端口，避免与日常 5173/8000 冲突。例如只验证认证：

```powershell
$env:CITY_MEMORIES_E2E_FRONTEND_PORT = '5274'
$env:CITY_MEMORIES_E2E_BACKEND_PORT = '8174'
try {
    npm run test:e2e -- tests/e2e/auth.spec.ts
    if ($LASTEXITCODE -ne 0) { throw '认证回归未通过' }
} finally {
    Remove-Item Env:CITY_MEMORIES_E2E_FRONTEND_PORT, Env:CITY_MEMORIES_E2E_BACKEND_PORT -ErrorAction SilentlyContinue
}
```

完整回归使用 `npm run test:e2e`，构建版使用 `npm run test:delivery`，两者都支持上述端口覆盖。默认回归的 Edge 无头运行，设置 `CITY_MEMORIES_EDGE_HEADED=1` 可显示窗口；交付验收使用可见 Edge。

测试结果写入忽略目录，可按工具说明重新生成；不提交截图、运行数据库、Cookie 或网络 trace。实际通过项与未测范围以各次报告为准。
