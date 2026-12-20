# Repository Guidelines

## Project Structure & Module Organization
- `config.yaml` drives multilingual settings, menus, and home hero content. Update this file before adding new sections.
- Markdown sources live under `content/` (`posts/`, `tools/`, `zh/`, etc.); assets referenced by posts sit alongside each post directory.
- Custom layouts belong in `layouts/partials/` (e.g., `home_info.html`), and shared styling overrides live in `assets/css/extended/`.
- `tools/` contains interactive web tools and supporting workers (e.g. `tools/text-compare-lite/`, `tools/metrics-worker/`).
- `scripts/` contains build, verification (`verify.sh`), AI code review (`ai-review.sh`), PR screenshot upload (`upload-pr-image.sh`), and Git hook installer (`install-git-hooks.sh`) scripts.
- **Note on word counting**: `layouts/partials/post_meta.html` overrides the theme default to use `.CountWords` instead of `.WordCount`, providing better CJK (Chinese/Japanese/Korean) character counting.
- The PaperMod theme is vendored inside `themes/` via submodules; run `git submodule update --init --recursive` after cloning.
- When a command, tool, or AI review script fails, or a session repeats a judgment or process mistake, search the FAQ and pitfall entries under `.agents/docs/faq/` first ([the agent FAQ index](.agents/docs/faq.md)). After solving a new problem, add or update the entry in the matching module file following [the FAQ module instructions](.agents/docs/faq/AGENTS.md): no global numbers, and no edits to the index unless adding a new module.

## Build, Test, and Development Commands

### Quick Start
```bash
./serve.sh          # Start local dev server with drafts and future posts (recommended)
./scripts/verify.sh # Canonical local verification (posts, node tests, Hugo build, python tests, wordcount)
```

`./scripts/verify.sh` installs dependencies with `npm ci --ignore-scripts` when a tool has no `node_modules/`. It tests and builds `text-compare-lite` and `world-hero` before running Hugo, SEO and Python checks. It runs the post and word-count checks with `--strict` so missing language metadata and conflicting rendered units fail verification. Language guesses remain warnings. Logs and `summary.json` go under `output/verify/`. Pass `--with-browser` to also run the Playwright blog acceptance suite (`npm --prefix tools/text-compare-lite run test:blog`).

Run `scripts/install-git-hooks.sh` once per clone. It sets `core.hooksPath` to the tracked `.githooks/`. The `pre-push` hook refuses to push, force-push, or delete `main`, so changes reach `main` through a merged pull request (for an emergency manual push, a human may set `BLOG_ALLOW_MAIN_PUSH=1`; agents never set it and never pass `--no-verify`). `scripts/verify.sh` warns when the hooks are not installed.

### Manual Commands
- `hugo server -D --buildFuture` — local preview with drafts and future-dated posts; watches `content/`, `layouts/`, and assets for hot reload.
- `hugo --minify --buildFuture` — production build into `public/`; matches the CI workflow output.
- `./deploy.sh "msg"` — legacy manual helper that commits and pushes `main` directly (blocked by `.githooks/pre-push` unless a human sets `BLOG_ALLOW_MAIN_PUSH=1`; prefer topic branches and PRs).

**Note on `--buildFuture`:** Hugo by default does not build pages with future dates (date > now). Since this blog may have posts dated in the future (e.g., 2026), both local development and CI builds include `--buildFuture` to ensure all posts are rendered.

### Pre-deployment Checks
Before pushing changes, run the following checks to ensure correct configuration:

在提交新文章前，务必运行以下检查：

```bash
# Check all posts have correct lang parameter and word count estimates
python3 check-posts.py

# Verify Hugo can build and display correct word counts (requires hugo installed)
./check-wordcount.sh
```

These scripts help catch common issues like missing `lang` parameters which cause incorrect word count display (e.g., showing "131 words" for a 6000-character Chinese article).

**`check-posts.py`** 会输出：
- 是否有文章缺少 `lang` 参数
- 预估的中文字符数
- 建议的字数显示格式

**`check-wordcount.sh`** 会：
- 构建 Hugo 站点
- 提取每篇文章实际渲染的字数统计
- 对比 `lang` 参数与显示格式是否匹配

如果看到 `lang=zh` 但显示 "XXX words"，或 `lang=en` 但显示 "XXX 字"，说明模板可能有问题。


## Coding Style & Naming Conventions
- Follow Hugo/PaperMod conventions: partials use Go templates with two-space indentation; SCSS/CSS files prefer 2-space indents and kebab-case class names (e.g., `.ydd-hero`).
- Keep front matter keys lowercase kebab-case (`title`, `date`, `tags`), and name post directories `YYYYMMDD-slug/` so permalinks remain stable.
- **Required: Always include `lang` in front matter** (`lang: zh` or `lang: en`). This ensures correct word count and reading time for Chinese/English content. Without it, Hugo defaults to English tokenization, causing incorrect stats (e.g., "131 words" for a 6000-character Chinese article).
- 图片资源放在文章目录的 `images/` 子目录中
- Ensure bilingual copies live under matching paths inside `content/en/` and `content/zh/` when applicable.

## 创建新文章时的必要步骤

### 1. 文章目录结构
```
content/posts/YYYYMMDD-slug/
└── index.md
```

- 目录名格式：`YYYYMMDD-slug`（日期前缀 + 短横线分隔的 slug）
- permalink 由目录名决定，保持简洁稳定

### 2. Front Matter 模板（必须包含 lang）

```yaml
---
title: "文章标题"
date: 2026-02-14T12:30:00+08:00
draft: false
lang: zh                      # ← 必须！zh 或 en
tags: ["标签1", "标签2"]
categories: ["分类"]
description: "文章摘要"
cover:
    image: ""
    alt: ""
    caption: ""
    relative: true
---
```

**⚠️ 重要：lang 参数**
- 中文文章：`lang: zh`
- 英文文章：`lang: en`
- **不要省略** —— 省略会导致 Hugo 默认按英文分词统计字数，中文 6000 字可能只显示 "131 words"

### 3. 字数统计验证

发布后检查文章列表页的字数显示：
- 正确示例：`14 min · 6500 字`（中文）
- 正确示例：`8 min · 1200 words`（英文）
- 错误示例：`1 min · 131 words`（中文文章被错误统计）

如果看到错误示例，检查 front matter 是否缺少 `lang` 参数。

## 项目技术栈

- **静态生成器**: Hugo (v0.148.1)
- **主题**: PaperMod (子模块)
- **部署**: GitHub Pages (通过 GitHub Actions)

## Knowledge-base Writing Workflow
- For writing artifacts in this repository, use `agy` with `gemini-4-hydrogen-high` over ACP by default for drafting, revisions, and de-AI editing; follow [runtime conditions](.agents/skills/thinking-to-knowledge/references/runtime.md). The user's explicit instructions take precedence.
- 每次新增或实质修订知识库正文，主动检查表格、Mermaid 与段落/列表的取舍，按 [图表选择与验收](.agents/skills/writing-workflows/references/visual-structure.md) 执行，并把选择带入项目配置的 agy 写作会话和独立审稿。图表应减少跨段配对、心算或重建流程等具体负担；短而清楚的段落、简单顺序清单和需要连贯推理的叙述可保留，不设图表数量或覆盖率要求。
- 多个时间或版本节点并列时，优先用「时间、版本或记录、变化、来源」四列表格；多对象、多维度比较适合表格，分支、并行、汇合或有依据的因果/数据流程适合 Mermaid。区分正式发布与已有使用记录，来源和适用条件随对应节点保留；最后编辑时间不能证明其他操作已在该时点完成。
- 图表必须经过实际手机与桌面渲染检查，保留完整条件、引用和证据强度。表格避免把整段推理塞进单元格；Mermaid 使用站点现有渲染方式，核对中文标签、箭头、条件和明暗模式，不把并行画成串行或把相关画成因果。检查未做就如实记录，不以源码或构建成功代替渲染验收。此约定来自用户 2026-11-18 的图表盘点与规则补充要求。
- Treat each substantive Wiki entry as one concrete question or item. Prefer a brief personal-practice section that records the author's situation, action, and observed result or evidence, with date and conditions when known. This is a flexible writing convention, not a rigid heading or mechanical template; navigation and maintenance guides may adapt it to their purpose.
- Base practice details on the user's account or verifiable material. Attribute subjective impressions to the author; do not invent dates, measurements, outcomes, or claim that a proposal was tested. If essential practice details are missing, ask targeted questions or explicitly mark the gap; keep unverified new content in draft when a verified practice is required and unavailable; do not unpublish an existing page for that reason.
- For turning rough user notes into a new or updated knowledge-base entry, use the `writing-wiki-from-practice` skill in `.codex/skills/writing-wiki-from-practice/SKILL.md` when available, and follow the prose review workflow below.
- For new reader-facing entries and substantive revisions, use this repository's [writing-workflows](.agents/skills/writing-workflows/SKILL.md) and [project configuration](kb/writing-workflows.md). It includes pinned local editing rules and prose scanners. Use agy Gemini 4 Hydrogen through ACP for prose, revisions, de-AI editing, prompts, exercises, and explanations. Use independent fresh-context reviewers for fact checking and cold reading, and report unavailable checks accurately.
- For the full discussion → local knowledge note → public blog workflow, use this repository's [thinking-to-knowledge](.agents/skills/thinking-to-knowledge/SKILL.md). Read any private repository mapping from ignored local configuration. The public repository must remain usable without a particular sibling repository or globally installed writing skills.
- Every analysis in that workflow must actually query lizheng MCP and read relevant original passages. All prose generation and revision must actually use agy. If either is unavailable, report the incomplete stage and obtain explicit user agreement before substituting another source or writer.
- Apply the pinned MIT-licensed qu-ai-wei text, author-voice guidance, reading-burden review, and final cleanup through the project workflow. Its local resources replace the unavailable global essay-phase3 steps and external voice rewrite service. The current lieflat-less-ai-tone release adds script/approval steps and a noncommercial license, so evaluate it separately only when requested. Preserve protected text and evidence strength; short tutorials should stay proportionate to the question.
- Keep quoted prompts and rules, code, front matter, URLs, image references, facts, and technical instructions accurate; preserve user-specified wording verbatim. Adapt trimming and punctuation to the content, and do not invent personal experience.
- Prefer factual accuracy and readability over deletion quotas, blanket punctuation bans, artificial rhythm, or AI detector scores. The reviewed prose scanners already vendored in this project may run as documented in kb/writing-workflows.md. For newly fetched third-party skills, read source text only; do not execute their scripts or permanently install them without user authorization. If a skill, reference, or local path is unavailable, report the gap and use the available local workflow without claiming to have used the missing source.

## Testing Guidelines
- Use the existing tests under `tests/` and the current CI workflow. Knowledge entries follow kb/README.md; validate with Hugo and inspect the rendered page before committing. UI changes also need the relevant browser checks.
- When editing templates or CSS, test both light/dark modes and EN/ZH routes to avoid regressions.
- **Verify word count**: After adding a new post, check that the meta line shows reasonable numbers (e.g., "14 min · 6500 字" for Chinese, not "1 min · 131 words"). If incorrect, ensure `lang` is set in front matter.

## Commit & Pull Request Guidelines
- Keep commits focused; message format observed in history is `short imperative summary` (e.g., `add tool page`, `set CNAME and CI deploy`).
- For pull requests, describe the change, note any new content sections, and include screenshots or local URLs if UI changes are involved. Link related issues and mention whether `hugo --minify` was run.

## UI and Browser Verification
- If a change alters visible UI, templates, CSS, interactive tools, or charts/Mermaid rendering, inspect the rendered pages in a real browser against `./serve.sh` (`hugo server -D --buildFuture`). Unit tests and a passing `hugo` build alone are not enough.
- Verify both light and dark modes, desktop and mobile viewports, and EN/ZH routes when applicable.
- Capture before/after screenshots under `output/` (ignored by Git; never commit screenshots to the repository).
- Attach verification screenshots to the PR with `scripts/upload-pr-image.sh <pr> 'output/<dir>/<file>.png#<alt text>'` (requires `gh` 2.99.0+ and write access). If browser inspection or upload could not run, record the exact reason in the PR.

## Wait for long tasks
Wait for builds, `scripts/verify.sh`, browser acceptance tests, and `scripts/ai-review.sh` inside the current turn: run the command in the foreground with a timeout that covers it, or wait in the same turn with a bounded wait loop. Do not end the turn to wait for a background notification. A session started by another session may not be woken when the task finishes and then sits idle until someone messages it ([FAQ](.agents/docs/faq/pr-and-sessions.md#ended-turn-for-background-task)). A session that hands work to another session puts this rule in the task brief.

## GitHub workflows
Use `blog-dev` to take a code, layout, CSS, tool, or site-structure requirement from clarification to a reviewed change, and `blog-commit`, `blog-issue`, `blog-pr`, or `blog-review` for GitHub work on this repository (for pure knowledge-base writing/revision, use `thinking-to-knowledge` and `writing-workflows`). In Codex use `$blog-commit` (or the matching skill name), and in Claude Code use `/blog-commit` (or the matching slash command). The tracked directories in `.agents/skills/` contain the shared instructions; the relative links in `.claude/skills/` expose the same skills to Claude Code.

`blog-pr` runs a read-only Gemini 4 Hydrogen review with `scripts/ai-review.sh --pr <number>` after each PR create or push (or reuses a completed local review of the same head and merge-base range), and `blog-review` covers handling the findings.

[The issue triage rules](.agents/docs/issue-triage.md) define the issue labels and priorities; every new issue gets one `kind:*`, one `area:*`, and one `P1`–`P3` label.

## Deployment Notes
- GitHub Actions (.github/workflows/deploy.yml) builds on each `main` push and publishes `public/` to `gh-pages`. Do not commit `public/`, `docs/`, or `output/`; all three are ignored.
- Custom domain is handled through CNAME on `gh-pages`. Verify `yousali.me` after major releases.

## References

- [PaperMod 文档](https://github.com/adityatelange/hugo-PaperMod/wiki)

## 规则文件维护约定

公共项目规则统一在对应层级的 `AGENTS.md` 中唯一维护，同目录 `CLAUDE.md` 仅通过裸 `@AGENTS.md` 导入并按需追加必要的 Claude 专属说明，个人说明只保存在被忽略的 `CLAUDE.local.md` 或用户级配置中而不复制到公共文件。

子目录规则维持原有作用域与优先级且需保留各自独立入口（根目录导入不递归导入所有子目录），同时不修改第三方 vendor、主题、依赖及历史示例。

本配置维护说明依据用户于 2026-11-18 提出的已授权配置维护明确要求整理。

Hugo 忽略各级 AGENTS.md 与 CLAUDE.md，避免项目规则文件被当作站点文章构建发布。
