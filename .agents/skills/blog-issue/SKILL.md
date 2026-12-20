---
name: blog-issue
description: Use when asked to draft, file, triage, or check for a duplicate GitHub issue about a miss-you.github.io bug, feature, content, or workflow task, including labeling existing issues.
---

# File a miss-you.github.io issue

Use `Miss-you/miss-you.github.io` unless the user specifies another target. Search open and closed issues by symptom, component, and alternate terms. When search returns no matches, check recently filed issues as well. Open likely matches to compare scope and evidence.

```sh
gh issue list -R Miss-you/miss-you.github.io --state all --search '<symptom or component>' \
  --json number,title,state,url --limit 30
gh issue view <number> -R Miss-you/miss-you.github.io --comments
```

Reuse a matching issue and return its URL. Create a separate issue when its scope is distinct and link any relevant prior issue. Use the applicable repository issue template if present.

- For a bug, describe the observed behavior and expected behavior, the affected URL/route, viewport/theme (desktop/mobile, light/dark, EN/ZH), reproduction steps, and relevant sanitized logs or tests. Mark any gaps in reproduction and label a suspected cause as a hypothesis.
- For a feature, content, or workflow task, explain the need, scope, and observable acceptance criteria. Link relevant evidence.
- Remove credentials and private data from attachments and the body. Add assignees only when requested.
- Do not file retros, meeting notes, or process records as issues; keep them in local notes or knowledge base docs instead.
- When the issue changes visible UI, templates, CSS, interactive tools, or charts/Mermaid rendering, add the acceptance steps below.

## UI acceptance steps

Write steps that someone can run against `./serve.sh` (`hugo server -D --buildFuture`) or a built preview in a browser, as [UI and Browser Verification](../../../AGENTS.md#ui-and-browser-verification) in the root `AGENTS.md` describes. Add an `Acceptance steps` section with one row per step:

| # | Route & Viewport | Theme | Action | Expected result | Screenshot |
|---|---|---|---|---|---|
| 1 | `/en/tools/text-diff/` (390×844 mobile) | Light & Dark | Paste two texts and click compare | Diff view renders both panes without horizontal overflow | `text-diff-mobile` |

- Route & Viewport: exact route (including EN/ZH variants when applicable) and desktop/mobile viewport.
- Theme: `Light`, `Dark`, or `Light & Dark`.
- Action: one clear click, input, scroll, or navigation step.
- Expected result: what the page shows afterwards, specific enough to pass or fail from a screenshot or DOM check.
- Screenshot: a short name for the capture. For a visual change, add a step 0 that captures the page before the change.

## Triage before filing

For `Miss-you/miss-you.github.io`, apply [the issue triage rules](../../docs/issue-triage.md), which hold the label table and priority rules; for another target, follow that repository's labels. After the duplicate search and before creating the issue, pick exactly one `kind:*`, one `area:*`, and one of `P1`/`P2`/`P3`. Add `status:*` or `execution:*` only when the rules say they apply. For `status:blocked`, name the blocker in the body; for `status:needs-decision`, name who decides what. Show the chosen labels and a one-sentence priority reason above the draft; keep them out of the body file, which `--label` covers.

Return the body and labels for a draft request. When filing is authorized, verify the labels exist on the repo first (or create missing taxonomy labels when authorized), then use `gh issue create -R Miss-you/miss-you.github.io --title '<title>' --body-file <file> --label '<kind>,<area>,<priority>[,...]'` with the intended target, and open the returned URL with `gh issue view` to verify the issue. If creation returns an ambiguous error, search for the proposed issue before retrying.

## Triage existing issues

List open issues missing a kind, area, or priority label with the read-only command in [the triage rules](../../docs/issue-triage.md#分诊现有-issue). Propose labels and a priority reason for each one. Change labels only after the user confirms the specific issues.
