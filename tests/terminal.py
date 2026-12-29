"""Runs a command in a real terminal and answers each question with keys.

Usage: terminal.py ANSWERS COMMAND... with the answers split by "|". Each letter
of an answer is a key from KEYS, and Enter follows the last one. It exits with
the command's code.
"""

from os import execvp, kill, read, waitpid, waitstatus_to_exitcode, write
from pty import fork
from re import sub
from select import select
from signal import SIGKILL
from sys import argv, stdout
from sys import exit as exit_with
from time import monotonic

LIMIT_SECONDS = 20
KEYS = {"d": "\x1b[B", "u": "\x1b[A", "s": " ", "a": "a", "c": "\x03"}
# The last words on the screen while a question waits.
HINTS = ("Enter: choose", "Enter: continue")


def main() -> int:
    """Types the answers and gives the command's exit code."""
    answers = argv[1].split("|")
    process, terminal = fork()
    if process == 0:
        execvp(argv[2], argv[2:])

    unanswered = ""
    give_up_at = monotonic() + LIMIT_SECONDS
    while monotonic() < give_up_at:
        if not select([terminal], [], [], 0.2)[0]:
            # The command is quiet, so it either works or waits for an answer.
            shown = sub(r"\x1b\[[0-9;?]*[A-Za-z]", "", unanswered)
            if answers and shown.endswith(HINTS):
                keys = "".join(KEYS[letter] for letter in answers.pop(0))
                write(terminal, f"{keys}\r".encode())
                unanswered = ""
            continue
        try:
            output = read(terminal, 65536).decode(errors="replace")
        except OSError:  # Linux reports the end of a terminal like this.
            break
        if not output:
            break
        unanswered += output
        stdout.write(output)
    else:
        # It still waits, such as for an answer that the test did not expect.
        print("\nSTOPPED: no end after", LIMIT_SECONDS, "seconds")
        kill(process, SIGKILL)
    return waitstatus_to_exitcode(waitpid(process, 0)[1])


if __name__ == "__main__":
    exit_with(main())
