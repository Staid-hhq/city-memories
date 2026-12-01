# 在开发软件里启动此间集

更新于 2026-12-01。日常开发用 PyCharm 启动后端、VS Code 启动前端。下面以 Windows 上的 `D:\Workspace\city-memories` 为例，请按自己的仓库位置替换路径。

## 1. 用哪个软件

| 软件 | 打开的目录 | 用途 |
| --- | --- | --- |
| PyCharm | `D:\Workspace\city-memories\backend` | 编辑后端，使用个人运行配置启动 Uvicorn |
| VS Code | `D:\Workspace\city-memories\frontend` | 编辑前端，在集成终端运行 Vite 开发服务器 |
| Edge | <http://127.0.0.1:5173> | 登录并使用网页，开发和预览都使用这个地址 |

打开整个仓库的 PyCharm 用户可以使用第 4 节的共享配置。也可以直接用[备用 PowerShell 命令](local-first-release.md#2-这台电脑日常怎么启动)。

## 2. 日常启动：选择配置，点绿色三角

### 首次准备

按锁文件安装前后端依赖，核对实际数据目录，在后端停止时备份已有资料并执行数据库迁移。普通重启可以直接运行。[安装与更新步骤](local-first-release.md#3-新机器首次准备或更新后)

### 首次配置 PyCharm 后端运行按钮

在 PyCharm 中打开 `backend/`。已有可用运行配置时，直接进入日常开发步骤。首次配置时，在 **运行 → 编辑配置**（**Run → Edit Configurations**）点 **+**，选择 **Python**，按下表填写。

| 字段 | 值 |
| --- | --- |
| Name | 自定名称，例如 `此间集－后端` |
| Python Interpreter | `D:\Workspace\city-memories\backend\.venv\Scripts\python.exe` |
| Script path / Module name | 选择 **Module name**（`module`），填写 `uvicorn` |
| Parameters | `city_memories.main:app --host 127.0.0.1 --port 8000 --no-proxy-headers --no-access-log` |
| Working directory | `D:\Workspace\city-memories\backend` |

点击 **OK** 保存。下次可直接选中该配置并点击绿色运行按钮。[JetBrains Python 运行配置](https://www.jetbrains.com/help/pycharm/run-debug-configuration-python.html)

### 双 IDE 日常开发

1. PyCharm 打开 `backend/`，选择已经配置的后端运行项，点击绿色运行按钮。等待运行窗口出现 `Application startup complete`。
2. VS Code 打开 `D:\Workspace\city-memories\frontend`，选择“终端 → 新建终端”，确认当前目录为 `frontend`，运行命令。

   ```powershell
   npm run dev -- --strictPort
   ```

3. 看到 `http://127.0.0.1:5173/` 后，在 Edge 打开 <http://127.0.0.1:5173>。已有账号直接登录，首次使用自行注册。修改前端时 Vite 会热更新或刷新页面。修改后端代码或根目录配置后，在 PyCharm 重新运行后端。

### 本地构建预览

1. 如果 Vite 开发服务器正在运行，先在 VS Code 的终端按 `Ctrl+C`，释放 5173。
2. 在 PyCharm 启动后端，或沿用已经运行的实例。在 VS Code 的 `frontend/` 终端运行 `npm run build`，成功后运行 `npm run start:local`。

3. 前后端就绪后，在 Edge 打开 <http://127.0.0.1:5173>。前端修改后重新构建，成功后在已有预览页按 `Ctrl+F5`。回到开发模式时，先停止占用 5173 的预览，再启动 VS Code 的前端开发服务器。

如果 PyCharm 打开的是整个仓库，也可用第 4 节的共享配置先构建，再同时启动后端和预览。

## 3. 停止与下次再开

先保存文字并确认照片上传已提交，等待正在处理的操作结束。用双 IDE 时，在 VS Code 的运行终端按 `Ctrl+C` 停止前端，在 PyCharm 的后端“运行”窗口点红色方块。使用 PyCharm 复合配置时，在“运行”窗口分别停止前后端。等待后端显示 `Application shutdown complete`、进程退出后再关闭 IDE。

Windows 的 npm 包装进程停止时可能短暂显示“终止批处理操作吗 (Y/N)?”，随后退出代码为 1；这是主动停止的结果，不表示启动失败。本机实测前端端口已释放；判断启动是否失败要看点击停止前的日志。若该提示一直停留，可在该运行窗口输入 `Y` 并回车，然后确认进程退出。

切换开发和预览时，先停旧前端。已运行且配置相同的后端可继续用。两个前端模式共用 5173，后端使用 8000，各保留一个实例。复合启动中一项失败时，检查另一项是否仍在运行。关闭网页后，服务会继续运行。

## 4. 四个配置分别做什么

以下配置来自仓库根目录的 `.run/`，供在 PyCharm 中打开整个仓库时使用。构建预览可先运行 **「此间集－前端构建」**，退出码为 0 后，在两个服务均已停止的情况下运行 **「此间集－启动」**。

| 运行配置 | 用途 | 对应文件 |
| --- | --- | --- |
| 此间集－启动 | 同时启动后端和构建预览 | [local.run.xml](../../../.run/local.run.xml) |
| 此间集－后端 | 项目 Python 环境以模块方式运行 Uvicorn，工作目录 `backend` | [backend.run.xml](../../../.run/backend.run.xml) |
| 此间集－前端 | 在 `frontend` 执行 `npm run start:local`，读取已有 `dist` | [frontend.run.xml](../../../.run/frontend.run.xml) |
| 此间集－前端构建 | 执行 `npm run build`，检查类型并生成页面，成功后正常退出 | [build.run.xml](../../../.run/build.run.xml) |

[JetBrains 共享运行配置](https://www.jetbrains.com/help/pycharm/run-debug-configuration.html) · [npm 配置](https://www.jetbrains.com/help/pycharm/run-debug-configuration-npm.html) · [复合运行配置](https://www.jetbrains.com/help/pycharm/run-debug-multiple.html)

## 5. 解释器与常见问题

- 找不到 `uvicorn` 或 `city_memories` 时，核对运行配置选用 `backend\.venv\Scripts\python.exe`，再按手册同步锁定依赖。[安装与更新步骤](local-first-release.md#3-新机器首次准备或更新后)
- 本机 Node 位于 `D:\SDK\Node\node.exe`，npm 位于 `D:\SDK\Node\npm.cmd`。VS Code 集成终端找不到 `npm` 或 PowerShell 阻止 `npm.ps1` 时，可使用同一安装的 `npm.cmd`。PyCharm 找不到 Node 时，在“设置 → 语言和框架 → Node.js”选择现有运行时。
- 在仓库根目录打开 PyCharm 后，共享配置未显示时，可重新同步项目文件或重新打开项目。
- 如果出现端口占用，核对是哪个窗口在运行。5173 通常是上一个前端模式，8000 通常是已运行的后端。使用现有实例，或正常停止已确认属于本项目的旧实例再启动。
- 如果改完前端仍显示旧页面，先确认当前运行的是 `dev` 还是 `start:local`。预览模式需要重新构建，再按 `Ctrl+F5` 刷新；开发模式检查 Vite 终端报错及当前目录。
- 浏览器连接、登录核对、数据库缺表等问题见[本地手册的排查表](local-first-release.md#6-正常停止与常见问题)。

共享运行配置使用 `$PROJECT_DIR$`，不包含本机账号或密钥。个人 IDE 布局、历史等仍在忽略的 `.idea/`；不要把整份 `.idea` 上传。

## 6. 数据和安全边界

即使 PyCharm 只打开 `backend/`，应用也从仓库根目录读取私有 `.env`，并按 `CITY_MEMORIES_` 配置选择数据目录。环境变量优先，启动前可核对当前配置指向的资料。[配置规则](local-first-release.md#5-配置规则) · [备份指南](backup-restore.md)
