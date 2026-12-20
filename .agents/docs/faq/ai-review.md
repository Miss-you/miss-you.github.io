本文件记录 `scripts/ai-review.sh`、agy、acpx 与 AI 代码审查相关的问题和错题。维护规则见 [AGENTS.md](AGENTS.md)，模块索引见 [faq.md](../faq.md)。

## 常见问题

<a id="user-location"></a>
### `User location is not supported`

- **现象**：`scripts/ai-review.sh` 运行结束但没有 `### Assessment`，输出包含 `User location is not supported`。
- **原因**：`AI_REVIEW_PROXY` 指向的代理出口节点位于 API 不支持的地区（如香港等）。
- **处理**：切换代理出口节点（例如美国节点）后重跑 `scripts/ai-review.sh`。
- **次数**：1（初始迁移自通用 agy 经验）
- **详情**：[scripts/ai-review.sh](../../../scripts/ai-review.sh)

<a id="model-not-recognized"></a>
### agy 报模型未知或超时

- **现象**：`is not recognized as a known model` 或 `did not advertise that model` 或连接超时。
- **原因**：`agy` 只读取 `HTTPS_PROXY`/`HTTP_PROXY` 环境变量，不读 macOS 系统代理；未设置可用代理时无法拉取模型列表。
- **处理**：确认本机代理已启动并可通过 `AI_REVIEW_PROXY` 访问（默认 `http://127.0.0.1:7890`），再重跑。
- **次数**：1（初始迁移自通用 agy 经验）
- **详情**：[scripts/ai-review.sh](../../../scripts/ai-review.sh)

<a id="api-error-retry"></a>
### 出现 `⚠ API error (attempt N)` 但最终完成审查

- **现象**：`acpx` 退出码非 0 或日志中出现 `⚠ API error (attempt N)`，但 `output/ai-review/<range>/review.md` 末尾包含 `### Assessment` 和 `[done] end_turn`。
- **原因**：`agy` 遇到瞬时 API 错误会自动重试并输出完整审查结论。
- **处理**：视为审查已完成，无需因瞬时错误重跑。
- **次数**：1（初始迁移自通用 agy 经验）
- **详情**：[scripts/ai-review.sh](../../../scripts/ai-review.sh)

## 错题

暂无。
