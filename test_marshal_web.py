import json
import tempfile
import threading
import unittest
import urllib.request
from http.server import ThreadingHTTPServer
from pathlib import Path

from marshal_terminal import GameMode, MarshalTerminal, Team
from marshal_web import MarshalWebApp, make_handler


class MarshalWebAppTest(unittest.TestCase):
    def test_update_settings_from_web_payload(self):
        app = MarshalWebApp(MarshalTerminal())

        response = app.update_settings(
            {
                "mode": "domination",
                "time_limit_minutes": "20",
                "score_limit": "300",
                "capture_hold_seconds": "7",
                "neutral_before_capture": True,
            }
        )

        settings = response["state"]["settings"]
        self.assertEqual(settings["mode"], GameMode.DOMINATION.value)
        self.assertEqual(settings["time_limit_seconds"], 1200)
        self.assertEqual(settings["score_limit"], 300)
        self.assertEqual(settings["capture_hold_seconds"], 7)
        self.assertIs(settings["neutral_before_capture"], True)

    def test_control_and_force_write_outbound_messages(self):
        with tempfile.TemporaryDirectory() as directory:
            outbox = Path(directory) / "outbox.jsonl"
            app = MarshalWebApp(MarshalTerminal(outbox_path=outbox))
            app.add_unit({"unit_id": "objective-1"})

            start_response = app.control({"action": "start"})
            force_response = app.force({"unit_id": "objective-1", "team": "blue"})

            self.assertEqual(start_response["message"]["type"], "start_game")
            self.assertEqual(force_response["message"]["payload"], {"team": Team.BLUE.value})

            written = [json.loads(line) for line in outbox.read_text(encoding="utf-8").splitlines()]
            self.assertEqual([message["type"] for message in written], ["start_game", "force_control"])

    def test_receive_status_updates_scoreboard(self):
        app = MarshalWebApp(MarshalTerminal())

        response = app.receive_status(
            {
                "unit_id": "objective-1",
                "control": "yellow",
                "yellow_score": "12",
                "blue_score": "6",
                "battery_percent": "91",
                "state": "yellow_controlled",
            }
        )

        self.assertEqual(response["unit"]["control"], "yellow")
        self.assertEqual(response["state"]["scoreboard"]["yellow_score"], 12)
        self.assertEqual(response["state"]["scoreboard"]["blue_score"], 6)

    def test_http_handler_serves_page_and_api(self):
        app = MarshalWebApp(MarshalTerminal())
        server = ThreadingHTTPServer(("127.0.0.1", 0), make_handler(app))
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            base_url = f"http://127.0.0.1:{server.server_port}"
            with urllib.request.urlopen(base_url, timeout=5) as response:
                html = response.read().decode("utf-8")
            self.assertIn("Airsoft Marshal Terminal", html)

            request = urllib.request.Request(
                f"{base_url}/api/units",
                data=json.dumps({"unit_id": "objective-1"}).encode("utf-8"),
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            with urllib.request.urlopen(request, timeout=5) as response:
                payload = json.loads(response.read().decode("utf-8"))
            self.assertEqual(payload["state"]["scoreboard"]["units"][0]["unit_id"], "objective-1")
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=5)


if __name__ == "__main__":
    unittest.main()
