# AGENTS.md

## Cursor Cloud specific instructions

This repo is a dependency-free Python 3.12 prototype (stdlib only). There is no
package manager file, virtualenv, or third-party dependency to install.

Services / how to run:

- App: the Airsoft marshal terminal CLI (`marshal_terminal.py`). It is an
  interactive `cmd` shell. Run it with `python3 marshal_terminal.py --unit <id>`.
  For non-interactive testing, pipe commands via stdin, e.g.:
  `printf 'mode domination\nstart\nstatus\nquit\n' | python3 marshal_terminal.py`.
  See `README.md` for the full command list.
- Outbound marshal messages are appended to `marshal-outbox.jsonl` (gitignored)
  in the current working directory; override with `--outbox <path>`.

Test / lint / build:

- Tests use stdlib `unittest` (pytest is not installed): `python3 -m unittest test_marshal_terminal -v`.
- No linter is configured; `python3 -m py_compile *.py` is a quick syntax check.
- There is no build step.
