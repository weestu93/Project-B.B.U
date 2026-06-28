import json
import tempfile
import unittest
from pathlib import Path

from marshal_terminal import (
    GameMode,
    GameState,
    MarshalTerminal,
    Team,
    apply_setting,
)


class MarshalTerminalTest(unittest.TestCase):
    def test_settings_can_be_updated(self):
        terminal = MarshalTerminal()

        apply_setting(terminal.settings, "time_limit", "12")
        apply_setting(terminal.settings, "score_limit", "250")
        apply_setting(terminal.settings, "neutral_before_capture", "on")
        terminal.settings.mode = GameMode.DOMINATION

        self.assertEqual(terminal.settings.time_limit_seconds, 720)
        self.assertEqual(terminal.settings.score_limit, 250)
        self.assertIs(terminal.settings.neutral_before_capture, True)
        self.assertEqual(terminal.settings.mode, GameMode.DOMINATION)

    def test_start_game_writes_broadcast_message(self):
        with tempfile.TemporaryDirectory() as directory:
            outbox = Path(directory) / "outbox.jsonl"
            terminal = MarshalTerminal(outbox_path=outbox)
            terminal.add_unit("yellow-base")
            terminal.add_unit("blue-base")

            message = terminal.start_game()

            self.assertEqual(terminal.state, GameState.RUNNING)
            self.assertEqual(message["type"], "start_game")
            self.assertEqual(message["target"], "all")
            self.assertEqual(message["payload"]["unit_ids"], ["blue-base", "yellow-base"])

            written = json.loads(outbox.read_text(encoding="utf-8").strip())
            self.assertEqual(written, message)

    def test_force_control_updates_unit_and_writes_message(self):
        with tempfile.TemporaryDirectory() as directory:
            outbox = Path(directory) / "outbox.jsonl"
            terminal = MarshalTerminal(outbox_path=outbox)

            message = terminal.force_control("objective-1", Team.YELLOW)

            self.assertEqual(terminal.units["objective-1"].control, Team.YELLOW)
            self.assertEqual(terminal.units["objective-1"].state, "yellow_controlled")
            self.assertEqual(message["type"], "force_control")
            self.assertEqual(message["target"], "objective-1")
            self.assertEqual(message["payload"], {"team": "yellow"})

    def test_unit_status_updates_scoreboard(self):
        terminal = MarshalTerminal()

        terminal.update_from_unit(
            "objective-1",
            control="blue",
            yellow_score="10",
            blue_score="25",
            battery_percent="88",
            state="blue_controlled",
        )

        scoreboard = terminal.scoreboard()
        self.assertEqual(scoreboard["yellow_score"], 10)
        self.assertEqual(scoreboard["blue_score"], 25)
        self.assertEqual(scoreboard["units"][0]["control"], "blue")
        self.assertEqual(scoreboard["units"][0]["battery_percent"], 88)


if __name__ == "__main__":
    unittest.main()
