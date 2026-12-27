#!/usr/bin/env bash

set -euo pipefail

if [[ $# -lt 1 || $# -gt 2 ]]; then
  echo "usage: count-lines.sh <base-ref> [head-ref]" >&2
  exit 2
fi

cd "$(git rev-parse --show-toplevel)"
base=$(git merge-base "$1" "${2:-HEAD}")
cap=${SLICE_CAP:-1000}

excludes=(
  ':(exclude,glob)pnpm-lock.yaml'
  ':(exclude,glob)**/*.snap'
  ':(exclude,glob)mockups/**'
  ':(exclude,glob)packages/db/migrations/meta/**'
)

if [[ $# -eq 2 ]]; then
  numstat=$(git diff --numstat "$base" "$2" -- . "${excludes[@]}")
else
  tmp_index=$(mktemp)
  trap 'rm -f "$tmp_index"' EXIT
  cp "$(git rev-parse --git-path index)" "$tmp_index"
  export GIT_INDEX_FILE=$tmp_index
  git add --intent-to-add --all . >/dev/null 2>&1 || true
  numstat=$(git diff --numstat "$base" -- . "${excludes[@]}")
fi

total=0
rows=""
while IFS=$'\t' read -r added deleted path; do
  [[ -z "${path:-}" || "$added" == "-" ]] && continue
  lines=$((added + deleted))
  total=$((total + lines))
  rows+=$(printf '%6d  %s' "$lines" "$path")$'\n'
done <<<"$numstat"

if [[ -n "$rows" ]]; then
  printf '%s' "$rows" | sort -rn
fi
echo "------"
printf '%6d  total (cap %d)\n' "$total" "$cap"

if (( total > cap )); then
  echo "OVER THE CAP by $((total - cap)) lines: split before committing." >&2
  exit 1
fi
