# 验证工具索引

常规测试在前后端各自的 `tests/`，按[测试与验收方案](../docs/07-测试与验收方案.md)选择范围。以下两项使用独立数据库和合成样本，历次交付结论见[报告索引](../docs/current/reports/README.md)。

| 目录 | 阶段与用途 | 运行注意 |
| --- | --- | --- |
| [local-delivery/](local-delivery/README.md) | T16 构建版空库验收，当前交付工具 | 通过前端 `npm run test:delivery` 使用；仅合成资料 |
| [scale/](scale/README.md) | T15 原图规模、并发、内存与离线审计 | 单独运行。首次生成完整样本需超过 40 GiB 可用空间 |

## 历史原型与探针

四组工具及各自的运行说明保存在同一个 Git 提交中。

| 工具 | 可复现的内容 |
| --- | --- |
| [早期旅行手帐原型](https://github.com/Staid-hhq/city-memories/tree/c4f8f491dbad1e6966710f94f276ed9d085ff1ca/prototype/travel-journal) | 页面交互和城市映射。完整地图依赖在线服务，原始演示照片来自当时的本机样本。 |
| [T12 地图方案](https://github.com/Staid-hhq/city-memories/tree/c4f8f491dbad1e6966710f94f276ed9d085ff1ca/validation/map-plan) | 使用旧原型的地图适配器验证 27 项合成目录与几何规则。另有使用地图 Key 的在线核验。 |
| [地图 API 探针](https://github.com/Staid-hhq/city-memories/tree/c4f8f491dbad1e6966710f94f276ed9d085ff1ca/validation/map-probe) | 用 Edge 和地图 Key 复核当时的在线 SDK 与底图。 |
| [原图加载探针](https://github.com/Staid-hhq/city-memories/tree/c4f8f491dbad1e6966710f94f276ed9d085ff1ca/validation/gallery-probe) | 用 Edge 和指定的本机照片样本复核早期原图分页与加载。 |

本地 Git 历史包含该提交时，可在仓库根目录执行以下 PowerShell 命令。选一个尚未使用的相邻目录，检出历史文件后用 Node 运行 T12 离线用例。这组用例使用合成数据和模拟网络响应，只依赖 Node 内置模块。

```powershell
git worktree add --detach ..\city-memories-history c4f8f491dbad1e6966710f94f276ed9d085ff1ca
if ($LASTEXITCODE -ne 0) { throw '历史工作树创建失败' }
node --test ..\city-memories-history\validation\map-plan\map-plan.test.mjs
```

现行地图生成工具仍从 `validation/map-plan/results/map-sources/` 复用按 SHA256 校验的公共源文件。旧探针的本机配置、原图样本和运行结果均留在原位置，不随 Git 归档分发。[地图生成工具](../scripts/build-china-map-data.py)
