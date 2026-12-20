#!/bin/bash
# Run a read-only code review of a Git range with Gemini 4 Hydrogen (High)
# through acpx and the Antigravity CLI (agy).
#
#   scripts/ai-review.sh [options] <base> [<head>]
#   scripts/ai-review.sh [options] --pr <number>
#
# Options:
#   --pr <number>            Review a Miss-you/miss-you.github.io PR: base is the merge base
#                            with its base branch, head is its head commit, and the PR
#                            title and body fill the description. Before the review,
#                            the PR head must equal the expected head (see
#                            --expect-head); the script rereads the PR while it waits
#                            for GitHub to catch up after a push.
#   --expect-head <sha>      With --pr: the commit the PR head must be (default: the
#                            local HEAD). Pass it to review a PR from another checkout.
#   --what <text|@file>      What was implemented (default: PR title or commit subjects).
#   --requirements <text|@file>
#                            Plan or acceptance criteria to check against
#                            (default: PR body, or "Not provided").
#   --dry-run                Write the prompt and print the acpx command without running it.
#
# Environment:
#   GH_REPO             Target repository for --pr (default: Miss-you/miss-you.github.io).
#   AI_REVIEW_PROXY     Proxy for agy. Default: $HTTPS_PROXY, else http://127.0.0.1:7890.
#                       Set to "none" to connect directly.
#   AI_REVIEW_TEMPLATE  Prompt template. Defaults to a local Superpowers template
#                       when available, otherwise the built-in review template.
#                       Placeholders may be written {NAME} or [NAME]: DESCRIPTION (or
#                       WHAT_WAS_IMPLEMENTED), PLAN_OR_REQUIREMENTS, PLAN_REFERENCE,
#                       BASE_SHA, HEAD_SHA. Without a requirements placeholder, the
#                       requirements are appended to the prompt.
#   AI_REVIEW_MODEL     ACP model id (default gemini-4-hydrogen).
#   AI_REVIEW_THOUGHT   thought_level config option (default high).
#   AI_REVIEW_TIMEOUT   Seconds to wait for the answer (default 1200).
#   AI_REVIEW_HEAD_WAIT With --pr: seconds to wait for the PR head to reach the expected
#                       head, rereading every 10 seconds (default 60).
#   AI_REVIEW_OUT_DIR   Where prompt.md and review.md go
#                       (default output/ai-review/<base>-<head>).
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
repo_root=$(pwd)
repo=${GH_REPO:-Miss-you/miss-you.github.io}

die() { printf 'ai-review: %s\n' "$1" >&2; exit "${2:-1}"; }
arg_text() {
    if [[ $1 == @* ]]; then
        [[ -f ${1#@} && -r ${1#@} ]] || die "cannot read file: ${1#@}" 2
        cat -- "${1#@}"
    else
        printf '%s' "$1"
    fi
}

pr='' expect_head='' what='' requirements='' dry_run=0 positional=()
while [[ $# -gt 0 ]]; do
    case $1 in
        --pr) pr=${2:?--pr needs a number}; [[ $pr =~ ^[0-9]+$ ]] || die "--pr needs a number" 2; shift 2 ;;
        --expect-head) expect_head=${2:?--expect-head needs a commit}; shift 2 ;;
        --what) what=$(arg_text "${2:?--what needs a value}"); shift 2 ;;
        --requirements) requirements=$(arg_text "${2:?--requirements needs a value}"); shift 2 ;;
        --dry-run) dry_run=1; shift ;;
        -h|--help) sed -n '2,/^set -euo/p' "${BASH_SOURCE[0]}" | sed '$d; s/^# \{0,1\}//'; exit 0 ;;
        -*) die "unknown option $1" 2 ;;
        *) positional+=("$1"); shift ;;
    esac
done

need() { command -v "$1" >/dev/null 2>&1 || die "$1 is not on PATH." 127; }
need acpx; need agy; need python3
[[ -z $pr ]] || need gh
[[ -z $expect_head || -n $pr ]] || die "--expect-head works only with --pr" 2

# Proxy: agy ignores the macOS system proxy, so always pass one explicitly. Set it
# before any network call, since gh and git may need it too.
proxy=${AI_REVIEW_PROXY:-${HTTPS_PROXY:-${https_proxy:-http://127.0.0.1:7890}}}
if [[ $proxy == none ]]; then
    unset HTTPS_PROXY HTTP_PROXY https_proxy http_proxy ALL_PROXY all_proxy
else
    if [[ $proxy =~ ^[a-z0-9]+://([^/@]+@)?(\[[0-9a-fA-F:]+\]|[^/:@]+):([0-9]+)/?$ ]]; then
        proxy_host=${BASH_REMATCH[2]} proxy_port=${BASH_REMATCH[3]}
        proxy_host=${proxy_host#\[}; proxy_host=${proxy_host%\]}
    else
        die "AI_REVIEW_PROXY must look like http://host:port, got: $proxy" 2
    fi
    if [[ $dry_run -eq 0 ]]; then
        need nc
        nc -z -w 3 "$proxy_host" "$proxy_port" >/dev/null 2>&1 \
            || die "proxy $proxy_host:$proxy_port is not reachable. Start the proxy client, or set AI_REVIEW_PROXY to a working proxy (\"none\" to connect directly)."
    fi
    unset ALL_PROXY all_proxy
    export HTTPS_PROXY=$proxy HTTP_PROXY=$proxy https_proxy=$proxy http_proxy=$proxy
    no_proxy_val=${NO_PROXY:-${no_proxy:-localhost,127.0.0.1,::1,.local}}
    export NO_PROXY=$no_proxy_val no_proxy=$no_proxy_val
fi

if [[ -n $pr ]]; then
    [[ ${#positional[@]} -eq 0 ]] || die "use either --pr or <base> [<head>], not both" 2
    if [[ $expect_head =~ ^[0-9a-fA-F]{40}$ ]]; then
        expected=$(tr 'A-F' 'a-f' <<<"$expect_head")
    else
        expected=$(git rev-parse --verify "${expect_head:-HEAD}^{commit}") \
            || die "unknown --expect-head ${expect_head:-HEAD}; pass the full 40-character SHA" 2
    fi
    read_pr() {
        pr_json=$(gh pr view "$pr" -R "$repo" --json baseRefName,headRefOid,title,body,url) \
            || die "cannot read PR $pr with gh"
    }
    pr_field() { python3 -c 'import json,sys; print(json.load(sys.stdin).get(sys.argv[1]) or "")' "$1" <<<"$pr_json"; }
    wait_left=${AI_REVIEW_HEAD_WAIT:-60}
    [[ $wait_left =~ ^[0-9]+$ ]] || die "AI_REVIEW_HEAD_WAIT must be a number of seconds" 2
    read_pr
    while [[ $(pr_field headRefOid) != "$expected" && $wait_left -gt 0 ]]; do
        step=$(( wait_left < 10 ? wait_left : 10 ))
        printf 'ai-review: PR #%s head is %s, expected %s; rechecking in %ss\n' \
            "$pr" "$(pr_field headRefOid | cut -c1-7)" "${expected:0:7}" "$step" >&2
        sleep "$step"
        wait_left=$(( wait_left - step ))
        read_pr
    done
    head=$(pr_field headRefOid)
    if [[ $head != "$expected" ]]; then
        source_note="the local HEAD"
        [[ -z $expect_head ]] || source_note="--expect-head"
        die "PR #$pr head is $head, not $expected ($source_note). If you just pushed, wait for GitHub to show the new head and rerun; to review the PR from another checkout, pass --expect-head <sha>."
    fi
    printf 'ai-review: PR #%s head %s matches the expected head\n' "$pr" "$head" >&2
    base_branch=$(pr_field baseRefName)
    # The checkout's origin may be a fork. Fetch both refs together from the
    # repository that owns the PR without updating the fork's tracking refs.
    pr_url=$(pr_field url)
    git fetch -q --no-tags "${pr_url%/pull/*}.git" "refs/heads/$base_branch" "refs/pull/$pr/head" \
        || die "cannot fetch PR $pr from $repo"
    fetch_file=$(git rev-parse --git-path FETCH_HEAD)
    fetched_base=$(awk 'NR == 1 {print $1}' "$fetch_file")
    fetched_head=$(awk 'NR == 2 {print $1}' "$fetch_file")
    [[ $fetched_head == "$head" ]] || die "PR #$pr changed during fetch; confirm its current head and rerun"
    base=$(git merge-base "$fetched_base" "$head") \
        || die "cannot find a merge base between $repo/$base_branch and the PR head"
    [[ -n $what ]] || what="PR #$pr: $(pr_field title)"
    [[ -n $requirements ]] || requirements=$(pr_field body)
else
    [[ ${#positional[@]} -ge 1 && ${#positional[@]} -le 2 ]] \
        || die "usage: scripts/ai-review.sh [options] <base> [<head>] | --pr <number>" 2
    base=$(git rev-parse --verify "${positional[0]}^{commit}") || die "unknown base ${positional[0]}" 2
    head=$(git rev-parse --verify "${positional[1]:-HEAD}^{commit}") || die "unknown head ${positional[1]:-HEAD}" 2
    git merge-base --is-ancestor "$base" "$head" \
        || die "base ${base:0:7} is not an ancestor of head ${head:0:7}; pass \$(git merge-base ${positional[0]} ${positional[1]:-HEAD}) as <base>" 2
    [[ -n $what ]] || what=$(git log --reverse --format='- %s' "$base..$head")
fi
head=$(git rev-parse "$head")
[[ $(git rev-list --count "$base..$head") -gt 0 ]] || die "no commits between ${base:0:7} and ${head:0:7}" 2
[[ -n $what ]] || die "--what is empty" 2
[[ -n $requirements ]] || requirements='Not provided. Judge the change on its own terms.'

template=${AI_REVIEW_TEMPLATE:-${HOME:-}/.agents/skills/superpowers/requesting-code-review/code-reviewer.md}
if [[ ! -f $template && -z ${AI_REVIEW_TEMPLATE:-} ]]; then
    found=$(compgen -G "${HOME:-}/.claude/plugins/cache/*/superpowers/*/skills/requesting-code-review/code-reviewer.md" | tail -n 1 || true)
    [[ -n $found ]] && template=$found
fi
if [[ ! -f $template && -n ${AI_REVIEW_TEMPLATE:-} ]]; then
    die "prompt template not found: $template" 2
fi
[[ -f $template ]] || template=''

shown_proxy=none
[[ -z ${HTTPS_PROXY:-} ]] || shown_proxy=$(sed -E 's#://[^/@]+@#://***@#' <<<"$HTTPS_PROXY")

out_dir=${AI_REVIEW_OUT_DIR:-output/ai-review/${base:0:7}-${head:0:7}}
mkdir -p "$out_dir"
prompt_file=$out_dir/prompt.md
review_file=$out_dir/review.md

tree_note="The working tree at $repo_root is checked out at the head commit, so files you read there match the diff."
if [[ $(git rev-parse HEAD) != "$head" ]] || [[ -n $(git status --porcelain --untracked-files=no) ]]; then
    tree_note="The working tree at $repo_root is NOT at the head commit. Files you read there may differ from the head; trust the diff below for changed lines."
fi

git -c core.quotePath=false diff --stat "$base" "$head" >"$out_dir/diff-stat.txt"
git -c core.quotePath=false -c diff.noprefix=false diff -M "$base" "$head" >"$out_dir/diff.patch"

python3 - "$template" "$prompt_file" "$base" "$head" "$what" "$requirements" "$tree_note" \
    "$out_dir/diff-stat.txt" "$out_dir/diff.patch" <<'PY'
import re, sys
template, out, base, head, what, reqs, tree_note, stat_path, diff_path = sys.argv[1:]
if template:
    text = open(template, encoding="utf-8").read()
else:
    text = """# Code Review

Review the change below against the requirements and repository conventions.

- **What was implemented:** {WHAT_WAS_IMPLEMENTED}
- **Base SHA:** {BASE_SHA}
- **Head SHA:** {HEAD_SHA}

## Requirements

{PLAN_REFERENCE}

## Output Format

Organize your review with:
- `### Strengths`
- `### Issues` split into `#### Critical (Must Fix)`, `#### Important (Should Fix)`, and `#### Minor (Nice to Have)` (write `None.` if empty)
- `### Assessment` with `**Ready to merge?** Yes / No / With fixes` and brief reasoning.
"""
values = {
    "WHAT_WAS_IMPLEMENTED": what, "DESCRIPTION": what,
    "PLAN_OR_REQUIREMENTS": ("the requirements below", reqs), "PLAN_REFERENCE": reqs,
    "BASE_SHA": base, "HEAD_SHA": head,
}
names = "|".join(values)
reqs_placed = False
def fill(m):
    global reqs_placed
    name = m.group("brace") or m.group("bracket")
    value = values[name]
    if isinstance(value, tuple):
        value = value[0] if m.group("brace") else value[1]
    reqs_placed |= name == "PLAN_REFERENCE" or (name == "PLAN_OR_REQUIREMENTS" and bool(m.group("bracket")))
    line_start = text.rfind("\n", 0, m.start()) + 1
    indent = re.match(r"[ \t]*", text[line_start:m.start()]).group(0)
    return value.replace("\n", "\n" + indent)
text = re.sub(r"(?<!`)(?:\{(?P<brace>" + names + r")\}|\[(?P<bracket>" + names + r")\])(?!`)", fill, text)
if not reqs_placed:
    text += f"\n\n## Requirements\n\n{reqs}\n"
stat = open(stat_path, encoding="utf-8", errors="replace").read()
diff = open(diff_path, encoding="utf-8", errors="replace").read()
longest_run = max((len(m.group(0)) for m in re.finditer(r"`+", diff)), default=0)
diff_fence = "`" * max(4, longest_run + 1)
text += f"""

## Rules for this run

- This review is read-only. Do not run shell commands, git, builds, or tests, and do not edit files. Terminal access is disabled, and a request to run a command aborts the review.
- The git commands above are for reference only; the diff they would print is included below.
- You may read files in the repository to check callers and contracts. {tree_note}
- Answer in the output format above. Cite file:line from the head version.

## Diff stat

```
{stat}```

## Full diff ({base[:7]}..{head[:7]})

{diff_fence}diff
{diff}{diff_fence}
"""
open(out, "w", encoding="utf-8").write(text)
PY

cmd=(acpx --cwd "$repo_root" --approve-reads --non-interactive-permissions deny --no-terminal
     --model "${AI_REVIEW_MODEL:-gemini-4-hydrogen}" --timeout "${AI_REVIEW_TIMEOUT:-1200}" --format text
     --agent "$(command -v agy) acp"
     exec --config-option "thought_level=${AI_REVIEW_THOUGHT:-high}" -f "$prompt_file")

printf 'ai-review: %s..%s, model %s (thought_level=%s), proxy %s\n' "$base" "$head" \
    "${AI_REVIEW_MODEL:-gemini-4-hydrogen}" "${AI_REVIEW_THOUGHT:-high}" "$shown_proxy" >&2
printf 'ai-review: prompt %s\n' "$prompt_file" >&2
if [[ $dry_run -eq 1 ]]; then
    printf '%q ' "${cmd[@]}"; printf '\n'
    exit 0
fi

status=0
printf 'Reviewed head: %s\n\n' "$head" >"$review_file"
"${cmd[@]}" 2>&1 | tee -a "$review_file" || status=$?

agent_errors=$(grep -E '^(⚠|AGY_ERROR)' "$review_file" || true)
last_line=$(grep -v '^[[:space:]]*$' "$review_file" | tail -n 1 || true)
if grep -Eq '^### Assessment[[:space:]]*$' "$review_file" && [[ $last_line == '[done] end_turn' ]]; then
    while IFS= read -r line; do
        [[ -z $line ]] || printf 'ai-review: note: the review completed after this agent message: %s\n' "$line" >&2
    done <<<"$agent_errors"
    [[ $status -eq 0 ]] || printf 'ai-review: note: acpx exited with status %s after a complete review\n' "$status" >&2
    printf 'ai-review: review of %s saved to %s\n' "$head" "$review_file" >&2
    exit 0
fi

diag=$agent_errors
[[ $status -eq 0 ]] || diag+=$'\n'$(tail -n 20 "$review_file")
hint=''
if grep -q 'User location is not supported' <<<"$diag"; then
    hint="the API rejected the request's region. The proxy ($shown_proxy) exits in an unsupported region; switch the proxy node (for example to the US) and rerun."
elif grep -q 'is not recognized as a known model\|did not advertise that model' <<<"$diag"; then
    hint="agy did not offer the model. Without a working proxy agy cannot load its model list; check AI_REVIEW_PROXY and AI_REVIEW_MODEL."
elif grep -q 'PERMISSION_DENIED' <<<"$diag"; then
    hint="the model asked for a denied permission (usually a command or a write) and acpx stopped. Rerun; if it repeats, tighten the prompt."
elif [[ $status -ne 0 ]] && grep -qi 'timed out\|timeout' <<<"$diag"; then
    hint="no answer within ${AI_REVIEW_TIMEOUT:-1200}s. Check the proxy, or raise AI_REVIEW_TIMEOUT."
elif [[ -n $agent_errors ]]; then
    hint="the review is incomplete, and acpx reported an agent error: $(head -n 1 <<<"$agent_errors")"
fi
if [[ -n $hint ]]; then
    die "review failed: $hint Output: $review_file"
fi
[[ $status -eq 0 ]] || die "acpx exited with status $status. Output: $review_file" "$status"
die "review of $head is incomplete: the output does not end with a \"### Assessment\" section and \"[done] end_turn\". Output: $review_file"
