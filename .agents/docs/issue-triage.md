# Issue 标签与分诊

本页是 `Miss-you/miss-you.github.io` Issue 标签和分诊规则的唯一来源。[`blog-issue`](../skills/blog-issue/SKILL.md) 建 Issue 和分诊现有 Issue 时按本页执行；改标签或规则只改这里。

## 原则

1. 一个标签只回答一个问题，同类标签用统一前缀。每个 Issue 在类型、模块、优先级三类中各选一个。
2. 标签管分类。谁负责看指派人，什么时候做看里程碑，做到哪一步看 open/closed 和关联的 PR。状态标签只留「被卡住」和「等人拍板」两种。
3. 只有能执行的事才开 Issue。复盘、会议纪要和过程记录放到本地文档或知识库，不开 Issue。
4. 新 Issue 当天打齐标签；定期检查 `status:*` 和 `P1`。

## 标签表

| 维度 | 标签 | 每个 Issue | 含义 |
|---|---|---|---|
| 类型 | `kind:feature` `kind:bug` `kind:content` `kind:refactor` `kind:devflow` | 必选一个 | feature：新功能或交互工具需求；bug：缺陷修复；content：文章、知识库条目或双语内容更新；refactor：结构/样式/工具重构与迁移；devflow：研发流程、工具链、CI 与 Agent 框架本身 |
| 模块 | `area:blog` `area:kb` `area:tools` `area:ui` `area:ci` `area:agent-flow` | 必选一个 | blog：博客文章与站点配置；kb：知识库内容与写作流；tools：`tools/` 下交互工具与 Worker；ui：模板、样式、明暗模式与渲染；ci：GitHub Actions、部署与测试；agent-flow：skill、规范、FAQ 与 AI 审查 |
| 优先级 | `P1` `P2` `P3` | 必选一个 | 见下方「优先级」 |
| 状态 | `status:blocked` `status:needs-decision` | 适用时 | blocked：被其他 Issue 或外部条件卡住；needs-decision：等负责人拍板才能继续 |
| 执行方 | `execution:agent` `execution:human` | 适用时 | agent：Agent 能在写明的授权范围内独立完成；human：需要人现场判断或操作。拿不准就不加 |

如仓库尚未创建上述标签，可在用户确认后用 `gh label create` 补齐；新建 Issue 时不再使用 GitHub 默认标签（`bug`、`enhancement` 等）。

## 优先级

按顺序判断，满足第一条就停：

- **P1**：线上站点（`yousali.com`）已受影响、CI/部署失败、或阻塞其他进行中工作。每人同时最多 3 个 P1；提议 P1 前先检查现有开放 P1：`gh issue list -R Miss-you/miss-you.github.io --state open --label P1 --json number,title,assignees,author`。
- **P2**：近期计划内要做。
- **P3**：其余，包括有空再做和等待条件成熟的。

起草 Issue 时用一句话写明优先级理由，例如「P1：CI 构建失败导致站点无法部署」。

## 其他规则

- `status:blocked` 必须在正文写明卡在哪个 Issue 或依赖上；`status:needs-decision` 写明等谁拍板、要决定什么。卡点解除后摘掉标签。

## 分诊现有 Issue

列出缺类型、模块或优先级标签的开放 Issue（只读）：

```sh
gh issue list -R Miss-you/miss-you.github.io --state open --limit 1000 --json number,title,labels \
  --jq '.[] | (.labels | map(.name)) as $l
        | [ (if any($l[]; startswith("kind:")) then empty else "kind" end),
            (if any($l[]; startswith("area:")) then empty else "area" end),
            (if any($l[]; test("^P[123]$")) then empty else "priority" end) ] as $m
        | select($m | length > 0)
        | "#\(.number)\tmissing: \($m | join(","))\t\(.title)"'
```

对每个 Issue 给出建议标签和优先级理由，由人确认后再用 `gh issue edit <number> -R Miss-you/miss-you.github.io --add-label '<a>,<b>'` 补上。
