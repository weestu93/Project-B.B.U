#!/usr/bin/env python3
"""Quick marshal terminal prototype for the Airsoft Arduino project.

This is intentionally dependency-free so it can run on a Linux-capable board
or a development laptop while the real LoRa/display/keypad integrations are
being built.
"""

from __future__ import annotations

import argparse
import cmd
import json
import shlex
import time
from dataclasses import dataclass, field
from enum import Enum
from pathlib import Path
from typing import Any


class GameMode(str, Enum):
    KOTH = "koth"
    DOMINATION = "domination"
    TUG_OF_WAR = "tug-of-war"
    CAPTURE_RACE = "capture-race"
    HOLDOUT = "holdout"


class Team(str, Enum):
    YELLOW = "yellow"
    BLUE = "blue"
    NEUTRAL = "neutral"


class GameState(str, Enum):
    SETUP = "setup"
    RUNNING = "running"
    PAUSED = "paused"
    STOPPED = "stopped"


@dataclass
class GameSettings:
    mode: GameMode = GameMode.KOTH
    time_limit_seconds: int | None = 900
    score_limit: int | None = None
    neutral_before_capture: bool = False
    capture_hold_seconds: int = 5
    capture_target: int = 5
    required_hold_seconds: int = 300


@dataclass
class UnitStatus:
    unit_id: str
    control: Team = Team.NEUTRAL
    yellow_score: int = 0
    blue_score: int = 0
    battery_percent: int | None = None
    state: str = "waiting"
    last_seen: float | None = None


@dataclass
class MarshalTerminal:
    settings: GameSettings = field(default_factory=GameSettings)
    state: GameState = GameState.SETUP
    units: dict[str, UnitStatus] = field(default_factory=dict)
    started_at: float | None = None
    paused_at: float | None = None
    accumulated_pause_seconds: float = 0.0
    outbox_path: Path | None = None

    def add_unit(self, unit_id: str) -> UnitStatus:
        unit_id = clean_unit_id(unit_id)
        unit = self.units.get(unit_id)
        if unit is None:
            unit = UnitStatus(unit_id=unit_id)
            self.units[unit_id] = unit
        return unit

    def start_game(self) -> dict[str, Any]:
        self.state = GameState.RUNNING
        self.started_at = time.time()
        self.paused_at = None
        self.accumulated_pause_seconds = 0.0
        return self.broadcast(
            "start_game",
            {
                "settings": self.settings_payload(),
                "unit_ids": sorted(self.units),
            },
        )

    def pause_game(self) -> dict[str, Any]:
        if self.state == GameState.RUNNING:
            self.state = GameState.PAUSED
            self.paused_at = time.time()
        return self.broadcast("pause_game")

    def resume_game(self) -> dict[str, Any]:
        if self.state == GameState.PAUSED:
            if self.paused_at is not None:
                self.accumulated_pause_seconds += time.time() - self.paused_at
            self.state = GameState.RUNNING
            self.paused_at = None
        return self.broadcast("resume_game")

    def stop_game(self) -> dict[str, Any]:
        self.state = GameState.STOPPED
        return self.broadcast("stop_game")

    def reset_game(self) -> dict[str, Any]:
        self.state = GameState.SETUP
        self.started_at = None
        self.paused_at = None
        self.accumulated_pause_seconds = 0.0
        for unit in self.units.values():
            unit.control = Team.NEUTRAL
            unit.yellow_score = 0
            unit.blue_score = 0
            unit.state = "waiting"
        return self.broadcast("reset_game", {"settings": self.settings_payload()})

    def force_control(self, unit_id: str, team: Team) -> dict[str, Any]:
        unit = self.add_unit(unit_id)
        unit.control = team
        unit.state = f"{team.value}_controlled" if team != Team.NEUTRAL else "neutral"
        return self.send_to_unit(unit.unit_id, "force_control", {"team": team.value})

    def update_from_unit(self, unit_id: str, **values: Any) -> UnitStatus:
        unit = self.add_unit(unit_id)
        if "control" in values:
            unit.control = Team(values["control"])
        if "yellow_score" in values:
            unit.yellow_score = int(values["yellow_score"])
        if "blue_score" in values:
            unit.blue_score = int(values["blue_score"])
        if "battery_percent" in values:
            unit.battery_percent = int(values["battery_percent"])
        if "state" in values:
            unit.state = str(values["state"])
        unit.last_seen = time.time()
        return unit

    def elapsed_seconds(self) -> int:
        if self.started_at is None:
            return 0
        end_time = self.paused_at if self.state == GameState.PAUSED and self.paused_at else time.time()
        return max(0, int(end_time - self.started_at - self.accumulated_pause_seconds))

    def time_remaining_seconds(self) -> int | None:
        if self.settings.time_limit_seconds is None:
            return None
        return max(0, self.settings.time_limit_seconds - self.elapsed_seconds())

    def settings_payload(self) -> dict[str, Any]:
        return {
            "mode": self.settings.mode.value,
            "time_limit_seconds": self.settings.time_limit_seconds,
            "score_limit": self.settings.score_limit,
            "neutral_before_capture": self.settings.neutral_before_capture,
            "capture_hold_seconds": self.settings.capture_hold_seconds,
            "capture_target": self.settings.capture_target,
            "required_hold_seconds": self.settings.required_hold_seconds,
        }

    def scoreboard(self) -> dict[str, Any]:
        total_yellow = sum(unit.yellow_score for unit in self.units.values())
        total_blue = sum(unit.blue_score for unit in self.units.values())
        return {
            "state": self.state.value,
            "mode": self.settings.mode.value,
            "elapsed_seconds": self.elapsed_seconds(),
            "time_remaining_seconds": self.time_remaining_seconds(),
            "yellow_score": total_yellow,
            "blue_score": total_blue,
            "units": [unit_payload(unit) for unit in sorted(self.units.values(), key=lambda item: item.unit_id)],
        }

    def broadcast(self, message_type: str, payload: dict[str, Any] | None = None) -> dict[str, Any]:
        message = self.message(message_type, "all", payload or {})
        self.write_message(message)
        return message

    def send_to_unit(
        self,
        unit_id: str,
        message_type: str,
        payload: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        message = self.message(message_type, unit_id, payload or {})
        self.write_message(message)
        return message

    def message(self, message_type: str, target: str, payload: dict[str, Any]) -> dict[str, Any]:
        return {
            "source": "marshal",
            "target": target,
            "type": message_type,
            "timestamp": int(time.time()),
            "payload": payload,
        }

    def write_message(self, message: dict[str, Any]) -> None:
        if self.outbox_path is None:
            return
        self.outbox_path.parent.mkdir(parents=True, exist_ok=True)
        with self.outbox_path.open("a", encoding="utf-8") as outbox:
            outbox.write(json.dumps(message, sort_keys=True))
            outbox.write("\n")


class MarshalShell(cmd.Cmd):
    intro = "Airsoft Marshal Terminal prototype. Type help or ? to list commands."
    prompt = "marshal> "

    def __init__(self, terminal: MarshalTerminal):
        super().__init__()
        self.terminal = terminal

    def do_status(self, arg: str) -> None:
        """Show live game and unit status."""
        print_scoreboard(self.terminal.scoreboard())

    def do_add_unit(self, arg: str) -> None:
        """Add a game unit: add_unit UNIT_ID"""
        unit_id = required_arg(arg, "unit id")
        if unit_id is None:
            return
        unit = self.terminal.add_unit(unit_id)
        print(f"Added unit {unit.unit_id}")

    def do_mode(self, arg: str) -> None:
        """Set game mode: mode koth|domination|tug-of-war|capture-race|holdout"""
        value = required_arg(arg, "game mode")
        if value is None:
            return
        try:
            self.terminal.settings.mode = GameMode(value)
        except ValueError:
            print("Unknown mode. Try: koth, domination, tug-of-war, capture-race, holdout")
            return
        print(f"Mode set to {self.terminal.settings.mode.value}")

    def do_set(self, arg: str) -> None:
        """Set a game setting: set NAME VALUE"""
        parts = shlex.split(arg)
        if len(parts) != 2:
            print("Usage: set NAME VALUE")
            return
        name, value = parts
        try:
            apply_setting(self.terminal.settings, name, value)
        except ValueError as error:
            print(error)
            return
        print(f"{name} set to {value}")

    def do_start(self, arg: str) -> None:
        """Start the game and broadcast settings."""
        print_json(self.terminal.start_game())

    def do_pause(self, arg: str) -> None:
        """Pause the game."""
        print_json(self.terminal.pause_game())

    def do_resume(self, arg: str) -> None:
        """Resume a paused game."""
        print_json(self.terminal.resume_game())

    def do_stop(self, arg: str) -> None:
        """Stop the game."""
        print_json(self.terminal.stop_game())

    def do_reset(self, arg: str) -> None:
        """Reset scores, units, and game state."""
        print_json(self.terminal.reset_game())

    def do_force(self, arg: str) -> None:
        """Force unit control: force UNIT_ID yellow|blue|neutral"""
        parts = shlex.split(arg)
        if len(parts) != 2:
            print("Usage: force UNIT_ID yellow|blue|neutral")
            return
        unit_id, team_value = parts
        try:
            team = Team(team_value)
        except ValueError:
            print("Team must be yellow, blue, or neutral")
            return
        print_json(self.terminal.force_control(unit_id, team))

    def do_rx(self, arg: str) -> None:
        """Simulate a LoRa status message: rx UNIT_ID key=value ..."""
        parts = shlex.split(arg)
        if not parts:
            print("Usage: rx UNIT_ID control=yellow yellow_score=10 blue_score=4 battery=92")
            return
        unit_id, raw_values = parts[0], parts[1:]
        values: dict[str, Any] = {}
        for item in raw_values:
            if "=" not in item:
                print(f"Ignoring {item!r}; expected key=value")
                continue
            key, value = item.split("=", 1)
            if key == "battery":
                key = "battery_percent"
            values[key] = value
        unit = self.terminal.update_from_unit(unit_id, **values)
        print(f"Updated unit {unit.unit_id}")

    def do_settings(self, arg: str) -> None:
        """Show current game settings."""
        print_json(self.terminal.settings_payload())

    def do_quit(self, arg: str) -> bool:
        """Exit the marshal terminal."""
        return True

    def do_exit(self, arg: str) -> bool:
        """Exit the marshal terminal."""
        return True

    def emptyline(self) -> None:
        return


def clean_unit_id(unit_id: str) -> str:
    unit_id = unit_id.strip()
    if not unit_id:
        raise ValueError("unit id cannot be empty")
    return unit_id


def required_arg(value: str, name: str) -> str | None:
    value = value.strip()
    if not value:
        print(f"Missing {name}")
        return None
    return value


def apply_setting(settings: GameSettings, name: str, value: str) -> None:
    normalized = name.replace("-", "_")
    if normalized == "time_limit":
        settings.time_limit_seconds = parse_optional_int(value, multiplier=60)
    elif normalized == "time_limit_seconds":
        settings.time_limit_seconds = parse_optional_int(value)
    elif normalized == "score_limit":
        settings.score_limit = parse_optional_int(value)
    elif normalized == "neutral_before_capture":
        settings.neutral_before_capture = parse_bool(value)
    elif normalized == "capture_hold_seconds":
        settings.capture_hold_seconds = parse_positive_int(value)
    elif normalized == "capture_target":
        settings.capture_target = parse_positive_int(value)
    elif normalized == "required_hold_seconds":
        settings.required_hold_seconds = parse_positive_int(value)
    else:
        raise ValueError(
            "Unknown setting. Try: time_limit, time_limit_seconds, score_limit, "
            "neutral_before_capture, capture_hold_seconds, capture_target, required_hold_seconds"
        )


def parse_optional_int(value: str, multiplier: int = 1) -> int | None:
    if value.lower() in {"none", "off", "disabled"}:
        return None
    return parse_positive_int(value) * multiplier


def parse_positive_int(value: str) -> int:
    try:
        parsed = int(value)
    except ValueError as error:
        raise ValueError(f"{value!r} is not a number") from error
    if parsed <= 0:
        raise ValueError("Value must be greater than zero")
    return parsed


def parse_bool(value: str) -> bool:
    if value.lower() in {"1", "true", "yes", "on", "enabled"}:
        return True
    if value.lower() in {"0", "false", "no", "off", "disabled"}:
        return False
    raise ValueError("Boolean value must be true/false, yes/no, or on/off")


def unit_payload(unit: UnitStatus) -> dict[str, Any]:
    return {
        "unit_id": unit.unit_id,
        "control": unit.control.value,
        "yellow_score": unit.yellow_score,
        "blue_score": unit.blue_score,
        "battery_percent": unit.battery_percent,
        "state": unit.state,
        "last_seen_seconds_ago": seconds_ago(unit.last_seen),
    }


def seconds_ago(timestamp: float | None) -> int | None:
    if timestamp is None:
        return None
    return max(0, int(time.time() - timestamp))


def print_scoreboard(scoreboard: dict[str, Any]) -> None:
    remaining = scoreboard["time_remaining_seconds"]
    remaining_text = "no limit" if remaining is None else format_seconds(remaining)
    print(f"State: {scoreboard['state']} | Mode: {scoreboard['mode']} | Remaining: {remaining_text}")
    print(f"Yellow: {scoreboard['yellow_score']} | Blue: {scoreboard['blue_score']}")
    if not scoreboard["units"]:
        print("No units added yet.")
        return
    print("Units:")
    for unit in scoreboard["units"]:
        battery = "unknown" if unit["battery_percent"] is None else f"{unit['battery_percent']}%"
        seen = "never" if unit["last_seen_seconds_ago"] is None else f"{unit['last_seen_seconds_ago']}s ago"
        print(
            f"  - {unit['unit_id']}: control={unit['control']}, state={unit['state']}, "
            f"yellow={unit['yellow_score']}, blue={unit['blue_score']}, battery={battery}, seen={seen}"
        )


def format_seconds(seconds: int) -> str:
    minutes, remainder = divmod(seconds, 60)
    return f"{minutes:02d}:{remainder:02d}"


def print_json(payload: dict[str, Any]) -> None:
    print(json.dumps(payload, indent=2, sort_keys=True))


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Run the Airsoft marshal terminal prototype.")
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
    MarshalShell(terminal).cmdloop()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
