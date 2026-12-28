"""Tests the commit-msg hook through real git commits."""

from pathlib import Path
from shutil import copy
from subprocess import run
from tempfile import TemporaryDirectory
from unittest import TestCase, main

ROOT = Path(__file__).parent.parent
HOOK = ROOT / "skills/engineering-standards/scripts/commit-msg"


class CommitMsgTest(TestCase):
    def setUp(self) -> None:
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.repo = folder.name
        self.git("init", "-q")
        copy(HOOK, Path(self.repo, ".git/hooks/commit-msg"))

    def git(self, *args: str) -> str:
        identity = ["-c", "user.name=Dev", "-c", "user.email=dev@example.com"]
        result = run(
            ["git", *identity, *args],
            cwd=self.repo,
            check=True,
            capture_output=True,
            text=True,
        )
        return result.stdout

    def committed(self, message: str) -> str:
        self.git("commit", "-q", "--allow-empty", "-m", message)
        return self.git("log", "-1", "--format=%B").strip()

    def test_removes_ai_credit(self) -> None:
        for line in [
            "Co-Authored-By: Claude <noreply@anthropic.com>",
            "Co-Authored-By: Claude Opus 5.6 (1M context) <noreply@anthropic.com>",
            "Co-authored-by: Copilot <copilot@github.com>",
            "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>",
            "Co-authored-by: Codex <noreply@openai.com>",
            "Co-authored-by: Cursor <cursoragent@cursor.com>",
            "Co-authored-by: OpenCode",
            "\U0001f916 Generated with [Claude Code](https://claude.com/claude-code)",
            "Claude-Session: https://claude.ai/code/session_1",
        ]:
            with self.subTest(line=line):
                self.assertEqual(
                    self.committed(f"feat: x\n\nWhy.\n\n{line}"),
                    "feat: x\n\nWhy.",
                )

    def test_keeps_people_and_ordinary_text(self) -> None:
        for body in [
            "Co-authored-by: Claude Dupont <claude.dupont@example.fr>",
            "Co-authored-by: Mona <mona@users.noreply.github.com>",
            "Made by hand, then checked against Codex output.",
            "Generated with protoc 5.",
            "Fix the Claude client timeout.",
        ]:
            with self.subTest(body=body):
                message = f"feat: x\n\n{body}"
                self.assertEqual(self.committed(message), message)


if __name__ == "__main__":
    main()
