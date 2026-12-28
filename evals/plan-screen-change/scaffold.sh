#!/usr/bin/env bash
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
cp -R "$here/files/." .
git init -q -b main
git config user.name dev
git config user.email dev@example.com
git add -A
git commit -qm "feat: recipe page"
