---
title: "MiniMax M4 发布首周综合评价：联网调研与一线实测交叉验证"
date: 2026-12-07T20:55:00+08:00
draft: false
lang: zh
tags: ["MiniMax", "MiniMax M4", "AI评测", "大模型"]
categories: ["AI观察"]
description: "结合 Gemini、ChatGPT 两份联网深度调研，与 9 个微信群及 X（AI 圈 + 半导体投资圈）近 5 天一线反馈，去水梳理 MiniMax M4 发布首周的综合评分、优缺点与鲜活实测案例。"
---

> **说明**：这是一份由 AI 辅助整理、交叉核验的发布首周调研笔记（统计截止 2026-12-07，MiniMax M4 于 12 月 3 日发布，公开使用历史仅满 4 天）。文末完整说明了这份报告是如何用多个 AI 协作整理出来的，以及全部公开信源索引。

## 一、核心结论

**综合评分：7.6 / 10（国产/准开源阵营并列第一梯队，全行业二线偏上的“偏科特长生”）。**

MiniMax M4 现阶段**不适合无脑全面替代** Claude Opus 5.5、GPT-6.2 Sol 或 Gemini 4 Neon，但它非常值得放进特定工作流的候选名单。它的画像非常鲜明：

- **强在哪里**：用海外旗舰约 1/5–1/6 的 API 单价（每百万 token 输入 0.80 美元、输出 3.10 美元、缓存读取 0.05 美元），在 **3D/WebGL 前端、视觉软件缺陷修复、多模态票据/财税审计、桌面 GUI 操控** 上打出了接近一线的效果；底层 **MFlashKV（SSD 卸载 KV Cache）** 架构在硬件/基础设施圈收获了超预期好评。
- **弱在哪里**：**存量后端代码修改“会读不会改”且误导断言偏多**；**强制开启思考且 API 默认跑满 `max` 档**，导致首个可见答案平均要等近 1 分钟，还容易吃光 `max_tokens` 返回空白；**M Plan 订阅周额度在高并发大任务下极不耐用**。
- **反常识的一线信号**：PR 和二级市场热度极高，但在本地 8 个正常同步的微信技术/投资群里，首周真正跑出深度工程实测的人极少——权重尚未开源、网页版强制买 Plan 挡住了大量随手试用的开发者。

**最可能改写上述判断的两个变量：**
1. 如果按官方推荐配置（Anthropic 兼容端点 + 显式指定 `effort: medium/high` + 输出上限拉到 `131,072`）能系统性消除默认 `max` 带来的等待、空回复与早停，工程可用性评分可上调 0.5–1.0 分。
2. 截至 12 月 7 日，官方承诺的开源权重与商用 License 尚未放出；若未来几周顺利开源且量化折损小，其私有化部署价值会明显抬升。

---

## 二、分维度评分与选型建议

### 1. 分维度评分（10 分制）

| 维度 | 评分 | 梯队定位 | 一句话核心依据 |
| --- | :---: | --- | --- |
| **前端 / 3D 视觉 / 多模态** | **8.5** | 国模 T1 / 全行业准 T1 | Vals 视觉软件修复追平 Sonnet 5.5 且费用不到 1/10；单文件 3D 与应用构建盲测表现突出。 |
| **系统架构与缓存经济性** | **8.5** | 架构创新 T1 | 2.74T MoE（66B 激活）+ MFlashKV 开源，共享 SSD 池吞吐反超本地 DRAM，长对话缓存极省钱。 |
| **复杂推理与财税/商业审计** | **7.8** | 国模 T1 / 全行业 T2+ | AA 智商指数 47 并列国产第一（落后 GPT-6.2 Sol 的 57）；金融/税务榜单与票据审计很扎实。 |
| **存量后端编码与 Agent 交付** | **7.0** | 严重偏科（读强写弱） | 代码定位很准，但写补丁与自检断崖下跌，真实历史 Bug 修复与终端长任务均落后头部对手。 |
| **速度体验、额度与适配** | **6.8** | 单价 T1 / 延迟与套餐 T3 | 强制思考不可关，默认 `max` 首答案等 56–63 秒；订阅周额度偏紧，部分 SDK 存在档位丢失坑。 |
| **中文写作与 1M 长程稳定性** | **7.0*** | 样本不足（暂评） | 商业报告少套话但缺中文盲测；1M 窗口能过 858K 找针，但超长复杂任务退化曲线暂无可靠数据。 |

### 2. 谁该用，谁别急着切？

**建议现在就放进工作流：**
- 做前端原型、3D/WebGL/可视化小工具，或者有截图和明确验收条件的 UI 修复；
- 需要大批量处理多模态长文档审计、财税票据核对、桌面 GUI 自动化（Computer Use）；
- 在多 Agent 架构里当低价异步执行器——**务必走按量付费 API**，显式设定 `effort`（`low`/`medium`/`high`），并把 `max_tokens` 调大到 `64K–131K`。

**现阶段不建议直接切为主力：**
- 复杂存量后端微服务重构、底层系统/硬件仿真、无人值守自动提 PR；
- 对首字延迟敏感的实时对话或 IDE 自动补全（Cursor 接入不支持 Tab 补全）；
- 想靠买 M Plan 订阅套餐重度并发跑 Claude Code / OpenCode 的用户（按量 API 或 DeepSeek V4.1 Flash 更稳）；
- 需要立刻私有化本地部署的团队（权重未放，且即便 4-bit 量化纯权重也需约 1.37 TB 显存/内存）。

---

## 三、联网调研 vs. 私域（微信群 + X）交叉验证

汇总判定：**私域一手反馈与联网深度调研在核心优缺点上高度吻合，没有方向性冲突；同时私域补齐了两个公开榜单里看不到的关键信号——硬件圈对底层架构的高度认可，以及中文技术群首周偏低的真实上手率。**

- **前端与 3D 视觉（高度吻合，真长板）**：联网侧有 Vals 视觉修复 58.54%、MindStudio 6 应用盲测第 3、Sulat 响应式页面好评；X 上 `歸藏(guizang.ai) @op7418` 实测单文件纯 HTML 3D 磁带录音机一次成、飞行小游戏效果好；AI 生产力群也有成员转发 B 站前端速测视频。
- **订阅额度与上手门槛（高度吻合，真痛点）**：MindStudio 实测 55 美元/月的 M Plan Explore 中档套餐在 6 并发下 49 分钟烧穿整周额度；国内 AI 应用开发群里，有开发者吐槽“网页版不让用，非得买 plan”，另有中档套餐付费用户直接反馈“**我是中档的，大任务也不够**”；X 上 `宝玉 @dotey` 也转发了官方人员 `Ronny @Ronny_MiniMax` 次日连发两次 Reset Cards（重置额度卡）的动态，侧面说明初期额度消耗确实太快。
- **跑分口径与“刷榜”包袱（高度吻合，需防宣传水分）**：联网核查发现官方宣传的 WebDev 1725 分是 AutoEval 机器自评（其他竞品为人类盲投），对比表也选用了旧版 GLM-5.3；X 上开源大模型研究者 `Nathan Lambert @natolambert` 直言 MiniMax 在开源圈背着“比其他头部开源实验室更爱刷榜（benchmaxxing）”的口碑包袱；AI 生产力群成员在看内测好评视频时也第一反应担忧“不知道公测后能不能保持这个水平”。
- **昇腾 950DT 与 MFlashKV（口径有争议，但底层工程获行家认可）**：针对官方“华为 950DT 跑 M4 吞吐是 GB300 跑 Kimi-K3.1 的 3 倍”的宣传，推理引擎技术群有开发者一针见血地追问“为什么要跨模型跨硬件比 TPS，GB300 跑 M4 不应该更快吗”（与海外社区质疑一致）；但在投资/半导体圈，`SemiAnalysis @semianalysis_` 与半导体分析师 `Ryan Leung 梁興盛 @ryanhingshing` 对 MFlashKV 和针对受限 HBM 芯片做的软硬协同（model-system co-design）给予了极高评价。
- **首周真实渗透率（私域独有发现）**：在 8 个正常同步的微信群里，有 **4 个群近 5 天完全零提及**；在最活跃的推理引擎技术群里，有人发问“M4 有人开始用了吗、体感如何”，竟然没人贴出深度实测，20 分钟后 `Qwen4-35B-A3B`（Apache 2.0）一开源，全群讨论瞬间转去测 Qwen4 了。

---

## 四、具体而鲜活的实测案例（去水版）

下面过滤了所有“MiniMax M4 牛逼/神了”类纯情绪发言，只保留**有具体验证过程、明确好在哪和差在哪**的真实案例。

### （一）表现突出的 7 个案例

#### 1. 纯 HTML 单文件 3D 磁带录音机 & 飞行小游戏（X 一手实测）
- **做了什么验证**：要求 M4 一次生成纯 HTML 单文件、不依赖任何外部图片/字体/模型资源的完全可交互 3D 磁带录音机，并另测了一个飞行小游戏。
- **对比基线**：无同题对比（实机录屏验收）。
- **表现好的地方**：一次生成即可流畅交互，无外部素材依赖，3D 视觉质感与游戏完成度明显超出同价位模型预期。
- **差一点的地方**：属于单次从零生成的独立 Demo，不能直接外推到大型存量工程维护。
- **来源**：`歸藏(guizang.ai) @op7418`（12-03 & 12-04），[3D 磁带机原帖](https://x.com/op7418/status/2128547768339996894)、[飞行小游戏原帖](https://x.com/op7418/status/2128661953182913005)。

#### 2. 480 个视觉软件缺陷修复：追平 Sonnet 5.5，单任务费用不到 1/10
- **做了什么验证**：Vals SWE-bench Multimodal（11 个仓库、480 个 JavaScript 视觉缺陷，mini-swe-agent 断网运行）。
- **对比基线**：Claude Sonnet 5.5、Opus 5.5。
- **表现好的地方**：M4 通过率 **58.54%**、每任务仅 **0.28 美元**，与 Sonnet 5.5（**58.33%**、**3.26 美元**）打成平手，成本优势超过 11 倍。
- **差一点的地方**：仍落后 Opus 5.5（70.21%）逾 11 个百分点；且仅代表前端视觉修复，不能混同为常规后端 SWE-bench Verified。
- **来源**：[Vals AI SWE-bench Multimodal](https://www.vals.ai/benchmarks/swebench-multimodal)。

#### 3. 凌乱手写规则 + 6 张实拍票据的合规审计与报销 PDF 生成
- **做了什么验证**：输入 6 张杂乱实体收据和 1 张手写报销规则便签的照片，要求图文识别、去重审计、汇率换算并输出报销 PDF。
- **对比基线**：单模型端到端验收。
- **表现好的地方**：一次性全对——精准剔除重复咖啡馆小票与个人漫画书消费，抓出面条晚餐小票“明细加总 ≠ 实付总额”的算术错误，正确执行人均餐标上限与美元/澳元换算，并主动写 Python 脚本生成带逐项核减理由的可复现 PDF。
- **差一点的地方**：受默认深度思考影响，单次等待时间偏长。
- **来源**：MindStudio 产品总监实测，[MiniMax M4 Hands-On](https://www.mindstudio.ai/blog/minimax-m4-hands-on)。

#### 4. 纯视觉 GUI 操控 Lightroom Classic 批量修图（自主走捷径）
- **做了什么验证**：在几乎不暴露系统辅助功能 API 的 Lightroom Classic 中，仅凭屏幕视觉完成导入、套预设、导出。
- **对比基线**：DeepSeek V4.1 Flash。
- **表现好的地方**：摸索几轮后自主意识到“逐张套预设太慢”，主动退回图库主界面调用「快速修改照片」批量完成，全程 **16 分钟**（DeepSeek V4.1 Flash 机械逐张修图耗时 **40 分钟**）。
- **差一点的地方**：前几轮点击仍有试错过程，尚未做到零失误直达。
- **来源**：APPSO 首发实测，[36 氪报道](https://m.36kr.com/p/4097110350267394)。

#### 5. 6 大完整应用盲测总榜第 3（3D 空间工具反超 Opus 5.5）
- **做了什么验证**：OpenCode 环境下统一提示词，21 款模型从零构建 6 个完整应用（3D 房间设计器、容器运行时、掌机模拟器、键盘配置器、游戏、健身应用，满分 60）。
- **对比基线**：Claude Fable 5.2、Gemini 4 Neon、Claude Opus 5.5、GPT-6.2 Astra 等 21 款模型。
- **表现好的地方**：总分 **37.1 / 60** 排第 3（反超 Opus 5.5 与 GPT-6.2 Astra）；3D 房间设计器砍下 8.2 / 10，高帧率无内存泄漏。
- **差一点的地方**：底层硬件精度类极弱，Game Boy/DS/3DS 模拟器仅得 **3.5 / 10**。
- **来源**：[MindStudio 独立编码套件评测](https://www.mindstudio.ai/blog/minimax-m-plan-pricing)。

#### 6. 43 题工具型数据分析 + 13 项验收车辆管理小应用
- **做了什么验证**：① Plotly 用合成风电公司数据出 43 道含歧义/陷阱的分析题；② Reddit 开发者用 OpenCode 从空目录构建车辆油耗与保养应用。
- **对比基线**：① GPT-6.1/6.2 Sol、Hy4；② 无对比。
- **表现好的地方**：① Plotly 拿到 **41 / 43**；② 车辆应用 **13 / 13** 验收项（含半箱加油、错误里程、保养提醒）一次全过，花费 0.99 美元。
- **差一点的地方**：① Plotly 漏掉 2 个隐藏规律且总费用 3.52 美元高于 Sol（43/43，2.61 美元）；② 车辆应用耗时 22 分钟。
- **来源**：[Plotly Bench](https://plotly.com/blog/minimax-m4-plotly-data-analytics-bench/)、[Reddit r/ZCODER](https://www.reddit.com/r/ZCODER/comments/1yc2ztn/minimax_m4_review_strong_and_cheap_but_it/)。

#### 7. MFlashKV 1,152 并发回放：SSD 卸载 KV 吞吐反超本地 DRAM（X 硬件圈验证）
- **做了什么验证**：MiniMax 开源 MFlashKV 引擎后，`SemiAnalysis @semianalysis_` 与 `RyanLee @RyanLeeMiniMax` 披露 768–1,152 并发长程 Agent 回放数据。
- **对比基线**：节点本地 DRAM 池、全 HBM。
- **表现好的地方**：提前两层预测所需 KV block 并从 SSD 预取，1,152 并发下 decode 等读盘仅占 **0.8%**；共享 SSD 池输出 **47.6K tok/s** 反超本地 DRAM（42.9K tok/s），768 会话中位延迟 14.2ms 持平全 HBM，而存储单 GB 成本约 **1.25 美元**（对比 HBM 220 美元）。
- **差一点的地方**：依赖模型原生支持两层前瞻稀疏注意力（MSA2），属于模型-系统协同红利，不能直接套用到任意存量模型。
- **来源**：`SemiAnalysis @semianalysis_`（[解读 1](https://x.com/SemiAnalysis_/status/2129754315351052398)、[解读 2](https://x.com/SemiAnalysis_/status/2129759692046156082)）、`RyanLee @RyanLeeMiniMax`（[开源原帖](https://x.com/RyanLeeMiniMax/status/2129608621751505135)）。

---

### （二）暴露短板与工程暗坑的 7 个案例

#### 1. Claude Code 真实生产微服务长会话垫底：会读不会改，误导断言 6 倍于 Opus
- **做了什么验证**：在真实生产微服务中用 Claude Code（M4 `medium`）做 Slack 限流改造与跨服务追踪，按“追踪 → 分析 → 规划 → 实现 → 自审”五步打分。
- **对比基线**：Claude Opus/Sonnet/Haiku 5.5、DeepSeek V4.1 Flash、MiniMax M3.1 Flash。
- **表现好的地方**：第一步“代码追踪”高达 **89.0%**，紧咬 Opus 5.5（93.8%），速度也快于 Opus 和 DeepSeek。
- **差一点/翻车的地方**：总分 **57.5%** 在 6 款模型中垫底（低于自家 M3.1 Flash 的 59.4% 和 DeepSeek 的 64.9%，单次成本 0.89 美元也是 DeepSeek 0.44 美元的两倍）；后半程断崖下跌，代码实现仅 **45.5%**、自审仅 **45.0%**，平均每次回答产生 **2.10 条误导性断言**（如谎称未限流的 Handler 已限流），是 Opus 5.5（0.33 条）的 6 倍以上。
- **来源**：[Bito AI 实测](https://bito.ai/blog/minimax-m4-benchmark-vs-claude-opus-sonnet-haiku/)。

#### 2. 105 个真实历史 Bug 修复：修复数与总费用双输 DeepSeek V4.1 Flash
- **做了什么验证**：BugHunt 在两个生产仓库回植 105 个真实历史 Bug，单次提示定位修复，重复三次盲评（M4 走 Claude Code + 原厂 API `max`）。
- **对比基线**：DeepSeek V4.1 Flash 1017、Kimi K3.1 Pro。
- **表现好的地方**：平均修复 **31.3 / 105** 个真实缺陷。
- **差一点/翻车的地方**：平均耗时 **60 分钟**、花费 **8.19 美元**；DeepSeek V4.1 Flash 修复 **42.7 / 105** 且仅花费 **1.84 美元**。
- **来源**：Paweł Huryn，[Bug Hunt Bench](https://github.com/phuryn/bug-hunt-bench)。

#### 3. 长终端工作流：低单价没换成低总成本，耗时 4 倍于 GPT-6.2 Sol
- **做了什么验证**：Vals Terminal-Bench 4.0（统一 mini-swe-agent 框架）。
- **对比基线**：GPT-6.2 Sol、Kimi K3.1 Pro。
- **表现好的地方**：通过率 **44.95%**，具备一定高难终端操作能力。
- **差一点/翻车的地方**：单任务平均耗时 **96 分钟**、费用 **3.65 美元**；GPT-6.2 Sol 通过率 **60.61%**、仅需 **23 分 21 秒** 与 **1.13 美元**。
- **来源**：[Vals Terminal-Bench 4.0](https://www.vals.ai/benchmarks/terminal-bench-4)。

#### 4. 默认 `max` 档位“雷霆大思考”：吃光 `max_tokens` 返回空白，倒输自家 `low` 档
- **做了什么验证**：Kingy AI 固定 4K/16K 输出上限做 45 次 API 对比调用（M4 `low` vs M4 `max` vs M3.1 Flash `max`）；Sulat 在 OpenCode 中生成单页潮汐应用与单文件游戏。
- **对比基线**：M4 `low`、M3.1 Flash `max`、GPT-6.2 Sol。
- **表现好的地方**：复杂 15 项排期约束任务上 M4 `max` 3/3 全过（`low` 仅 1/3）。
- **差一点/翻车的地方**：① 16K 上限下 M4 `max` 总通过率 6/9 反而输给便宜 4 倍的自家 M4 `low`（7/9），因为两轮苦想 3 分钟把 16K 配额全耗在内部思考上，正文返回空字符串；② Sulat 生成同一落地页 M4 耗时 **955 秒**（GPT-6.2 Sol 仅 **152 秒**），单文件游戏甚至吃光 32K 上限返回空白，调大上限后单次思考狂吐 21.3 万 token、耗时 12–39 分钟。
- **来源**：[Kingy AI 实测](https://kingy.ai/blog/minimax-m4/)、[Sulat 实测](https://news.sulat.com/2026/12/04/minimax-m4/)、[AIHubMix 迁移实测](https://aihubmix.com/blog/minimax-m3-to-m4-migration-which-api-parameters-to-change)。

#### 5. M Plan 中档订阅额度极不耐用（微信群一手反馈 + MindStudio 压测交叉印证）
- **做了什么验证**：① 国内 AI 应用开发群付费用户用中档 M Plan 跑大任务；② MindStudio 购买 55 美元/月 M Plan Explore 在 OpenCode 中 6 并发跑应用构建。
- **对比基线**：MiniMax 自家按量付费 API。
- **表现好的地方**：缓存命中率极高（98.8%–99.4%），流式输出稳定在约 100 tok/s。
- **差一点/翻车的地方**：微信群付费用户直白反馈“**我是中档的，大任务也不够**”；MindStudio 压测仅运行 **49 分钟** 整周额度直接归零报错（Error 256），6 个应用无一完工，折算等值 API 仅 22.38 美元，追加 25 美元加油包也只跑出 7.60 美元等值用量即再次锁死。
- **来源**：微信 AI 应用开发群一线反馈（2026-12-04）+ [MindStudio M Plan 压测](https://www.mindstudio.ai/blog/minimax-m-plan-pricing)。

#### 6. 第三方 SDK 适配暗坑：设置 `low` 却静默回退成默认 `max`
- **做了什么验证**：AgentScope Java（2.1.0-SNAPSHOT）接入 `MiniMax-M4`，设置 `reasoningEffort=low` 并查询上下文窗口。
- **对比基线**：修复 PR 前后的请求序列化行为。
- **表现好的地方**：社区已提交修复 PR #4645 并自测通过五档 effort 与多模态工具调用。
- **差一点/翻车的地方**：原 formatter 会把 `low` 丢弃成 null，导致服务端静默按默认 `max` 执行，引发莫名其妙的高延迟和高账单；同时上下文长度被误识为 0。工程接入时务必抓包核验实际发出的 `effort` 参数。
- **来源**：[AgentScope Java Issue #4644](https://github.com/agentscope-ai/agentscope-java/issues/4644)、[修复 PR #4645](https://github.com/agentscope-ai/agentscope-java/pull/4645)。

#### 7. 单文件大王花仿真“金玉其外、内部静态” + 常规业务早停
- **做了什么验证**：① 要求单文件纯代码动态模拟大王花生命周期与交互控制；② Reddit r/opencode 开发者日常非视觉业务功能开发。
- **对比基线**：Claude Haiku 5.5、Gemini 3.8 Flash。
- **表现好的地方**：UI 标题卡片与控制面板视觉精致，生物学文字描述准确。
- **差一点/翻车的地方**：核心动态仿真失败——藤蔓只是一条死直线，点击 10x/100x 倍速与雌雄株按钮画面几乎无变化；r/opencode 多位开发者反映非视觉日常代码开发存在“极早停止输出、工具循环报错率高”的问题。
- **来源**：[MindStudio Hands-On](https://www.mindstudio.ai/blog/minimax-m4-hands-on)、[Reddit r/opencode 讨论帖](https://www.reddit.com/r/opencode/comments/1ycjmik/minimax_m4_any_good_for_software_development_or/)。

---

## 五、这份报告是 AI 怎么整理出来的？

坦诚交代：这篇文章**完全由 AI 辅助检索、交叉核验与整理**，我负责设定调研框架、去噪规则和最终取舍，没有自己花钱把上述所有基准重跑一遍。具体分了四步：

1. **先定去水规则，写一份统一调研 Prompt**：明确要求区分「官方自报」「第三方独立基准」「开发者一手实测」，忽略纯情绪吹水与软文，并强制输出“表现好在哪 / 差一点在哪 / 对比基线 / 信源链接”。
2. **双模型独立联网深挖（Gemini + ChatGPT）**：把同一份 Prompt 分别交给 Gemini 和 ChatGPT 跑联网深度调研，两份结果天然互补且互相纠偏——Gemini 补全了财税票据、Lightroom GUI、M Plan 压测等鲜活案例，ChatGPT 则严格按证据分层，排除了发布前的预览版数据（如 SandBase 3,100+ 预发布评测）和拿 M3.1-Flash 冒充 M4 的文档实验。
3. **接入本地 MCP 扫描私域近 5 天一手讨论**：用 AI 检索了我本地存档的 **9 个微信群**与 **2 组 X（AI 圈 27 人 + 投资/半导体圈 37 人）** 在 2026 年 12 月 2 日至 7 日的全部相关记录。微信群不做“人数投票”，只抽取具体验证、踩坑反馈和真实渗透率信号。
4. **交叉印证 + 结论先行重组**：把联网结论和私域反馈放在同一张表里核对，删掉重复与口水，按「核心结论 → 分维度评分与选型 → 交叉验证 → 鲜活案例 → 来源索引」重组。

**已知局限也如实留在最后**：
- M4 正式发布刚满 4 天，属于首周早期评估，不代表长期生产稳定性；
- 9 个微信群中有 1 个社群（EACC）的本地存档接口在扫描时异常报错，未纳入本次统计；
- 中文长文文风盲测、接近 1M 上下文复杂任务退化曲线、以及尚未放出的开源权重实测，目前都缺乏可靠公开数据。

---

## 六、信息来源与参考索引

### 1. 官方资料
- [MiniMax M4 官方发布博客](https://www.minimax.io/blog/m4)（2026-12-03/04）
- [MiniMax-M4 GitHub 仓库与技术报告 PDF](https://github.com/MiniMax-AI/MiniMax-M4)
- [MiniMax API 发布日志（Models Release Notes）](https://platform.minimax.io/docs/release-notes/models)
- [MiniMax 国际区 API 定价页](https://platform.minimax.io/docs/pricing/overview) / [中国区 API 定价页](https://platform.minimax.cn/docs/pricing/overview)
- [MiniMax M Plan 使用规则与开发工具接入文档（Claude Code / Codex / Cursor）](https://platform.minimax.io/docs/m-plan/claude-code)
- [Forge V2.0 技术博客（Hugging Face）](https://huggingface.co/blog/MiniMaxAI/forge-v2)

### 2. 第三方独立榜单与平台监控
- [Artificial Analysis — MiniMax-M4 智商指数、成本与延迟](https://artificialanalysis.ai/models/minimax-m4)
- [OpenRouter — MiniMax M4 实时遥测（TTFT / TPS / 在线率）](https://openrouter.ai/minimax/minimax-m4)
- [Vals AI — MiniMax-M4 综合档案（金融 / 税务 / SWE-bench Multimodal / Terminal-Bench 4.0 / Vibe Code）](https://www.vals.ai/models/minimax_MiniMax-M4)
- [Arena — Agent Arena Index (MiniMax-M4)](https://arena.ai/leaderboard/agent/models/minimax-m4-mzi8) / [Code Arena WebDev（核验 AutoEval 标识）](https://arena.ai/leaderboard/code/webdev)
- [OpenCode — MiniMax M4 真实生产会话成本统计（5.95 万次会话）](https://opencode.ai/data/minimax/minimax-m4)

### 3. 海内外开发者与媒体公开实测
- MindStudio：[MiniMax M4 Hands-On（票据审计 / Docker 竞态 / 大王花仿真）](https://www.mindstudio.ai/blog/minimax-m4-hands-on)
- MindStudio：[MiniMax M Plan Pricing & 6 应用编码盲测](https://www.mindstudio.ai/blog/minimax-m-plan-pricing)
- Bito AI：[MiniMax M4 benchmark vs Claude Opus 5.5 for coding](https://bito.ai/blog/minimax-m4-benchmark-vs-claude-opus-sonnet-haiku/)
- Paweł Huryn：[Bug Hunt Bench（105 个真实历史 Bug 修复）](https://github.com/phuryn/bug-hunt-bench)
- Kingy AI（Curtis Pyke）：[MiniMax M4 Specs, Benchmarks and Pricing（16 项脚本校验与 low/max 对比）](https://kingy.ai/blog/minimax-m4/)
- JP Caparas / Sulat：[MiniMax M4 Hands-On（Tidewatch 响应式页面与长文本找针）](https://news.sulat.com/2026/12/04/minimax-m4/)
- Plotly：[MiniMax M4 Benchmark Results for Data Analysis（43 题数据分析）](https://plotly.com/blog/minimax-m4-plotly-data-analytics-bench/)
- Jacob Lloyd：[MakoBench 4.5 实测](https://www.laserlloyd.com/makobench/news/minimax-m4-benchmark/)
- AIHubMix：[MiniMax M3 到 M4 迁移与 API 参数踩坑实测](https://aihubmix.com/blog/minimax-m3-to-m4-migration-which-api-parameters-to-change)
- AgentScope Java：[Issue #4644（effort 参数丢失复现）](https://github.com/agentscope-ai/agentscope-java/issues/4644) / [修复 PR #4645](https://github.com/agentscope-ai/agentscope-java/pull/4645)
- APPSO（爱范儿）：[MiniMax M4 首发实测（Lightroom Classic GUI 操控与投研报告）](https://m.36kr.com/p/4097110350267394)
- DEV Community：[权重状态与 4-bit 显存核查](https://dev.to/alanwest/how-to-run-minimax-m4-locally-no-weights-yet-and-4-bit-needs-14-tb-1e5c) / [默认 max 思考延迟分析](https://dev.to/gabrielanhaia/minimax-m4-is-080310-by-api-weights-still-pending-its-effort-defaults-to-max-gkn)
- Reddit 社区实测：[r/ZCODER 车辆应用 13 项验收](https://www.reddit.com/r/ZCODER/comments/1yc2ztn/minimax_m4_review_strong_and_cheap_but_it/)、[r/opencode 日常开发早停反馈](https://www.reddit.com/r/opencode/comments/1ycjmik/minimax_m4_any_good_for_software_development_or/)、[r/MiniMax_AI 旧 Plus 套餐 429 中断](https://www.reddit.com/r/MiniMax_AI/comments/1ycv10o/m4_on_medium_effort_ran_through_75_of_my_five/)

### 4. X（Twitter）公开帖子索引
- `歸藏(guizang.ai) @op7418`：[纯 HTML 单文件 3D 磁带录音机实测](https://x.com/op7418/status/2128547768339996894) / [飞行小游戏实测](https://x.com/op7418/status/2128661953182913005)
- `Nathan Lambert @natolambert`：[关于 MiniMax 开源圈刷榜口碑包袱的评论](https://x.com/natolambert/status/2128622834083627300)
- `SemiAnalysis @semianalysis_`：[MFlashKV 提前两层预取与 0.8% 读盘等待解读](https://x.com/SemiAnalysis_/status/2129754315351052398) / [共享 SSD 池 47.6K vs 本地 DRAM 42.9K 解读](https://x.com/SemiAnalysis_/status/2129759692046156082) / [昇腾 950DT 1,589 tok/s/chip 与 InferenceX 基线核认](https://x.com/SemiAnalysis_/status/2128614649809498580)
- `RyanLee @RyanLeeMiniMax`：[MFlashKV 开源与 768 会话回放延迟数据](https://x.com/RyanLeeMiniMax/status/2129608621751505135)
- `Ryan Leung 梁興盛 @ryanhingshing`：[发布后对 MiniMax 软硬协同态度的反转评论](https://x.com/RYANHINGSHING/status/2128664220749418711)
- `宝玉 @dotey`：[转发官方发两次 Reset Cards](https://x.com/dotey/status/2128776530327191796)
- `ZeroHedge @zerohedge`：[MiniMax 新模型发布催化股价单日上涨 48%](https://x.com/zerohedge/status/2128672166560383183)
