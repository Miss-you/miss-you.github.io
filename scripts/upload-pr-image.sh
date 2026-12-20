#!/bin/bash
# Attach screenshots to a PR with `gh --attach` (gh 2.99.0 or later), so they
# render inline without committing binaries to the repository.
#
# Usage:
#   scripts/upload-pr-image.sh [--repo OWNER/NAME] [--edit] [--body-file FILE] PR FILE[#ALT] [FILE[#ALT] ...]
#
# By default it posts one PR comment holding the images. With --edit it
# appends them to the PR description instead. With --body-file, references
# such as ![alt](./shot.png) in that file are rewritten to the uploaded images
# (paths resolve against the body file's directory); unreferenced files are
# appended. With --edit and --body-file, the file replaces the whole PR
# description. Text after the first # in FILE#ALT is the alt text.
set -euo pipefail

usage() {
    printf 'Usage: %s [--repo OWNER/NAME] [--edit] [--body-file FILE] PR FILE[#ALT] [FILE[#ALT] ...]\n' "$0"
}

die_usage() {
    printf '%s\n' "$1" >&2
    usage >&2
    exit 2
}

repo=${GH_REPO:-Miss-you/miss-you.github.io}
mode=comment
body_file=
while (($#)); do
    case $1 in
        -h | --help)
            usage
            exit 0
            ;;
        --repo)
            [[ -n ${2:-} ]] || die_usage '--repo needs OWNER/NAME'
            repo=$2
            shift 2
            ;;
        --edit)
            mode=edit
            shift
            ;;
        --body-file)
            [[ -n ${2:-} ]] || die_usage '--body-file needs a file'
            body_file=$2
            [[ -f $body_file ]] || die_usage "Body file not found: $body_file"
            shift 2
            ;;
        --)
            shift
            break
            ;;
        -*)
            die_usage "Unknown option: $1"
            ;;
        *)
            break
            ;;
        esac
done
if (($# < 2)) || [[ ! $1 =~ ^[0-9]+$ ]]; then
    usage >&2
    exit 2
fi
pr=$1
shift

command -v gh >/dev/null || { printf 'gh is not installed (brew install gh)\n' >&2; exit 1; }
version=$(gh --version | awk 'NR == 1 { print $3 }')
IFS=. read -r major minor _ <<<"$version"
if [[ ! $major =~ ^[0-9]+$ || ! $minor =~ ^[0-9]+$ ]] || ((major < 2 || (major == 2 && minor < 99))); then
    printf 'gh %s has no --attach; it needs 2.99.0 or later (brew upgrade gh)\n' "$version" >&2
    exit 1
fi

# Check every file before gh uploads anything.
attach=()
for arg in "$@"; do
    path=${arg%%#*}
    name=$(basename -- "$path")
    if [[ ! -f $path || ! -s $path ]]; then
        printf 'File not found or empty: %s\n' "$path" >&2
        exit 2
    fi
    [[ $name == *.* ]] || name=
    case $(printf '%s' "${name##*.}" | tr '[:upper:]' '[:lower:]') in
        png | jpg | jpeg | gif | mp4 | mov) ;;
        *)
            printf 'Unsupported file type (want png, jpg, gif, mp4, mov): %s\n' "$path" >&2
            exit 2
            ;;
    esac
    attach+=(--attach "$arg")
done

body=()
if [[ -n $body_file ]]; then
    body=(--body-file "$body_file")
elif [[ $mode == comment ]]; then
    body=(--body 'Screenshots')
fi

# ${body[@]+...} keeps bash 3.2 (macOS /bin/bash) from failing on an empty array under set -u.
gh pr "$mode" "$pr" --repo "$repo" ${body[@]+"${body[@]}"} "${attach[@]}"
