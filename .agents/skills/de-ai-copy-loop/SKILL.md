---
name: de-ai-copy-loop
description: Use when polishing Chinese copy, interactive tool text, quiz questions/results, landing pages, or non-KB product copy through an iterative 2-3 round multi-reader cold evaluation + Gemini 4 Hydrogen ACP de-AI rewrite loop. Covers SOP, verification methods, simulated multi-reader acceptance, gate criteria, and regression-safe fixing. 触发词：去AI味、多读者评估、冷读循环、hydrogen去ai味、文案去油腻、互动文案精修。
---

# 多读者冷读 + Hydrogen 去 AI 味闭环（De-AI Copy Loop）

将「多视角无上下文冷读 → `agy` Gemini 4 Hydrogen ACP 定向去 AI 味改写 → 自动化契约与语义防回归验收」固化为 2–3 轮可执行闭环。

> **适用边界与路由**：本 Skill 适用于互动工具文案、评测题库与结果页、产品微文案、落地页及一般非知识库文案。若对象是仓库内的知识库条目（`content/kb/`），须优先走项目 `writing-workflows` 与 `thinking-to-knowledge`（含 `qu-ai-wei`、`author-voice.md`、`visual-structure.md` 与 `lizheng MCP` 事实核查），不可用本 Skill 绕过 KB 必选流程。

---

## 一、核心原则（先立规矩再改稿）

1. **读写分离**：禁止起草/改写会话自评；冷读必须由全新无上下文（fresh-context）子代理独立完成。
2. **定向替换，绝不全篇重写**：只把被审出的具体字段/段落交给 Hydrogen ACP，用带明确路径键的 JSON 精确落回，未点名的自然文案保持原样。
3. **保护业务语义高于文采**：去 AI 味不能把分类信号、权重倾向、人称体系、实测数字、URL 或单测契约改丢或改反。
4. **有界迭代（2–3 轮封顶）**：常规 2 轮收敛，最多 3 轮；仅剩 Minor 风格偏好时立即停止，防止过度打磨把人话磨回腔调。

---

## 二、标准作业流程（SOP）

```
Gate 0: 契约冻结（锁死权重/标签/数字/单测边界）
   │
   ▼
Round 1: 并行派 3 位冷读 Agent → 分级汇总（客观缺陷单票保留，主观偏好 2+ 共识）
         → Hydrogen ACP 定向重写 → 落盘 + 跑单测/构建（Gate 1）
   │
   ▼
Round 2: 并行派 2 位全新冷读 Agent 复评（盲测）
   ├── 全员 PASS 且无实质问题 ──▶ 进入终审（Gate 3）
   └── 仍有剩余瑕疵 ──▶ Hydrogen ACP 精修剩余点 → 落盘 + 跑单测/构建（Gate 2）
                           ├── 仅局部微修且无新增结构风险 ──▶ 进入终审（Gate 3）
                           └── 改动幅度较大或仍有疑虑 ──▶ 触发 Round 3（全新冷读复验 + 至多一次终修，3 轮强制熔断）──▶ Gate 3
   │
   ▼
Gate 3: 独立只读 Diff 终审（核对 Gate 0 契约，防语义/标签信号漂移）→ 有 Critical/Important 则定向修复并复审 → 交付
```

### 阶段 0：冻结保护契约（Gate 0）
开始前列出本轮**不可破坏清单（Protected Invariants）**：
- **数据结构与逻辑**：数值权重、选项索引、分类标签（如 `tags` / `anchor`）、ID、URL、变量占位符。
- **事实与口径**：实测数字、概率区间（例如精确值 `2.029%` 应写「约 2%」而非「`< 2%`」）、真实引用来源。
- **人称与体例**：全套卡片统一的人称（如 `motto` 统一第一人称「我」）、移动端字数/行数预算（如气泡 7–9 字、海报多行截断上限）。
- **多版本对齐**：若存在 AB 双题库（如 `short` / `full`）或中英双语，标注必须 1:1 同步的对应位置。

### 阶段 1：Round 1 全量冷读与首轮去 AI 味
1. **并行派出 3 位独立冷读 Agent**（只读子代理，见第三节模拟验收矩阵），不给起草背景；若源文件将文案与 `weights`/`tags` 混写，优先传入剥离计分元数据后的纯文案视图（按 ID/行号索引）以保证盲测纯净。
2. **分级汇总与 Gate 0 冲突过滤**：
   - **客观缺陷（单票即保留）**：行业常识/术语错误、契约违背、数字口径不一致、明确的高危 AI 味模板，哪怕仅由 1 位专职读者指出也必须纳入修复；
   - **主观偏好（2+ 共识才采纳）**：语气轻重、笑点取舍等主观风格建议，仅在 2 位及以上读者共同命中时纳入；
   - **Gate 0 冲突过滤**：凡是与 Gate 0 保护契约（权重、标签信号、人称、实测口径）冲突的读者建议，在组装 `prompt.md` 前直接驳回或改写为不破契约的约束条件。
3. **调用 Hydrogen ACP 执行去 AI 味改写**：
   - 将问题清单、原句、目标人设、作者表达约束、以及**每条选项对应的保护标签/权重含义**内联到被 Git 忽略的临时目录（如 `output/` 或系统临时目录）下的 `prompt.md`。
   - 要求 Hydrogen **仅输出严格 JSON**（使用显式路径键，如 `q6.A`、`all_domain_ace.motto`、`section_id`，不加 Markdown 围栏、不调用工具）。
   - 解析 `agy_acp_writer.py` 写出的外层封装 JSON：先校验退出码、`status == "SUCCESS"`、`stop_reason == "end_turn"`，再提取并解析 `record["response"]`（若偶发包裹代码围栏则剥离后再 `json.loads`；若解析失败或键名缺失/越界，在新 ACP 会话重试 1 次，仍失败则中止并如实报告，不做残缺手拼）。
4. **执行 Gate 1**：由编排者逐条核对后按 JSON 精确替换对应字段，立即运行项目全部单测与构建命令，确认 0 破坏。

### 阶段 2：Round 2 盲测复评与局部精修
1. **并行派出 2 位全新无上下文冷读 Agent**，盲测 Round 1 改完后的文案（严禁复用 Round 1 子代理，避免锚定偏差）。
2. **先过滤再三分叉判定**（Round 2 发现同样先过 Gate 0 冲突过滤与「客观单票 / 主观共识」分诊）：
   - **全员 `PASS`，或过滤后仅剩 Minor 风格偏好（无客观缺陷与 Gate 0 风险）** → 立即停止润色，直接进入阶段 4（Gate 3 终审）。
   - **少量局部实质瑕疵（`≤ 7` 处，如重复梗、拗口句、口径微差）** → 仅把这几处交给新 Hydrogen ACP 会话精修，落盘并重跑 Gate 2 单测与构建；未引入新结构风险则直接进入 Gate 3。
   - **大范围实质问题（`> 7` 处）或发现 Round 1 引入的回归** → 先核对 Gate 0 契约，再做定向 Hydrogen 重写并通过 Gate 2，**强制进入阶段 3（Round 3 全新冷读复验）**。

### 阶段 3：Round 3 复验与强制熔断（按需触发）
- 以 1–2 位全新无上下文冷读 Agent 复验 Round 2 的改写结果：若返回 `PASS` 立即进入 Gate 3；若仍有实质硬伤则做最后一次 Hydrogen ACP 定向修复并重跑单测与构建。
- 第 3 轮结束后**强制熔断冷读润色循环**，未收敛的主观风格分歧记入移交清单交由人类拍板，不再无限打磨（但 Gate 3 查出的 `Critical` / `Important` 契约回归不受此上限豁免，仍须修复）。

### 阶段 4：独立 Diff 终审（Gate 3）
- 对最终改动运行一次独立的只读 Diff 审查，**专门核对「去 AI 味是否顺手洗掉了隐藏标签信号、权重倾向或破坏了口径」**：
  - **已提交区间**：使用 `scripts/ai-review.sh --requirements @<gate0-invariants.md> <base> <head>`（注意 `scripts/ai-review.sh` 只审查已提交的 `<base>..<head>` 区间，须通过 `--requirements` 传入 Gate 0 保护契约；若目标仓库无此脚本，回退为独立只读审稿子代理审阅 `git diff <base>..<head>` 与 Gate 0 清单）；
  - **未提交工作树**：派出独立只读审稿子代理，传入工作树 `git diff` 与 Gate 0 契约清单。
- 发现 `Critical` / `Important` 必须定向修复（涉及正文改写同样走新 Hydrogen ACP 会话，或恢复 Gate 0 精确原句）、重跑测试并复审；仅剩 `Minor` 时记录移交，保持已审 SHA 干净交付。

---

## 三、模拟验收方式（Simulated Multi-Reader Acceptance）

用独立只读子代理模拟真实受众，必须同时满足**角色互补**与**信息隔离**：

### 1. 推荐角色矩阵
| 轮次 | 角色槽位 | 关注焦点 | 抓什么问题 |
|---|---|---|---|
| Round 1 | **Reader 1：核心专业受众**（如一线研发/领域从业者） | 场景真实感、专业常识、选项区分度 | 外行词（如「零风险预案」）、场景常识打架（内部工具却加微信）、选项稻草人化/露底 |
| Round 1 | **Reader 2：传播与体验受众**（如爱发微信群的产品/TL） | 完读顺滑度、笑点、发群羞耻度、冒犯边界 | 读着累、自我吹捧发不出去、自嘲尺度过火或太端着、AB 长短版体感割裂 |
| Round 1 | **Reader 3：毒舌反 AI 味编辑** | 句式肌理、修辞模板、口径自洽 | 破折号甩金句、排比对仗、廉价比喻、大词咨询腔、前后数字打架 |
| Round 2 | **Reader A：挑剔真实用户** | 盲测复核人设统一性与自然度 | 改完是否像同一活人写的、有没有同卡重复梗、长句是否拗口 |
| Round 2 | **Reader B：反 AI 味终检编辑** | 复核残余 AI 味并给 `PASS / NEEDS_POLISH` | 确认高危 AI 模板归零，不编造凑数挑刺 |

### 2. 盲测输入与输出契约
- **严格隔离**：Prompt 中只提供待读文案（或去除了 `weights`/`tags` 的提取视图）与角色视角；**严禁**透露“这是第几轮改写”“我们刚修了什么”或内部打分公式。
- **强制结构化输出**：
  - 明确判定：`PASS` 或 `NEEDS_POLISH`；
  - 问题数量上限：Round 1 最多 8 条，Round 2 最多 5 条（明确要求“读着自然就直接给 `PASS`，不要硬凑挑刺”）；
  - 每条必须带精确 `file:line`（或提取视图 ID）原文引文 + 具体卡点原因。

---

## 四、验收方式与验收标准（Verification & Criteria）

### 1. 三层验收方式
1. **机器自动验收（每轮必跑）**：
   - 项目单元测试与集成测试（如 `node --test`、`unittest`、全量分布 DP 校验、双题库权重/标签 1:1 校验）；
   - 静态站点/应用构建（如 `hugo --minify --buildFuture`）与字数/格式检查；
   - 若为长文稿件，可按项目配置补充运行 `external_prose_lint_cli` 与 `fatigue_scan.py`。
2. **多读者模拟验收（Round 1/2 必跑，Round 3 按需复验）**：见第三节盲测矩阵。
3. **语义防回归终审（收口必跑）**：只读审阅 `git diff`，对照 Gate 0 契约逐项核对。

### 2. 量化验收标准（退出门槛）
全部满足以下条件方可视为通过：

| 维度 | 通过标准 | 常见不通过红线（一票打回） |
|---|---|---|
| **去 AI 味干净度** | 高危 AI 模板归零，句式接近真实口语/一线笔记 | 破折号 `——` 甩金句；“如果 X 是 Y”廉价比喻；“别人还在…你已经…”捧杀体；“既…又…”机械对仗；咨询顾问大词（如“跃迁/无缝切档/组织微气候”）；公关免责腔 |
| **人设与语气一致** | 新增文案与存量基准文案像同一作者写的 | 人称突变（存量用「我」、新增变「你」）；（评测/卡片类示例）优点报菜名复述题干、缺点写成凡尔赛（“太能干活全塞给我”）、同卡紧邻两句撞同一个梗 |
| **业务语义保真** | 每个选项/段落的隐含信号与标签、权重 100% 匹配 | 为追求“体面自然”把分类信号洗没甚至写反（如带向上管理标签的选项写成「外面都认」）；短版删掉长版的关键触发词 |
| **口径与常识自洽** | 标题/题干/说明页数字一致，符合行业常识 | 精确值 `2.029%` 写成 `< 2%`；标题写「半小时」正文写「40 分钟」；出现「零风险预案」等外行词 |
| **工程零回归** | 全部单测、构建、契约校验 100% 通过 | 任何权重/标签/URL/token 断言失败，或移动端卡片/海报文案超长溢出 |

---

## 五、修复方式（Fix Strategy & Anti-Regression）

### 1. Hydrogen ACP 调用规范
在包含 `agy_acp_writer.py` 的仓库中，串行调用独立 ACP 会话完成改写（每轮新会话，不复用上下文；完整运行条件与前置检查见 `.agents/skills/thinking-to-knowledge/references/runtime.md`）：

```sh
# macOS 下 agy 不读取系统代理，如需代理请先确认 HTTPS_PROXY 可用；且需先确保输出目录已存在
python3 .agents/skills/thinking-to-knowledge/scripts/agy_acp_writer.py \
  --prompt-file /path/to/hydrogen-r1-prompt.md \
  --output-file /path/to/hydrogen-r1-result.json \
  --cwd /path/to/repo \
  --timeout-seconds 720
```

- **封装结果解析**：`agy_acp_writer.py` 会在 `--output-file` 中写入外层 JSON（含 `status`、`stop_reason`、`model`、`response`、`session_id`）。先核对 `status == "SUCCESS"` 与 `stop_reason == "end_turn"`，再从 `response` 字段取出模型正文并解析内部改写 JSON。
- **无脚本环境兜底**：若当前仓库无 `agy_acp_writer.py`，须通过等价 ACP 客户端调用 `agy acp --stdio`（模型 `gemini-4-hydrogen-high`），注意原生 ACP JSON-RPC 返回的是 `stopReason: "end_turn"`（无外层 `status` 字段）；若 `agy` 不可用，如实报告并经用户同意后再决定替代方案，不得静默代写。

### 2. 防回归修复守则（血泪经验）
- **把权重与标签写进改写 Prompt**：改写带隐藏标签或维度权重的选项时，必须在 Prompt 中显式标注其目标倾向（例如：`tags: ["upward_radar"], weights: { stage: +2, bet: -2 }，必须保留“新业务 + 内部上级认可”信号，禁止写成“外部市场认可”`）。
- **显式路径键 JSON 定向打补丁**：在 Prompt 中约定清晰键名（如 `q6.A`、`all_domain_ace.motto`、`section_2_p1`），由编排者逐条人工核对后再 `edit_file` 落入源码，杜绝误改代码结构、缩进或未点名字段。
- **双版本成对同步**：改 `short` 必对照 `full`，保证两版信息对齐且不丢信号。
- **按级别分流处理终审发现**：
  - `Critical` / `Important`：立即修、补测、再复审；
  - 仅剩 `Minor`：不再为单条 Minor 追加提交与新一轮审稿，直接记入移交清单供用户决定。
