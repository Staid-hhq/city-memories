# 此间集 · PyCharm 运行配置

先按 [03 开发环境配置](../../03-开发环境配置.md)完成依赖安装和数据库迁移。日常用 PyCharm 启动后端、VS Code 启动前端时，只需配置后端按钮。

## 首次配置 PyCharm 后端运行按钮

在 PyCharm 单独打开 `backend/`，进入「运行 → 编辑配置」，新增 **Python** 配置。将下表中的 `<仓库路径>` 换成自己的仓库根目录。

| 字段 | 值 |
| --- | --- |
| Name | 自定名称，例如 `此间集－后端` |
| Python Interpreter | `<仓库路径>\backend\.venv\Scripts\python.exe` |
| Script path / Module name | 选择 **Module name**（`module`），填写 `uvicorn` |
| Parameters | `city_memories.main:app --host 127.0.0.1 --port 8000 --no-proxy-headers --no-access-log` |
| Working directory | `<仓库路径>\backend` |

点击 **OK** 保存。下次可直接选中该配置并点击绿色运行按钮。[JetBrains Python 运行配置](https://www.jetbrains.com/help/pycharm/run-debug-configuration-python.html)

运行后等到 `Application startup complete`，再按[日常启动](../../03-开发环境配置.md#3-日常启动)打开前端。若迁移时在终端临时设置过 `CITY_MEMORIES_DATA_DIR`，请确认 PyCharm 也指向该目录。个人配置留在本机。

## 打开整个仓库时的共享配置

根目录的 `.run/` 提供以下配置。预览时先运行「此间集－前端构建」，退出码为 0 且两个服务均已停止时，再运行「此间集－启动」。复合配置不会自动构建，也不会开启开发热更新。

| 运行配置 | 用途 | 对应文件 |
| --- | --- | --- |
| 此间集－启动 | 同时启动后端和构建预览 | [local.run.xml](../../../.run/local.run.xml) |
| 此间集－后端 | 项目 Python 环境以模块方式运行 Uvicorn，工作目录 `backend` | [backend.run.xml](../../../.run/backend.run.xml) |
| 此间集－前端 | 在 `frontend` 执行 `npm run start:local`，读取已有 `dist` | [frontend.run.xml](../../../.run/frontend.run.xml) |
| 此间集－前端构建 | 执行 `npm run build`，检查类型并生成页面，成功后正常退出 | [build.run.xml](../../../.run/build.run.xml) |

[JetBrains 共享运行配置](https://www.jetbrains.com/help/pycharm/run-debug-configuration.html) · [npm 配置](https://www.jetbrains.com/help/pycharm/run-debug-configuration-npm.html) · [复合运行配置](https://www.jetbrains.com/help/pycharm/run-debug-multiple.html)

如共享配置未显示，确认打开的是仓库根目录。若找不到 `uvicorn` 或 `city_memories`，检查 Python 解释器和工作目录。若找不到 npm，确认 PyCharm 的 Node.js 运行时与终端一致。

使用复合配置时要分别停止两个服务。若其中一个启动失败，先检查另一个是否仍在运行，避免重复占用端口。

Windows 主动停止 npm 时可能提示是否终止批处理。若提示停留，输入 `Y` 并回车。此时退出码可能为 1，可结合停止前的日志和端口释放情况判断服务是否正常结束。
