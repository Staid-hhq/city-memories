# 在开发软件里启动此间集

更新于 2026-12-01。日常开发用 PyCharm 启动后端、VS Code 启动前端。下面以 Windows 上的 `D:\Workspace\city-memories` 为例，请按自己的仓库位置替换路径。

## 1. 用哪个软件

| 软件 | 打开的目录 | 用途 |
| --- | --- | --- |
| PyCharm | `D:\Workspace\city-memories` | 编辑后端，使用 **「此间集－后端」** 启动项目的 Python 服务 |
| VS Code | `D:\Workspace\city-memories\frontend` | 编辑前端，在集成终端运行 Vite 开发服务器 |
| Edge | <http://127.0.0.1:5173> | 登录并使用网页，开发和预览都使用这个地址 |

已有构建时，也可只用 PyCharm 启动预览。没有可用的 IDE 运行配置时，可用[备用 PowerShell 命令](local-first-release.md#2-这台电脑日常怎么启动)。

## 2. 日常启动：选择配置，点绿色三角

### 首次准备

1. 确认使用 Node 24、Python 3.13 和 `uv`。停止正在使用该数据目录的服务，在 `backend` 以 `uv sync --locked` 同步到 `backend\.venv`，Windows 上按手册指定 Python 3.13 的实际路径。[安装与更新步骤](local-first-release.md#3-新机器首次准备或更新后)
2. 核对 `CITY_MEMORIES_DATA_DIR` 的实际解析结果，默认是项目根目录的 `.local-data`。已有相册先做一致备份，再从 `backend` 执行 `& .\.venv\Scripts\python.exe -m alembic upgrade head`，并以 `& .\.venv\Scripts\python.exe -m alembic current` 检查迁移版本。[查看数据目录、迁移和备份步骤](local-first-release.md#3-新机器首次准备或更新后)
3. 在 `frontend` 执行 `npm ci`，按 `package-lock.json` 安装依赖。准备完成后，可直接走开发模式。需要构建预览时再执行 `npm run build`。

普通重启直接使用下面的启动方式。依赖或数据库迁移有变化时，按手册的更新分流表处理。

### 双 IDE 日常开发

1. PyCharm 打开整个 `D:\Workspace\city-memories`，在右上角选择 **「此间集－后端」**，点击绿色运行按钮。等待运行窗口出现 `Application startup complete`。
2. VS Code 打开 `D:\Workspace\city-memories\frontend`，选择“终端 → 新建终端”，确认当前目录为 `frontend`，运行命令。

   ```powershell
   npm run dev -- --strictPort
   ```

3. 看到 `http://127.0.0.1:5173/` 后，在 Edge 打开 <http://127.0.0.1:5173>。已有账号直接登录，首次使用自行注册。修改前端时 Vite 会热更新或刷新页面。修改后端代码或根目录配置后，在 PyCharm 重新运行后端。

PyCharm 的共享配置从 `.run/` 加载。刚拉取后没有显示时，重新同步项目文件，必要时重新打开项目。

### 本地构建预览

1. 如果 Vite 开发服务器正在运行，先在 VS Code 的终端按 `Ctrl+C`，释放 5173。
2. 继续使用 PyCharm 中运行的后端；如果还没有启动，运行 **「此间集－后端」**。在 VS Code 的 `frontend` 终端执行以下命令。

   ```powershell
   npm run build
   if ($LASTEXITCODE -ne 0) { throw '前端构建失败' }
   npm run start:local
   ```

3. 前后端就绪后，在 Edge 打开 <http://127.0.0.1:5173>。前端修改后重新构建，成功后在已有预览页按 `Ctrl+F5`。回到开发模式时，先停止占用 5173 的预览，再启动 VS Code 的前端开发服务器。

两个服务都未运行时，也可以只用 PyCharm。先运行 **「此间集－前端构建」**，确认退出码为 0，再运行 **「此间集－启动」**，同时启动后端和构建预览。

## 3. 停止与下次再开

先保存文字并确认照片上传已提交，等待正在处理的操作结束。用双 IDE 时，在 VS Code 的运行终端按 `Ctrl+C` 停止前端，在 PyCharm 的后端“运行”窗口点红色方块。使用 PyCharm 复合配置时，在“运行”窗口分别停止前后端。等待后端显示 `Application shutdown complete`、进程退出后再关闭 IDE。

Windows 的 npm 包装进程停止时可能短暂显示“终止批处理操作吗 (Y/N)?”，随后退出代码为 1；这是主动停止的结果，不表示启动失败。本机实测前端端口已释放；判断启动是否失败要看点击停止前的日志。若该提示一直停留，可在该运行窗口输入 `Y` 并回车，然后确认进程退出。

切换开发和预览时，先停旧前端。已运行且配置相同的后端可继续用。两个前端模式共用 5173，后端使用 8000，各保留一个实例。复合启动中一项失败时，检查另一项是否仍在运行。关闭网页后，服务会继续运行。

## 4. 四个配置分别做什么

| 运行配置 | 用途 | 对应文件 |
| --- | --- | --- |
| 此间集－启动 | 同时启动后端和构建预览 | [local.run.xml](../../../.run/local.run.xml) |
| 此间集－后端 | 项目 Python 环境以模块方式运行 Uvicorn，工作目录 `backend` | [backend.run.xml](../../../.run/backend.run.xml) |
| 此间集－前端 | 在 `frontend` 执行 `npm run start:local`，读取已有 `dist` | [frontend.run.xml](../../../.run/frontend.run.xml) |
| 此间集－前端构建 | 执行 `npm run build`，检查类型并生成页面，成功后正常退出 | [build.run.xml](../../../.run/build.run.xml) |

## 5. 解释器与常见问题

- Python 配置已经指向 **项目自己的** `backend\.venv\Scripts\python.exe`，工作目录为 `backend`。不要改成本机裸 `python`（它可能指向 MSYS2），也不要创建第二个虚拟环境。其他操作系统需自行调整解释器路径。
- 本机 Node 位于 `D:\SDK\Node\node.exe`，npm 位于 `D:\SDK\Node\npm.cmd`。VS Code 集成终端找不到 `npm` 或 PowerShell 阻止 `npm.ps1` 时，可使用同一安装的 `npm.cmd`。PyCharm 找不到 Node 时，在“设置 → 语言和框架 → Node.js”选择现有运行时。
- 如果提示找不到 `uvicorn` 或 `city_memories`，先核对上面的 Python 路径，再按本地手册从锁文件同步项目环境，不要全局 `pip install`。
- 如果出现端口占用，核对是哪个窗口在运行。5173 通常是上一个前端模式，8000 通常是已运行的后端。使用现有实例，或正常停止已确认属于本项目的旧实例再启动。
- 如果页面显示“服务暂时不可用”“暂时无法连接此间集”“服务响应无法识别”或“连接等待超时”，展开“查看本机启动步骤”，核对前后端两个运行窗口：后端需 `Application startup complete`，前端需 `http://127.0.0.1:5173/`。确认正常后点“重新连接”；页面不能仅凭一次请求失败确定后端没启动。
- 首次登录状态核对超过 15 秒会提示超时；等待时也能点“重新连接”，只会取消旧的核对请求再尝试，不替你启动服务或重复保存。登录后的“重新核对登录状态”只核对会话，未保存内容仍须自行保存。
- 如果改完前端仍显示旧页面，先确认当前运行的是 `dev` 还是 `start:local`。预览模式需要重新构建，再按 `Ctrl+F5` 刷新；开发模式检查 Vite 终端报错及当前目录。
- 如果 IDE 中没有 npm 运行类型，直接在终端使用[备用 PowerShell 启动方式](local-first-release.md#2-这台电脑日常怎么启动)，目录和命令相同。

共享运行配置使用 `$PROJECT_DIR$`，不包含本机账号或密钥。个人 IDE 布局、历史等仍在忽略的 `.idea/`；不要把整份 `.idea` 上传。

## 6. 数据和安全边界

运行按钮与原命令启动的是同一个应用：继续使用根目录私有 `.env` / `CITY_MEMORIES_` 环境变量及配置的数据目录，**不会创建测试账号，不会清空数据库**。环境变量优先于 `.env`，不要在日常配置中保留测试用数据路径。

正常后端启动仍会按现有规则恢复未完成状态，并清理已到期回收站等资料；这不是备份功能。私人照片、数据库、Key 仍留本机。测试必须使用隔离数据，不把日常配置当测试入口。

服务只监听本机，不开防火墙、不创建开机启动、不改安全软件设置；Vite 预览不适用于公网部署。备份和恢复继续看[备份指南](backup-restore.md)。

参考：[JetBrains 共享运行配置](https://www.jetbrains.com/help/pycharm/run-debug-configuration.html)、[Python 配置](https://www.jetbrains.com/help/pycharm/run-debug-configuration-python.html)、[npm 配置](https://www.jetbrains.com/help/pycharm/run-debug-configuration-npm.html)、[复合运行配置](https://www.jetbrains.com/help/pycharm/run-debug-multiple.html)。
