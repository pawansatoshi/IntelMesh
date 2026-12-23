#!/usr/bin/env bash
# Back up every pushed branch and tag into one git bundle, and prove that a bundle restores.
#   scripts/backup.sh create OUT_DIR          needs all branches fetched; writes the bundle, its refs and a SHA-256
#   scripts/backup.sh restore BUNDLE NEW_DIR  checks the bundle, clones it and compares every branch
# Only pushed commits are included. Local files, secrets and private evaluation rows never are.
set -euo pipefail
usage(){ sed -n '2,5s/^# \{0,1\}//p' "$0"; exit 2; }
refs(){ git -C "$1" for-each-ref --format='%(objectname) %(refname)' refs/heads refs/tags | LC_ALL=C sort -k2; }

create(){
  mkdir -p "$1"
  local out stamp name
  out=$(cd "$1" && pwd); work=$(mktemp -d); trap 'rm -rf "$work"' EXIT  # global, so the trap can still read it
  stamp=$(date -u +%Y%m%dT%H%M%SZ); name="IntelMesh-$stamp"
  # A bare copy turns the remote branches into plain ones, so the bundle restores without tricks.
  git init -q --bare "$work/copy.git"
  git -C "$work/copy.git" fetch -q "$(git rev-parse --absolute-git-dir)" 'refs/remotes/origin/*:refs/heads/*' 'refs/tags/*:refs/tags/*' '^refs/remotes/origin/HEAD'
  # Stop rather than copy a leaked key to more places. Prints where, never the match.
  local pattern='anjoman_[A-Za-z0-9]{24,}|gh[pousr]_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{50}|sk-ant-[A-Za-z0-9_-]{30}|AKIA[0-9A-Z]{16}|AIza[A-Za-z0-9_-]{35}|-----BEGIN [A-Z ]*PRIVATE KEY-----'
  local hits
  hits=$(git -C "$work/copy.git" log --all --format='commit %h' -G"$pattern" --extended-regexp --name-only)
  if [ -n "$hits" ]; then echo "Possible secret in history, no backup made:" >&2; echo "$hits" >&2; exit 1; fi
  refs "$work/copy.git" >"$out/$name.refs"
  git -C "$work/copy.git" bundle create -q "$out/$name.bundle" --branches --tags
  (cd "$out" && sha256sum "$name.bundle" "$name.refs" >"$name.sha256")
  echo "$out/$name.bundle"
}

restore(){
  local bundle=$1 dir=$2 base
  [ ! -e "$dir" ] || { echo "$dir already exists" >&2; exit 1; }
  base=${bundle%.bundle}
  (cd "$(dirname "$bundle")" && sha256sum --quiet -c "$(basename "$base").sha256")
  git init -q "$dir"
  git -C "$dir" fetch -q --update-head-ok "$(realpath "$bundle")" 'refs/heads/*:refs/heads/*' 'refs/tags/*:refs/tags/*'
  git -C "$dir" fsck --full --strict --no-dangling
  diff "$base.refs" <(refs "$dir")
  git -C "$dir" checkout -q feat/science-workbench
  echo "Restored $(wc -l <"$base.refs") refs, all identical, into $dir"
}

case "${1:-}" in
  create) [ $# = 2 ] || usage; create "$2";;
  restore) [ $# = 3 ] || usage; restore "$2" "$3";;
  *) usage;;
esac
