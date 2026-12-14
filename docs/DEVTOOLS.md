# 微信开发者工具调试指南

项目同时保留两套本地调试方式，按场景选用：

## 方式 A：`wechatide-skill`（推荐，适合完整联调与截图验收）

位于 `.agent/skills/wechatide-skill/`（`.claude/skills/wechatide-skill` 通过软链接指向前者），提供模拟器截图、console/network 日志、自动化交互、编译验证与环境检测。

## 方式 B：`wechat-devtools` MCP（`scripts/devtools-mcp.mjs`）

已在 `.claude/settings.json` 注册，底层依赖 `miniprogram-automator`。

**前置条件**：
1. 微信开发者工具 → 设置 → 安全设置 → 开启**服务端口**
2. 已在开发者工具中打开本项目根目录

**MCP 工具集**：
- `devtools_connect` / `devtools_disconnect` — 连接与断开自动化 WebSocket
- `devtools_navigate` — 跳转到目标页面（如 `/package-tools/cpu-sched/cpu-sched`）
- `devtools_logs` — 读取控制台日志与运行时异常
- `devtools_get_data` / `devtools_call_method` — 读取页面 `data` 或触发页面方法
- `devtools_screenshot` / `devtools_system_info` — 截屏与获取环境信息

## 方式 C：CLI 常用命令

```bash
CLI=/Applications/wechatwebdevtools.app/Contents/MacOS/cli

$CLI islogin                                  # 检查登录状态
$CLI open --project .                         # 打开项目
$CLI auto --project . --auto-port 9420        # 启动自动化端口
$CLI preview --project .                      # 生成预览二维码
$CLI cache --clean all --project .            # 清理编译缓存
```
