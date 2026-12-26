"""Checks every skill: frontmatter, size, links, dashes and README rows."""

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MAX_LINES = 500
MAX_DESCRIPTION = 1024
LINK = re.compile(r"\]\((?!https?://|#)([^)#]+)")
DASHES = re.compile("[\u2013\u2014]")


def frontmatter(text: str) -> dict[str, str] | None:
    """Reads simple `key: value` frontmatter, or None when it is malformed."""
    match = re.match(r"---\n(.*?)\n---\n", text, re.DOTALL)
    if match is None:
        return None
    fields = {}
    for line in match[1].splitlines():
        key, separator, value = line.partition(": ")
        if not separator or ": " in value:
            return None
        fields[key] = value.strip()
    return fields


def check_skill(folder: Path, readme: str) -> list[str]:
    """Lists what is wrong with one skill folder."""
    path = folder / "SKILL.md"
    if not path.is_file():
        return [f"{folder.name}: SKILL.md is missing"]
    text = path.read_text(encoding="utf-8")
    problems = []
    fields = frontmatter(text)
    if fields is None:
        problems.append("frontmatter must be one `key: value` per line")
    else:
        if set(fields) != {"name", "description"}:
            problems.append("frontmatter must hold only name and description")
        if fields.get("name") != folder.name:
            problems.append("name must match the folder")
        if len(fields.get("description", "")) > MAX_DESCRIPTION:
            problems.append(f"description is over {MAX_DESCRIPTION} characters")
    if len(text.splitlines()) > MAX_LINES:
        problems.append(f"SKILL.md is over {MAX_LINES} lines")
    if f"`{folder.name}`" not in readme:
        problems.append("README.md does not list it")
    for page in folder.rglob("*.md"):
        for target in LINK.findall(page.read_text(encoding="utf-8")):
            if not (page.parent / target).exists():
                problems.append(f"{page.name} links to missing {target}")
    return [f"{folder.name}: {problem}" for problem in problems]


def main() -> int:
    """Prints every problem. Returns 1 when there is one."""
    readme = (ROOT / "README.md").read_text(encoding="utf-8")
    folders = sorted(p for p in (ROOT / "skills").iterdir() if p.is_dir())
    problems = [p for folder in folders for p in check_skill(folder, readme)]
    for page in ROOT.rglob("*.md"):
        if DASHES.search(page.read_text(encoding="utf-8")):
            problems.append(f"{page.relative_to(ROOT)}: has an em or en dash")
    print("\n".join(problems) or f"{len(folders)} skills are fine")
    return bool(problems)


if __name__ == "__main__":
    sys.exit(main())
