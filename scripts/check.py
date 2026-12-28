"""Checks every skill: frontmatter, size, links, dashes and README rows."""

from pathlib import Path
from re import DOTALL
from re import compile as compile_pattern
from re import match as match_start
from sys import exit as exit_with

ROOT = Path(__file__).resolve().parent.parent
MAX_LINES = 500
MAX_DESCRIPTION = 1024
ALLOWED_FIELDS = {"name", "description"}
LOCAL_LINK = compile_pattern(r"\]\((?!https?://|#)([^)#]+)")
DASHES = compile_pattern("[\u2013\u2014]")


def read_frontmatter(text: str) -> dict[str, str] | None:
    """Reads the `key: value` lines at the top of a skill page.

    Args:
        text: The whole page.

    Returns:
        The fields by name, or None when the block is missing or malformed.
    """
    block = match_start(r"---\n(.*?)\n---\n", text, DOTALL)
    if block is None:
        return None

    fields: dict[str, str] = {}
    for line in block[1].splitlines():
        key, separator, value = line.partition(": ")
        # A second ": " would need quotes in YAML, and some tools then fail.
        if not separator or ": " in value:
            return None
        fields[key] = value.strip()
    return fields


def frontmatter_problems(folder_name: str, text: str) -> list[str]:
    """Lists what is wrong with the frontmatter of one SKILL.md.

    Args:
        folder_name: The skill's folder, which its name must match.
        text: The whole page.

    Returns:
        One sentence per problem. Empty when all is well.
    """
    fields = read_frontmatter(text)
    if fields is None:
        return ["frontmatter must be one `key: value` per line"]

    problems: list[str] = []
    if set(fields) != ALLOWED_FIELDS:
        problems.append("frontmatter must hold only name and description")
    if fields.get("name") != folder_name:
        problems.append("name must match the folder")
    if len(fields.get("description", "")) > MAX_DESCRIPTION:
        problems.append(f"description is over {MAX_DESCRIPTION} characters")
    return problems


def link_problems(folder: Path) -> list[str]:
    """Lists links that point to files that do not exist.

    Args:
        folder: One skill folder. Every page inside it is read.

    Returns:
        One sentence per broken link.
    """
    problems: list[str] = []
    for page in folder.rglob("*.md"):
        text = page.read_text(encoding="utf-8")
        for target in LOCAL_LINK.findall(text):
            linked_file = page.parent / target
            if not linked_file.exists():
                problems.append(f"{page.name} links to missing {target}")
    return problems


def skill_problems(folder: Path, readme: str) -> list[str]:
    """Lists everything wrong with one skill folder.

    Args:
        folder: The skill folder.
        readme: The text of README.md, which must mention the skill.

    Returns:
        One sentence per problem, starting with the skill's name.
    """
    skill_file = folder / "SKILL.md"
    if not skill_file.is_file():
        return [f"{folder.name}: SKILL.md is missing"]

    text = skill_file.read_text(encoding="utf-8")
    problems = frontmatter_problems(folder.name, text)
    if len(text.splitlines()) > MAX_LINES:
        problems.append(f"SKILL.md is over {MAX_LINES} lines")
    if f"`{folder.name}`" not in readme:
        problems.append("README.md does not list it")
    problems += link_problems(folder)
    return [f"{folder.name}: {problem}" for problem in problems]


def dash_problems() -> list[str]:
    """Lists pages that hold an em dash or an en dash.

    Returns:
        One sentence per page.
    """
    pages = sorted(ROOT.rglob("*.md"))
    return [
        f"{page.relative_to(ROOT)}: has an em or en dash"
        for page in pages
        if DASHES.search(page.read_text(encoding="utf-8"))
    ]


def main() -> int:
    """Prints every problem.

    Returns:
        The exit code: 1 when there is a problem, otherwise 0.
    """
    readme = (ROOT / "README.md").read_text(encoding="utf-8")
    folders = sorted(
        path for path in (ROOT / "skills").iterdir() if path.is_dir()
    )

    problems: list[str] = []
    for folder in folders:
        problems += skill_problems(folder, readme)
    problems += dash_problems()

    if problems:
        print("\n".join(problems))
        return 1
    print(f"{len(folders)} skills are fine")
    return 0


if __name__ == "__main__":
    exit_with(main())
