# Project-B.B.U

- [Airsoft Arduino Project Plan](airsoft-arduino-project-plan.md)

## Quick marshal terminal prototype

Run the dependency-free Python marshal terminal:

```bash
python3 marshal_terminal.py --unit objective-1
```

Useful commands inside the terminal:

- `status` - show game state, score, and units
- `mode domination` - select a game mode
- `set time_limit 15` - set the game length in minutes
- `set score_limit 250` - set an optional score limit
- `set neutral_before_capture on` - require neutral before capture
- `start`, `pause`, `resume`, `stop`, `reset` - control the game
- `force objective-1 yellow` - force a unit to Yellow, Blue, or neutral
- `rx objective-1 control=blue yellow_score=10 blue_score=20 battery=92` - simulate a game-unit status update

Outbound marshal messages are written to `marshal-outbox.jsonl` as JSON lines so the prototype can later be connected to LoRa transport code.

## Graphical marshal terminal

Run the browser-based marshal terminal dashboard:

```bash
python3 marshal_web.py --unit objective-1 --host 0.0.0.0 --port 8080
```

Then open:

```text
http://localhost:8080
```

The dashboard provides:

- Live Yellow and Blue scoreboard cards
- Game mode and setting controls
- Start, pause, resume, stop, and reset buttons
- Unit registration
- Force Yellow, Force Blue, and Force Neutral buttons per unit
- A simulated unit status form for early testing
- A message log showing outbound marshal commands

Like the CLI prototype, outbound marshal messages are written to `marshal-outbox.jsonl`.
