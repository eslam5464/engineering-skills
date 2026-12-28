#!/usr/bin/env bash
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
cp -R "$here/files/." .
git init -q -b main
git config user.name dev
git config user.email dev@example.com
git add -A
git commit -qm "feat: orders"
mkdir -p .agents/skills/tdd .claude
echo "# tdd" > .agents/skills/tdd/SKILL.md
echo "{}" > .claude/settings.json
python3 -m shop.seed --database shop.db
