# T16 本地构建版交付验收

从项目 `frontend` 目录执行 `npm run test:delivery`。需要现有 Python 3.13 项目虚拟环境、锁定前端依赖和 Microsoft Edge。前端默认使用 5173，后端默认使用 8000，可按[隔离测试说明](../../frontend/README.md#隔离测试)指定其他空闲端口。测试不复用已有服务或用户的 Edge 配置，指定端口被占用时直接失败。

命令重建 `dist/`，启动 Vite 预览和正式 FastAPI 应用。[测试服务](serve.py)在 `results/t16-runtime-*/` 创建隔离库，迁移后核对账号、影集和照片数均为 0。测试禁用旧版在线地图密钥，保留静态地图、认证、上传、清理和单实例保护。

## Edge 验收范围

1. **[构建与访问](../../frontend/tests/delivery/local.spec.ts)**　检查空库、迁移版本、浏览器版本、深链接刷新和 API 代理。HTML、JS、CSS 和公开市界 JSON 须与 `dist/` 一致，无开发客户端或外网请求。未登录请求 `/api/v1/auth/me` 和 `/api/v1/map/config` 均返回 `401`。同端口再次预览应以状态码 1 退出。
2. **[照片流程](../../frontend/tests/e2e/journey.spec.ts)**　在构建版空库复用 T14 用例，验证双账号注册、空影集、批量导入与哈希、文字、排序、重复照片、跨城移动、删除与恢复、账号隔离和重新登录。

`results/` 仅保留在本机。`startup.json` 记录初始空库，照片流程另建两个合成账号并导入三份照片。后续运行会覆盖同名报告和 `build-manifest.json`，每轮使用独立数据目录。数据库、密钥、Cookie、图片和日志均不提交。

T16 不覆盖 T13 在线地图、T15 规模验证、正常重启、备份故障或锁竞争。框架自行关闭测试服务，日常使用按[停机步骤](../../docs/09-部署与运维指南.md#3-停机与升级)操作。

## 静态检查

在仓库根目录打开 PowerShell，依次执行以下命令。

```powershell
& .\backend\.venv\Scripts\ruff.exe check --config backend/pyproject.toml validation/local-delivery
Set-Location .\frontend
node node_modules/typescript/bin/tsc --ignoreConfig --noEmit --target es2023 --module esnext --moduleResolution bundler --skipLibCheck --strict --types node tests/delivery/local.spec.ts playwright.delivery.config.ts
```

日常启动说明见 [03 开发环境配置](../../docs/03-开发环境配置.md)，实测结果见 [T16 报告](https://github.com/Staid-hhq/city-memories/blob/0d4ab111c64f83a087f2fc1695b7e4fc4d892029/docs/reports/v1/t16-local-delivery-verification.md)。需要清理测试库时先停服务，只处理核对过的 results 直接子目录及 `t16-isolated.txt` 的 `synthetic-only` 标记，不使用通配递归删除，不触碰 `.local-data`。
