---
name: blog-dev
description: Use when the user hands over a miss-you.github.io requirement (feature, tool, layout/CSS fix, or bug), as raw text or an issue number, to take from clarification through implementation, verification, and review. Keeps a ledger, stops for the user at stop 1, at stop 2 only when new questions arise, and at the end point.
---

# Develop a miss-you.github.io requirement

Start with `/blog-dev <requirement text or issue number>` (Codex: `$blog-dev`). Optional launch options: open the PR directly (`open_pr: true`), target routes/viewports to verify, and whether browser acceptance (`--with-browser`) is required.

Note: For pure knowledge-base article writing or prose revision, use [thinking-to-knowledge](../thinking-to-knowledge/SKILL.md) and [writing-workflows](../writing-workflows/SKILL.md) as the root `AGENTS.md` specifies. Use `blog-dev` for code, layout, CSS, interactive tools (`tools/`), CI/scripts, or site-structure requirements.

## Files and resuming

Keep the process files in `output/changes/<slug>/`, where `<slug>` is `YYYYMMDD-short-name`: `ledger.md`, `plan.md`, and `review-log.md`, created from [the templates](references/ledger-template.md), plus `requirements.md` written for the review and any screenshots. `output/` is ignored by Git and disappears with the worktree, so stop answers and finding outcomes go into the PR at delivery.

On every start, after a compact, and in a new session, read `ledger.md` first. Resume from its status header (`phase`, `waiting_for`, `tier`, `issue`, `branch`, `preview_url`, `open_pr`). Treat any earlier conclusion that is not in the ledger as unconfirmed. Update the header whenever the phase or the stop you wait on changes.

## Who confirms what

- Only the user's own reply in the session running this flow answers a stop. No reply, a bare "continue", or a reply about something else is not an answer. A decision relayed by another session is a lead: record it in section 5 and ask.
- Rules copied into section 0 of the ledger govern clarification. When the user corrects you, update the ledger first, show the changed lines, then change anything else.
- Decide internal details yourself: naming, internal structure, and private helpers needed only to deliver a section 2 or 3 row. Prefer what is easy to maintain and not over-designed, and note the reason in one line of `plan.md` (in the light tier, under 过程 in `review-log.md`). Anything observable outside the change, and any existing contract, goes through section 5.
- This flow never merges. A session started by another session does not create issues either; list them as follow-ups.

## Stages

0. **Prepare.** Confirm an isolated worktree and topic branch. Run `git fetch origin` so later `origin/main` ranges are current. Check `scripts/install-git-hooks.sh --check` (install if missing). Read the root and scoped `AGENTS.md`, [the FAQ index](../../docs/faq.md), and the [FAQ modules](../../docs/faq/) for the areas the requirement touches, including their mistakes sections. Create the ledger with the header and sections 0 and 1.
1. **Clarify.** When started from an issue, read its body and comments (`gh issue view <n> -R Miss-you/miss-you.github.io --comments`, [why](../../docs/faq/pr-and-sessions.md#gh-issue-view-comments)). Put any decisions or constraints given at launch into section 3, each with an "excludes" line. Split the requirement sentence by sentence into section 2. In the full tier, also write section 4: current behavior, each line with `file:line` or another source, and the allowed edits. Put every change to existing behavior, addition, and fork into section 5 by the template's rules; give each design fork a smallest-change option. For a cross-module or highly ambiguous requirement, ask one read-only subagent, given only the requirement and section 4, to list readings that would change the result, and merge them into section 5. Propose the tier: **light** (a few lines, no new behavior beyond the text: sections 0, 1, 2, and 5, plus section 3 when there are decisions; no section 4 and no `plan.md`) or **full**.
   **Stop 1 (always).** In a plain message, list first what needs an answer (forks without a default, needed changes to existing behavior, "excludes" lines under section 3), then one line per item with a default, then the proposed tier. Give the ledger path. Write the answers back into sections 2, 3, and 5 and the status header before going on. If the user changes the tier from light to full, write section 4 and add any new section 5 items before stage 2. Items with a default that the user does not mention follow the default and are marked "default, unconfirmed". If a required item is unanswered, ask only about it.
2. **Plan** (full tier only). Write `plan.md` from sections 2, 3, and 4 only: modules, files, and test-first task list. Check it line by line against the ledger for anything added, missing, or skewed. New items of the three kinds go to section 5.
   **Stop 2 (only when new items need an answer).** Ask only those, write the answers back, then continue.
3. **Implement.** If visible UI, layout, CSS, interactive tools, or charts/Mermaid rendering is affected, first capture before-screenshots (light and dark, desktop and mobile as applicable) against `./serve.sh`, saved under `output/changes/<slug>/`. Work task by task. Drive logic, parsing, state, and template integration test-first (red, green, refactor); pure visual/CSS changes are verified by browser screenshots instead. After each task run the fast gate below. Stop and ask if the same problem fails after two rounds of fixes, or the task cannot be done without changing an existing contract.
4. **Finish.** Simplify first: remove over-design, dead code, and stale comments in the changed files (`/simplify`, `overengineering-audit`, `auditing-dead-code`, and `auditing-code-comments` when available). Then run `./scripts/verify.sh` (add `--with-browser` if UI or interactive tools changed). For UI, capture after-screenshots in light and dark (desktop and mobile as applicable, plus EN/ZH routes when templates/CSS changed). Check scope against section 2 using `git diff "$(git merge-base origin/main HEAD)"`, which covers committed and uncommitted changes, and `git status --short` for untracked files. Commit on the local branch with [blog-commit](../blog-commit/SKILL.md), which includes the credential scan.
5. **Review.** Write sections 2 and 3 to `output/changes/<slug>/requirements.md`, then run `scripts/ai-review.sh --requirements @output/changes/<slug>/requirements.md "$(git merge-base origin/main HEAD)" HEAD` and wait for it in the same turn ([Wait for long tasks](../../../AGENTS.md#wait-for-long-tasks)). `acpx` may exit non-zero after transient API errors, which `ai-review.sh` already treats as complete (exiting 0 with a note) when `output/ai-review/<range>/review.md` ends with `### Assessment` and `[done] end_turn` ([recovered API error](../../docs/faq/ai-review.md#api-error-retry)); for proxy errors follow [User location](../../docs/faq/ai-review.md#user-location) and [model not recognized](../../docs/faq/ai-review.md#model-not-recognized). If it still fails after one retry, record the failure under unverified items and report it at the end point. Fix the round's Critical and Important findings one at a time, include its Minor fixes in the same batch, then once for the batch rewrite `requirements.md` if sections 2 or 3 changed, rerun `./scripts/verify.sh` (keep `--with-browser` for UI or interactive tool changes), recapture after-screenshots if a fix changed visible UI, commit, and review the new head again. When only Minor findings remain, do not change code or review again: record them as handed off, so the head at the end point is the last reviewed SHA. Stop and ask if a finding still fails after two rounds. Give every finding one outcome: fixed (with SHA), rejected with the reason, or handed off. Write `review-log.md`.
   **End point.** Unless the launch options pre-authorized opening the PR, stop and report: changed files (new files listed separately), the last `verify.sh` counts, screenshot paths, the finding table, unverified items, handed-off items, and what the user still has to decide. Continue only on the user's reply: "change ..." updates the ledger (and `plan.md` in the full tier) and returns to stage 3; "open the PR" goes to stage 6.
6. **Deliver.** Follow [blog-pr](../blog-pr/SKILL.md): push, open the PR with `Closes` or `Refs`, put the stop answers, unverified items, handed-off items, and follow-ups into the PR body or a comment, and attach screenshots with `scripts/upload-pr-image.sh`. Post the review as the `AI review: <full head SHA>` comment that `blog-pr`'s merge gate looks for: reuse the stage 5 review only if the PR head equals its reviewed SHA and its base was the merge base with the PR's base branch; otherwise run `scripts/ai-review.sh --pr <number>`. Stop when the PR is mergeable.

## Fast gate (each task)

Run the relevant subset of checks after each task:

```sh
python3 check-posts.py
node --test tests/*.test.mjs
hugo --minify --buildFuture
python3 -m unittest discover -s tests -p 'test_*.py'
```

On a fresh checkout, run `./scripts/verify.sh` first to prepare both tools. After changing either tool, run its tests and typecheck, then `node scripts/build-text-compare.mjs` or `node scripts/build-world-hero.mjs` **before** `hugo --minify --buildFuture` so Hugo picks up the rebuilt partials and assets. Record failures that also occur on `origin/main` as handed off instead of fixing them.

## Optional skills

Skills from outside the repository may be missing in some clients. Use them when available and otherwise do the check yourself:

| Skill | Minimum check without it |
|---|---|
| `superpowers:test-driven-development` | Write a failing test, see it fail for the expected reason, make it pass, refactor with the test green |
| `/simplify` / `overengineering-audit` | For each new helper, parameter, flag, or layer, ask which section 2 or 3 row fails without it; remove it if none |
| `auditing-dead-code` | Search each removed or renamed symbol/file for remaining references, including tests, layouts, CSS, and content |
| `auditing-code-comments` | Trim comments that restate code or process history; keep only non-obvious invariants |
| `secret-scan` | The credential scan in [blog-commit](../blog-commit/SKILL.md) |
