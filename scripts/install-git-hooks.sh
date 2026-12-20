#!/bin/bash
# Point Git at the tracked hooks in .githooks/: pre-push refuses direct pushes
# to main. Run once per clone from the repository root; worktrees share the
# setting and each uses its own checked-out .githooks/.
#
#   scripts/install-git-hooks.sh          install
#   scripts/install-git-hooks.sh --check  exit 1 when not installed
#   scripts/install-git-hooks.sh --help   print this help
set -euo pipefail

usage() { awk 'NR > 1 && !/^#/ { exit } NR > 1 { sub(/^# ?/, ""); print }' "${BASH_SOURCE[0]}"; }
case $#:${1:-} in
    0: | 1:--check) ;;
    1:-h | 1:--help) usage; exit 0 ;;
    *) usage >&2; exit 2 ;;
esac

cd "$(dirname "${BASH_SOURCE[0]}")/.."
current=$(git config --get core.hooksPath || true)

if [[ ${1:-} == --check ]]; then
    [[ $current == .githooks ]] && exit 0
    printf 'Git hooks are not installed (core.hooksPath=%s). Run scripts/install-git-hooks.sh.\n' "${current:-unset}" >&2
    exit 1
fi

if [[ -n $current && $current != .githooks ]]; then
    printf 'core.hooksPath is already %s. Merge its hooks with .githooks/ by hand, then set it to .githooks.\n' "$current" >&2
    exit 1
fi

# Setting core.hooksPath makes Git ignore .git/hooks; name any hook that stops running.
hooks_dir=$(git rev-parse --git-common-dir)/hooks
if [[ -d $hooks_dir ]]; then
    for hook in "$hooks_dir"/*; do
        [[ -f $hook && -x $hook && $hook != *.sample ]] || continue
        printf 'warning: %s will no longer run; copy what it does into .githooks/ if you still need it.\n' "$hook" >&2
    done
fi

git config core.hooksPath .githooks
printf 'Installed: core.hooksPath=.githooks (pre-push refuses direct pushes to main).\n'
