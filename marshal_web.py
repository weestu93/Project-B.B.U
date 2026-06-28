#!/usr/bin/env python3
"""Browser-based marshal terminal front end.

Run this on the Linux-capable marshal unit, then open the shown local URL in a
browser. The implementation uses only Python's standard library and the shared
marshal terminal backend.
"""

from __future__ import annotations

import argparse
import json
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

from marshal_terminal import (
    GameMode,
    MarshalTerminal,
    Team,
    apply_setting,
    unit_payload,
)


HTML_PAGE = """<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Airsoft Marshal Terminal</title>
  <style>
    :root {
      color-scheme: dark;
      --bg: #101418;
      --panel: #1b232d;
      --panel-strong: #243140;
      --text: #f2f6fb;
      --muted: #aab7c4;
      --border: #354252;
      --yellow: #f9d44a;
      --blue: #4aa3ff;
      --danger: #ff6b6b;
      --ok: #43d17a;
    }

    * {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      background: radial-gradient(circle at top left, #1f3448, var(--bg) 36rem);
      color: var(--text);
      font-family: Arial, Helvetica, sans-serif;
    }

    header {
      padding: 1.25rem;
      border-bottom: 1px solid var(--border);
      background: rgba(16, 20, 24, 0.82);
      position: sticky;
      top: 0;
      z-index: 2;
      backdrop-filter: blur(8px);
    }

    h1, h2, h3 {
      margin: 0;
    }

    h1 {
      font-size: clamp(1.5rem, 4vw, 2.25rem);
    }

    main {
      display: grid;
      gap: 1rem;
      grid-template-columns: repeat(auto-fit, minmax(18rem, 1fr));
      padding: 1rem;
    }

    .panel {
      background: rgba(27, 35, 45, 0.94);
      border: 1px solid var(--border);
      border-radius: 1rem;
      padding: 1rem;
      box-shadow: 0 1rem 2.5rem rgba(0, 0, 0, 0.2);
    }

    .wide {
      grid-column: 1 / -1;
    }

    .score-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1rem;
      margin-top: 1rem;
    }

    .score-card {
      border-radius: 0.75rem;
      padding: 1rem;
      color: #101418;
      min-height: 7rem;
    }

    .score-card.yellow {
      background: linear-gradient(145deg, #ffe978, var(--yellow));
    }

    .score-card.blue {
      background: linear-gradient(145deg, #7bc3ff, var(--blue));
    }

    .score-value {
      display: block;
      font-size: clamp(3rem, 12vw, 6rem);
      font-weight: 800;
      line-height: 1;
    }

    .meta {
      color: var(--muted);
      margin-top: 0.5rem;
    }

    label {
      color: var(--muted);
      display: block;
      font-size: 0.9rem;
      margin: 0.75rem 0 0.25rem;
    }

    input, select {
      width: 100%;
      border: 1px solid var(--border);
      border-radius: 0.55rem;
      background: #0d1217;
      color: var(--text);
      padding: 0.7rem;
      font-size: 1rem;
    }

    input[type="checkbox"] {
      width: auto;
      transform: scale(1.2);
      margin-right: 0.5rem;
    }

    button {
      border: 0;
      border-radius: 0.6rem;
      background: var(--panel-strong);
      color: var(--text);
      cursor: pointer;
      font-size: 1rem;
      font-weight: 700;
      padding: 0.75rem 1rem;
      margin: 0.25rem 0.25rem 0.25rem 0;
    }

    button:hover {
      filter: brightness(1.14);
    }

    .primary {
      background: var(--ok);
      color: #07120b;
    }

    .danger {
      background: var(--danger);
      color: #210505;
    }

    .yellow-button {
      background: var(--yellow);
      color: #201900;
    }

    .blue-button {
      background: var(--blue);
      color: #031222;
    }

    .button-row {
      display: flex;
      flex-wrap: wrap;
      gap: 0.35rem;
      margin-top: 0.75rem;
    }

    .unit-list {
      display: grid;
      gap: 0.75rem;
      margin-top: 1rem;
    }

    .unit-card {
      border: 1px solid var(--border);
      border-left: 0.5rem solid var(--muted);
      border-radius: 0.75rem;
      padding: 0.75rem;
      background: #121920;
    }

    .unit-card.yellow {
      border-left-color: var(--yellow);
    }

    .unit-card.blue {
      border-left-color: var(--blue);
    }

    .unit-card.neutral {
      border-left-color: var(--muted);
    }

    .log {
      background: #080b0f;
      border: 1px solid var(--border);
      border-radius: 0.75rem;
      min-height: 8rem;
      max-height: 16rem;
      overflow: auto;
      padding: 0.75rem;
      white-space: pre-wrap;
      color: #d8e1ea;
      font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
      font-size: 0.86rem;
    }
  </style>
</head>
<body>
  <header>
    <h1>Airsoft Marshal Terminal</h1>
    <div class="meta" id="summary">Loading...</div>
  </header>

  <main>
    <section class="panel wide">
      <h2>Live Scoreboard</h2>
      <div class="score-grid">
        <div class="score-card yellow">
          <strong>Yellow</strong>
          <span class="score-value" id="yellow-score">0</span>
        </div>
        <div class="score-card blue">
          <strong>Blue</strong>
          <span class="score-value" id="blue-score">0</span>
        </div>
      </div>
      <div class="button-row">
        <button class="primary" data-control="start">Start</button>
        <button data-control="pause">Pause</button>
        <button data-control="resume">Resume</button>
        <button class="danger" data-control="stop">Stop</button>
        <button data-control="reset">Reset</button>
      </div>
    </section>

    <section class="panel">
      <h2>Game Setup</h2>
      <label for="mode">Game mode</label>
      <select id="mode">
        <option value="koth">KOTH</option>
        <option value="domination">Domination</option>
        <option value="tug-of-war">Tug of War</option>
        <option value="capture-race">Capture Race</option>
        <option value="holdout">Holdout</option>
      </select>

      <label for="time-limit">Time limit, minutes</label>
      <input id="time-limit" type="number" min="1" placeholder="15">

      <label for="score-limit">Score limit, optional</label>
      <input id="score-limit" type="number" min="1" placeholder="No limit">

      <label for="capture-hold">Capture hold, seconds</label>
      <input id="capture-hold" type="number" min="1" placeholder="5">

      <label for="capture-target">Capture target</label>
      <input id="capture-target" type="number" min="1" placeholder="5">

      <label for="hold-time">Required hold, seconds</label>
      <input id="hold-time" type="number" min="1" placeholder="300">

      <label>
        <input id="neutral-before-capture" type="checkbox">
        Neutral before capture
      </label>

      <button class="primary" id="save-settings">Save settings</button>
    </section>

    <section class="panel">
      <h2>Units</h2>
      <label for="unit-id">Add unit</label>
      <input id="unit-id" placeholder="objective-1">
      <button id="add-unit">Add unit</button>
      <div class="unit-list" id="units"></div>
    </section>

    <section class="panel">
      <h2>Simulate Unit Status</h2>
      <label for="rx-unit">Unit ID</label>
      <input id="rx-unit" placeholder="objective-1">
      <label for="rx-control">Control</label>
      <select id="rx-control">
        <option value="neutral">Neutral</option>
        <option value="yellow">Yellow</option>
        <option value="blue">Blue</option>
      </select>
      <label for="rx-yellow">Yellow score</label>
      <input id="rx-yellow" type="number" min="0" value="0">
      <label for="rx-blue">Blue score</label>
      <input id="rx-blue" type="number" min="0" value="0">
      <label for="rx-battery">Battery percent</label>
      <input id="rx-battery" type="number" min="0" max="100" value="100">
      <button id="send-rx">Send simulated status</button>
    </section>

    <section class="panel wide">
      <h2>Message Log</h2>
      <div class="log" id="log"></div>
    </section>
  </main>

  <script>
    const log = document.getElementById('log');

    async function api(path, options = {}) {
      const response = await fetch(path, {
        headers: {'Content-Type': 'application/json'},
        ...options
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || 'Request failed');
      }
      return payload;
    }

    function addLog(message, payload) {
      const entry = `[${new Date().toLocaleTimeString()}] ${message}\\n${JSON.stringify(payload, null, 2)}\\n\\n`;
      log.textContent = entry + log.textContent;
    }

    function formatSeconds(seconds) {
      if (seconds === null || seconds === undefined) return 'no limit';
      const minutes = Math.floor(seconds / 60).toString().padStart(2, '0');
      const remainder = Math.floor(seconds % 60).toString().padStart(2, '0');
      return `${minutes}:${remainder}`;
    }

    function setInputValue(id, value) {
      const input = document.getElementById(id);
      input.value = value === null || value === undefined ? '' : value;
    }

    function render(state) {
      document.getElementById('yellow-score').textContent = state.scoreboard.yellow_score;
      document.getElementById('blue-score').textContent = state.scoreboard.blue_score;
      document.getElementById('summary').textContent =
        `State: ${state.scoreboard.state} | Mode: ${state.scoreboard.mode} | Remaining: ${formatSeconds(state.scoreboard.time_remaining_seconds)}`;

      document.getElementById('mode').value = state.settings.mode;
      setInputValue('time-limit', state.settings.time_limit_seconds === null ? null : Math.floor(state.settings.time_limit_seconds / 60));
      setInputValue('score-limit', state.settings.score_limit);
      setInputValue('capture-hold', state.settings.capture_hold_seconds);
      setInputValue('capture-target', state.settings.capture_target);
      setInputValue('hold-time', state.settings.required_hold_seconds);
      document.getElementById('neutral-before-capture').checked = state.settings.neutral_before_capture;

      const units = document.getElementById('units');
      units.innerHTML = '';
      if (state.scoreboard.units.length === 0) {
        units.innerHTML = '<p class="meta">No units added yet.</p>';
      }
      for (const unit of state.scoreboard.units) {
        const card = document.createElement('div');
        card.className = `unit-card ${unit.control}`;
        card.innerHTML = `
          <h3>${unit.unit_id}</h3>
          <div class="meta">Control: ${unit.control} | State: ${unit.state}</div>
          <div class="meta">Yellow: ${unit.yellow_score} | Blue: ${unit.blue_score} | Battery: ${unit.battery_percent === null ? 'unknown' : `${unit.battery_percent}%`}</div>
          <div class="button-row">
            <button class="yellow-button" data-force="${unit.unit_id}" data-team="yellow">Force Yellow</button>
            <button class="blue-button" data-force="${unit.unit_id}" data-team="blue">Force Blue</button>
            <button data-force="${unit.unit_id}" data-team="neutral">Force Neutral</button>
          </div>
        `;
        units.appendChild(card);
      }
    }

    async function refresh() {
      render(await api('/api/state'));
    }

    document.querySelectorAll('[data-control]').forEach((button) => {
      button.addEventListener('click', async () => {
        const payload = await api('/api/control', {
          method: 'POST',
          body: JSON.stringify({action: button.dataset.control})
        });
        addLog(`Control: ${button.dataset.control}`, payload.message);
        render(payload.state);
      });
    });

    document.getElementById('save-settings').addEventListener('click', async () => {
      const body = {
        mode: document.getElementById('mode').value,
        time_limit_minutes: document.getElementById('time-limit').value || null,
        score_limit: document.getElementById('score-limit').value || null,
        capture_hold_seconds: document.getElementById('capture-hold').value || null,
        capture_target: document.getElementById('capture-target').value || null,
        required_hold_seconds: document.getElementById('hold-time').value || null,
        neutral_before_capture: document.getElementById('neutral-before-capture').checked
      };
      const payload = await api('/api/settings', {method: 'POST', body: JSON.stringify(body)});
      addLog('Settings saved', payload.state.settings);
      render(payload.state);
    });

    document.getElementById('add-unit').addEventListener('click', async () => {
      const unitId = document.getElementById('unit-id').value;
      const payload = await api('/api/units', {method: 'POST', body: JSON.stringify({unit_id: unitId})});
      addLog(`Added unit ${unitId}`, payload.state.scoreboard);
      render(payload.state);
    });

    document.getElementById('send-rx').addEventListener('click', async () => {
      const body = {
        unit_id: document.getElementById('rx-unit').value,
        control: document.getElementById('rx-control').value,
        yellow_score: document.getElementById('rx-yellow').value,
        blue_score: document.getElementById('rx-blue').value,
        battery_percent: document.getElementById('rx-battery').value,
        state: document.getElementById('rx-control').value === 'neutral'
          ? 'neutral'
          : `${document.getElementById('rx-control').value}_controlled`
      };
      const payload = await api('/api/rx', {method: 'POST', body: JSON.stringify(body)});
      addLog(`Received simulated update from ${body.unit_id}`, payload.unit);
      render(payload.state);
    });

    document.getElementById('units').addEventListener('click', async (event) => {
      const button = event.target.closest('[data-force]');
      if (!button) return;
      const payload = await api('/api/force', {
        method: 'POST',
        body: JSON.stringify({unit_id: button.dataset.force, team: button.dataset.team})
      });
      addLog(`Force ${button.dataset.force} ${button.dataset.team}`, payload.message);
      render(payload.state);
    });

    refresh().catch((error) => addLog('Error loading state', {error: error.message}));
    setInterval(() => refresh().catch(() => {}), 1000);
  </script>
</body>
</html>
"""


class MarshalWebApp:
    def __init__(self, terminal: MarshalTerminal):
        self.terminal = terminal

    def state(self) -> dict[str, Any]:
        return {
            "settings": self.terminal.settings_payload(),
            "scoreboard": self.terminal.scoreboard(),
        }

    def add_unit(self, payload: dict[str, Any]) -> dict[str, Any]:
        unit_id = require_payload_value(payload, "unit_id")
        self.terminal.add_unit(unit_id)
        return {"state": self.state()}

    def update_settings(self, payload: dict[str, Any]) -> dict[str, Any]:
        if "mode" in payload:
            self.terminal.settings.mode = GameMode(str(payload["mode"]))

        setting_map = {
            "time_limit_minutes": "time_limit",
            "time_limit_seconds": "time_limit_seconds",
            "score_limit": "score_limit",
            "capture_hold_seconds": "capture_hold_seconds",
            "capture_target": "capture_target",
            "required_hold_seconds": "required_hold_seconds",
            "neutral_before_capture": "neutral_before_capture",
        }
        for payload_name, setting_name in setting_map.items():
            if payload_name not in payload:
                continue
            value = payload[payload_name]
            if value is None or value == "":
                if setting_name in {"time_limit", "time_limit_seconds", "score_limit"}:
                    value = "none"
                else:
                    continue
            apply_setting(self.terminal.settings, setting_name, str(value))

        return {"state": self.state()}

    def control(self, payload: dict[str, Any]) -> dict[str, Any]:
        action = require_payload_value(payload, "action")
        actions = {
            "start": self.terminal.start_game,
            "pause": self.terminal.pause_game,
            "resume": self.terminal.resume_game,
            "stop": self.terminal.stop_game,
            "reset": self.terminal.reset_game,
        }
        if action not in actions:
            raise ValueError("Unknown control action")
        message = actions[action]()
        return {"message": message, "state": self.state()}

    def force(self, payload: dict[str, Any]) -> dict[str, Any]:
        unit_id = require_payload_value(payload, "unit_id")
        team = Team(require_payload_value(payload, "team"))
        message = self.terminal.force_control(unit_id, team)
        return {"message": message, "state": self.state()}

    def receive_status(self, payload: dict[str, Any]) -> dict[str, Any]:
        unit_id = require_payload_value(payload, "unit_id")
        values = {key: value for key, value in payload.items() if key != "unit_id" and value not in {None, ""}}
        unit = self.terminal.update_from_unit(unit_id, **values)
        return {"unit": unit_payload(unit), "state": self.state()}


def require_payload_value(payload: dict[str, Any], key: str) -> str:
    value = payload.get(key)
    if value is None or str(value).strip() == "":
        raise ValueError(f"Missing {key}")
    return str(value).strip()


def make_handler(app: MarshalWebApp) -> type[BaseHTTPRequestHandler]:
    class MarshalRequestHandler(BaseHTTPRequestHandler):
        server_version = "AirsoftMarshalWeb/1.0"

        def do_GET(self) -> None:
            path = urlparse(self.path).path
            if path == "/":
                self.respond_text(HTML_PAGE, "text/html; charset=utf-8")
                return
            if path == "/api/state":
                self.respond_json(app.state())
                return
            self.respond_error(HTTPStatus.NOT_FOUND, "Not found")

        def do_POST(self) -> None:
            path = urlparse(self.path).path
            try:
                payload = self.read_json_body()
                if path == "/api/units":
                    response = app.add_unit(payload)
                elif path == "/api/settings":
                    response = app.update_settings(payload)
                elif path == "/api/control":
                    response = app.control(payload)
                elif path == "/api/force":
                    response = app.force(payload)
                elif path == "/api/rx":
                    response = app.receive_status(payload)
                else:
                    self.respond_error(HTTPStatus.NOT_FOUND, "Not found")
                    return
            except ValueError as error:
                self.respond_error(HTTPStatus.BAD_REQUEST, str(error))
                return
            self.respond_json(response)

        def read_json_body(self) -> dict[str, Any]:
            length = int(self.headers.get("Content-Length", "0"))
            if length == 0:
                return {}
            raw_body = self.rfile.read(length).decode("utf-8")
            try:
                payload = json.loads(raw_body)
            except json.JSONDecodeError as error:
                raise ValueError("Invalid JSON body") from error
            if not isinstance(payload, dict):
                raise ValueError("JSON body must be an object")
            return payload

        def respond_json(self, payload: dict[str, Any], status: HTTPStatus = HTTPStatus.OK) -> None:
            body = json.dumps(payload, sort_keys=True).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def respond_text(self, payload: str, content_type: str) -> None:
            body = payload.encode("utf-8")
            self.send_response(HTTPStatus.OK)
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def respond_error(self, status: HTTPStatus, message: str) -> None:
            self.respond_json({"error": message}, status)

        def log_message(self, format: str, *args: Any) -> None:
            return

    return MarshalRequestHandler


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Run the graphical Airsoft marshal terminal.")
    parser.add_argument("--host", default="127.0.0.1", help="Host/IP to bind.")
    parser.add_argument("--port", type=int, default=8080, help="Port to bind.")
    parser.add_argument(
        "--outbox",
        type=Path,
        default=Path("marshal-outbox.jsonl"),
        help="JSONL file that receives simulated outbound LoRa messages.",
    )
    parser.add_argument(
        "--unit",
        action="append",
        default=[],
        help="Pre-register a game unit. Can be used more than once.",
    )
    return parser


def main() -> int:
    args = build_parser().parse_args()
    terminal = MarshalTerminal(outbox_path=args.outbox)
    for unit_id in args.unit:
        terminal.add_unit(unit_id)

    app = MarshalWebApp(terminal)
    server = ThreadingHTTPServer((args.host, args.port), make_handler(app))
    print(f"Marshal web terminal running at http://{args.host}:{args.port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping marshal web terminal.")
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
