# Agent FAQ 与错题集

AI 会话在本仓库里反复遇到的问题和犯过的错，按模块分文件记录。本页只做索引，不放条目，新增条目不需要改本页。

每个模块文件有两节：

- **常见问题**：环境和工具的现象。每条写现象、原因、处理、次数和详情；完整规则以「详情」链接的主文档为准，这里不重复维护。
- **错题**：判断或流程上的失误。每条写发生了什么、为什么会错、现在的规则在哪里、还没覆盖的部分。

## 模块

| 模块文件 | 覆盖范围 |
|---|---|
| [ai-review.md](faq/ai-review.md) | `scripts/ai-review.sh`、agy、acpx、AI 审查与代理配置 |
| [hugo-and-verify.md](faq/hugo-and-verify.md) | `scripts/verify.sh`、Hugo 构建、字数统计、前端工具与浏览器验收 |
| [pr-and-sessions.md](faq/pr-and-sessions.md) | `gh`、PR 交付和合并、多会话调度与汇报 |

## 用法

- 遇到报错或卡住时，按现象在 `.agents/docs/faq/` 下搜索，例如 `grep -rn 'PERMISSION_DENIED' .agents/docs/faq/`。拿不准流程边界（合并、汇报、验证范围）时，先看相关模块的「错题」一节。
- 遇到已有的常见问题就把「次数」加 1，遇到已有的错题就把新案例补进那一条；解决了新问题就加到对应模块文件那一节的末尾。条目格式、slug 锚点、新建模块和 3 次提炼的规则见 [faq/AGENTS.md](faq/AGENTS.md)。
- 新增条目不改本页；只有新建模块时在上面的表里加一行。
