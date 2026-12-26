#!/usr/bin/env bash
# Builds a repo: the starting files on main, the change on branch "task".
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
cp -R "$here/files/." .
git init -q -b main
git config user.name dev
git config user.email dev@example.com
git add -A
git commit -qm "feat: orders"
git switch -qc task
git apply "$here/change.patch"
git add -A
git commit -qm "feat: task"
