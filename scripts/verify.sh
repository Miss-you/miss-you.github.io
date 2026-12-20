#!/bin/bash
# Canonical local verification entrypoint for miss-you.github.io.
# Mirrors .github/workflows/deploy.yml plus post/wordcount checks, and writes
# logs and summary.json under output/verify/.
# Installs missing tool dependencies with npm ci --ignore-scripts.
#
#   ./scripts/verify.sh                run core checks (posts, node tests, Hugo build, python tests, wordcount)
#   ./scripts/verify.sh --with-browser also run Playwright blog acceptance tests
#   ./scripts/verify.sh --help         print this help
set -euo pipefail

usage() { awk 'NR > 1 && !/^#/ { exit } NR > 1 { sub(/^# ?/, ""); print }' "${BASH_SOURCE[0]}"; }

with_browser=0
while [[ $# -gt 0 ]]; do
    case $1 in
        --with-browser) with_browser=1; shift ;;
        -h|--help) usage; exit 0 ;;
        *) printf 'verify: unknown option %s\n' "$1" >&2; usage >&2; exit 2 ;;
    esac
done

cd "$(dirname "${BASH_SOURCE[0]}")/.."

out_dir=${VERIFY_OUT_DIR:-output/verify}
mkdir -p "$out_dir"

if ! scripts/install-git-hooks.sh --check >/dev/null 2>&1; then
    printf 'verify: warning: Git hooks are not installed. Run scripts/install-git-hooks.sh.\n' >&2
fi

total=0
passed=0
warned=0
failed=0
skipped=0
results_file="$out_dir/results.tsv"
: >"$results_file"

run_step() {
    local name=$1
    shift
    local log="$out_dir/${name}.log"
    total=$((total + 1))
    printf '==> %s\n' "$name"
    if "$@" </dev/null >"$log" 2>&1; then
        step_ok=1
        passed=$((passed + 1))
        printf '%s\tpass\t%s\n' "$name" "$log" >>"$results_file"
        printf '    PASS (%s)\n' "$log"
    else
        step_ok=0
        failed=$((failed + 1))
        printf '%s\tfail\t%s\n' "$name" "$log" >>"$results_file"
        printf '    FAIL (%s)\n' "$log" >&2
        tail -n 30 "$log" >&2
    fi
}

# Strict checks fail on missing metadata or actual unit mismatches.
# Keep heuristic language suggestions visible as warnings.
run_advisory_step() {
    local name=$1
    shift
    local log="$out_dir/${name}.log"
    total=$((total + 1))
    printf '==> %s\n' "$name"
    if "$@" </dev/null >"$log" 2>&1; then
        if grep -qE '❌|⚠️' "$log"; then
            warned=$((warned + 1))
            printf '%s\twarn\t%s\n' "$name" "$log" >>"$results_file"
            printf '    WARN (advisory warnings found; see %s)\n' "$log" >&2
        else
            passed=$((passed + 1))
            printf '%s\tpass\t%s\n' "$name" "$log" >>"$results_file"
            printf '    PASS (%s)\n' "$log"
        fi
    else
        failed=$((failed + 1))
        printf '%s\tfail\t%s\n' "$name" "$log" >>"$results_file"
        printf '    FAIL (%s)\n' "$log" >&2
        tail -n 30 "$log" >&2
    fi
}

skip_step() {
    local name=$1
    local reason=$2
    total=$((total + 1))
    skipped=$((skipped + 1))
    printf '%s\tskip\t%s\n' "$name" "$reason" >>"$results_file"
    printf '==> %s\n    SKIP (%s)\n' "$name" "$reason"
}

check_tool() {
    local name=$1 dir=$2
    if [[ ! -d $dir/node_modules ]]; then
        run_step "$name-install" npm --prefix "$dir" ci --ignore-scripts
        if (( ! step_ok )); then
            skip_step "$name-test" "$name-install failed"
            skip_step "$name-typecheck" "$name-install failed"
            skip_step "build-$name" "$name-install failed"
            assets_ready=0
            return
        fi
    fi
    run_step "$name-test" npm --prefix "$dir" test
    run_step "$name-typecheck" npm --prefix "$dir" run typecheck
    run_step "build-$name" node "scripts/build-$name.mjs"
    if (( ! step_ok )); then assets_ready=0; fi
}

run_advisory_step "check-posts" python3 check-posts.py --strict
run_step "node-tests" node --test tests/*.test.mjs

assets_ready=1
check_tool text-compare tools/text-compare-lite
check_tool world-hero tools/world-hero

if (( assets_ready )); then
    run_step "hugo-build" hugo --minify --buildFuture
else
    skip_step "hugo-build" "required tool assets unavailable"
fi

if (( assets_ready && step_ok )); then
    run_step "seo" python3 scripts/check-seo.py --dir public
    run_step "python-tests" python3 -m unittest discover -s tests -p 'test_*.py'
    run_advisory_step "check-wordcount" ./check-wordcount.sh --strict
    if (( with_browser )); then
        run_step "browser-acceptance" npm --prefix tools/text-compare-lite run test:blog
    fi
else
    for name in seo python-tests check-wordcount; do
        skip_step "$name" "Hugo build unavailable"
    done
    if (( with_browser )); then
        skip_step "browser-acceptance" "Hugo build unavailable"
    fi
fi

python3 - "$results_file" "$out_dir/summary.json" "$total" "$passed" "$warned" "$failed" "$skipped" <<'PY'
import json, sys, datetime
results_path, out_path, total, passed, warned, failed, skipped = sys.argv[1:]
steps = []
with open(results_path, encoding="utf-8") as f:
    for line in f:
        name, status, detail = line.rstrip("\n").split("\t", 2)
        steps.append({"name": name, "status": status, "detail": detail})
summary = {
    "timestamp": datetime.datetime.now(datetime.timezone.utc).isoformat(),
    "total": int(total),
    "passed": int(passed),
    "warned": int(warned),
    "failed": int(failed),
    "skipped": int(skipped),
    "steps": steps,
}
with open(out_path, "w", encoding="utf-8") as f:
    json.dump(summary, f, indent=2, ensure_ascii=False)
    f.write("\n")
PY

printf '\nverify summary: total=%d passed=%d warned=%d failed=%d skipped=%d (details: %s/summary.json)\n' \
    "$total" "$passed" "$warned" "$failed" "$skipped" "$out_dir"

[[ $failed -eq 0 ]]
