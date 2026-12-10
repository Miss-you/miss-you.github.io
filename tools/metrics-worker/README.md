# YDD Tool Metrics Worker (Cloudflare Worker + D1)

博客工具台（`yousali.com/tools/*`）通用的轻量匿名埋点与 AB 实验后端。

- **零第三方脚本 / 零 Cookie**：仅接收前端 `sendBeacon` 发出的匿名事件（不采集答题具体选项或个人身份）。
- **单表通用**：所有工具共用 `tool_events`，通过 `tool`、`experiment`、`variant` 隔离。

## 5 分钟上线步骤

在 `tools/metrics-worker/` 目录下执行：

```bash
cd /Users/lihui/Documents/GitHub/miss-you.github.io/tools/metrics-worker

# 1. 登录 Cloudflare（会弹出浏览器授权）
npx wrangler login

# 2. 创建 D1 数据库，把输出的 database_id 填进 wrangler.toml
npx wrangler d1 create ydd-tool-metrics

# 3. 初始化表结构
npx wrangler d1 execute ydd-tool-metrics --remote --file=schema.sql

# 4. 部署 Worker（自动绑定自定义域名 metrics.yousali.com）
npx wrangler deploy
```

部署完成后验证健康检查：

```bash
curl -i https://metrics.yousali.com/health
# 返回 200 ok 即可
```

## 拉取 AB 实验报表

```bash
cd /Users/lihui/Documents/GitHub/miss-you.github.io/tools/metrics-worker
npx wrangler d1 execute ydd-tool-metrics --remote --file=queries/ab-report.sql
```

## 安全与限流配置

- 生产环境仅允许 `https://yousali.com` 与 `https://www.yousali.com` 的 `Origin`；本地调试时可通过 `npx wrangler dev --var ALLOW_LOCAL_ORIGINS:1` 临时开启 `localhost:1319`。
- 建议在 Cloudflare Dashboard（Zone → Security → WAF → Rate limiting rules）为 `metrics.yousali.com/v1/event` 配置按 IP 的速率限制（例如 60 秒内超过 60 次 `POST` 返回 `429`），或绑定 Cloudflare Worker `RATE_LIMITER`。

## 前端 AB 调试方式

- 强制体验完整版：`https://yousali.com/tools/workstyle-quiz/?v=full`
- 强制体验极简版：`https://yousali.com/tools/workstyle-quiz/?v=short`
- 不带参数时：首次访问按 50% / 50% 随机分桶并持久化到 `localStorage`（带 `?v=` 强制访问的事件会自动标 `forced: true`，在 `ab-report.sql` 里默认剔除，不污染正式实验数据）。
