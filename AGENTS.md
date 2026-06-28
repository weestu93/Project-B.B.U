# AGENTS.md

## Cursor Cloud specific instructions

### Repo layout (important, non-obvious)

`main` contains only `README.md`. The actual products live on separate feature
branches, so check out the relevant branch before working:

- `cursor/airsoft-project-document-ddeb` — Airsoft marshal **CLI + web dashboard**
  + tests + hardware plan (most complete airsoft branch).
- `cursor/setup-dev-environment-4a16` — Airsoft marshal **CLI only** + tests.
- `cursor/idle-rpg-game-65db` — standalone **browser Idle RPG** game.

Everything is **dependency-free**: Python 3.12 standard library (airsoft) and
vanilla HTML/CSS/JS (idle RPG). There is no package manager file, virtualenv,
lockfile, Docker, or database anywhere. Nothing needs to be installed — the
update script only verifies the Python runtime.

### Airsoft marshal (Python 3.12, stdlib only)

- CLI: `python3 marshal_terminal.py --unit objective-1` (interactive `cmd`
  shell). For non-interactive runs pipe commands via stdin, e.g.
  `printf 'mode domination\nstart\nstatus\nquit\n' | python3 marshal_terminal.py`.
- Web dashboard: `python3 marshal_web.py --unit objective-1 --host 0.0.0.0 --port 8080`,
  then open `http://localhost:8080`. The UI polls `/api/state` every second.
- Outbound "LoRa" messages are appended to `marshal-outbox.jsonl` (gitignored)
  in the working dir; override with `--outbox <path>`. No real LoRa/Arduino code
  exists yet — inbound unit updates are simulated via the CLI `rx` command or
  `POST /api/rx`.
- Web API endpoints (reliable for scripted/E2E testing):
  `/api/state`, `/api/settings`, `/api/control`, `/api/units`, `/api/force`,
  `/api/rx`. Driving the scoreboard via `POST /api/rx`
  (`{"unit_id":"objective-1","control":"blue","yellow_score":10,"blue_score":20}`)
  works end-to-end. Note: the in-page "Simulate Unit Status" form and the mode
  `<select>` can be finicky to drive via UI automation; the `/api/*` endpoints
  and the per-unit Force buttons are the dependable paths.
- Tests use stdlib `unittest` (pytest is NOT installed):
  `python3 -m unittest test_marshal_terminal -v` and
  `python3 -m unittest test_marshal_web -v`.
- No linter is configured; `python3 -m py_compile *.py` is a quick syntax check.
  There is no build step.

### Idle RPG (vanilla JS, browser only)

- Uses ES modules, so it must be served over HTTP (opening `index.html` via
  `file://` will fail module loading). Serve with `python3 -m http.server 8090`
  from the branch root, then open `http://localhost:8090/`.
- Fully client-side; saves to browser `localStorage` (key `idleRPG_v2`). No
  backend, no build step. `node --check js/*.js` is a quick syntax check.
