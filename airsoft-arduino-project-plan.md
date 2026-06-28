# Airsoft Arduino Project Plan

## 1. Project Summary

This project is an airsoft game control system built around player-facing game units and a marshal-controlled terminal. The system uses LoRa communication, screens, physical buttons, sound effects, and game logic to run objective-based airsoft game modes.

The first planned setup includes:

- 2 game units: Yellow and Blue
- 1 marshal terminal
- LoRa communication between game units and the marshal terminal
- Arduino Uno Q 4GB Linux boards for each unit
- TFT screens, arcade buttons, speakers, and battery-powered operation

The marshal terminal is always required. Game units can be used individually or together depending on the selected game mode.

## 2. System Components

### Game Units

Game units are the main props used by players during a match.

Each game unit should:

- Handle local game mechanics
- Communicate with the marshal terminal over LoRa
- Communicate with other game units when required by the game mode
- Display current game state and scoring information
- Play sound effects for major game events
- Track captures, neutral states, team control, and scoring

### Marshal Terminal

The marshal terminal is used by the game marshal to configure and monitor games.

The marshal terminal should:

- Select and configure game modes
- Send game settings to game units
- Start, pause, stop, and reset games
- Receive live status updates from game units
- Display live scores and game information
- Allow marshal overrides, such as forcing a unit neutral or changing control

## 3. Hardware List

### Core Hardware

- Arduino Uno Q 4GB Linux
- LoRa modules
- TFT screen
- 11.1V LiPo battery

### Audio Hardware

- 12V amplifier
- Speakers

### Input Hardware

- Large yellow arcade button
- Large blue arcade button
- 4x4 keypad

### Suggested Game Unit Hardware

- Arduino Uno Q 4GB Linux
- LoRa module
- TFT screen
- Speaker
- 12V amplifier
- 11.1V LiPo battery
- Yellow arcade button
- Blue arcade button

### Suggested Marshal Terminal Hardware

- Arduino Uno Q 4GB Linux
- LoRa module
- TFT screen
- 4x4 keypad
- Optional speaker
- 11.1V LiPo battery

## 4. Communication Design

The system should use LoRa for communication between the marshal terminal and game units.

### Communication Paths

- Marshal terminal to game unit
- Game unit to marshal terminal
- Game unit to game unit, where required by game mode

### Example Marshal-to-Game-Unit Messages

- Start game
- Stop game
- Pause game
- Reset game
- Set game mode
- Set time limit
- Set score limit
- Enable or disable neutral-before-capture rules
- Force Yellow control
- Force Blue control
- Force neutral state

### Example Game-Unit-to-Marshal Messages

- Current team in control
- Current score
- Capture started
- Capture completed
- Unit neutralized
- Game over
- Battery status
- Error or warning status

## 5. Game Modes

All game modes below are designed to use the same hardware. No additional hardware is required beyond the game units and marshal terminal already planned.

## Gamemode 1: KOTH - King of the Hill

### Units Required

- 1 game unit
- Marshal terminal

### Objective

Teams compete to control a single objective for as long as possible.

### Basic Rules

1. The unit starts neutral.
2. A player holds their team's button for 5 seconds to capture the unit.
3. Once captured, the unit begins scoring for that team.
4. If the other team holds their button for 5 seconds, control switches to that team.
5. The game ends when the time limit or score limit is reached.

### Optional Settings

- Time limit
- Score limit
- Neutral before capture

### Game Unit Display

- Current team in control
- Yellow score
- Blue score
- Time remaining
- Capture progress

### Marshal Terminal Display

- Live scoreboard
- Time remaining
- Current controlling team
- Unit status

## Gamemode 2: Domination

### Units Required

- 1 or more game units
- Marshal terminal

### Objective

Teams score points by holding control of one or more game units.

### Basic Rules

1. Each unit starts neutral.
2. A player captures a unit by holding their team's button for 5 seconds.
3. Once captured, that unit scores points for the controlling team.
4. If multiple units are used, each controlled unit contributes to the team's total score.
5. The game ends when the time limit or score limit is reached.

### Optional Settings

- Time limit
- Score limit
- Neutral before capture
- Different point values per unit
- Capture cooldown after a successful capture

### Game Unit Display

- Current team in control
- Local capture status
- Yellow score
- Blue score
- Time remaining

### Marshal Terminal Display

- All active units
- Team control for each unit
- Total Yellow score
- Total Blue score
- Time remaining

## Gamemode 3: Tug of War

### Units Required

- 1 game unit
- Marshal terminal

### Objective

Teams fight over a shared progress bar. Yellow pushes the bar one way, and Blue pushes it the other way.

### Basic Rules

1. The game starts with the progress bar in the middle.
2. Yellow captures the unit by holding the Yellow button.
3. While Yellow controls the unit, the bar moves toward Yellow's side.
4. Blue can capture the unit to reverse the bar direction.
5. The game ends when the bar reaches either team's end or when the time limit expires.

### Optional Settings

- Time limit
- Neutral before capture
- Faster progress after a team holds control for longer
- Sudden death if the timer ends while the bar is close to the middle

### Game Unit Display

- Tug of War progress bar
- Current controlling team
- Time remaining
- Capture progress

### Marshal Terminal Display

- Current bar position
- Current controlling team
- Time remaining
- Winner prediction based on current bar position

## Gamemode 4: Capture Race

### Units Required

- 1 game unit
- Marshal terminal

### Objective

Teams race to complete a target number of captures first.

### Basic Rules

1. The unit starts neutral.
2. Yellow earns 1 capture point by holding the Yellow button for 5 seconds.
3. After a successful capture, the unit resets to neutral.
4. Blue earns 1 capture point by holding the Blue button for 5 seconds.
5. The first team to reach the capture target wins.
6. If time runs out, the team with the most capture points wins.

### Optional Settings

- Capture target
- Time limit
- Capture cooldown after each successful capture
- Longer hold time after each capture to increase difficulty

### Game Unit Display

- Yellow capture count
- Blue capture count
- Capture target
- Time remaining
- Current capture progress

### Marshal Terminal Display

- Yellow capture count
- Blue capture count
- Capture target
- Time remaining
- Current leader

## Gamemode 5: Holdout

### Units Required

- 1 game unit
- Marshal terminal

### Objective

A team must hold the unit continuously, or cumulatively, for a required amount of time.

### Basic Rules

1. The unit starts neutral.
2. A team captures the unit by holding their button for 5 seconds.
3. Once captured, that team's holdout timer starts counting up.
4. If the other team captures the unit, the first team's holdout timer pauses or resets depending on the selected setting.
5. The first team to reach the required hold time wins.

### Optional Settings

- Required hold time
- Timer pauses when control is lost
- Timer resets when control is lost
- Neutral before capture
- Overall time limit

### Game Unit Display

- Current team in control
- Yellow hold timer
- Blue hold timer
- Required hold time
- Capture progress

### Marshal Terminal Display

- Yellow hold progress
- Blue hold progress
- Current controlling team
- Required hold time
- Time remaining, if enabled

## 6. Game States

Game units should support a shared set of states that can be reused across game modes:

1. Waiting for game setup
2. Waiting for game start
3. Game starting countdown
4. Neutral
5. Yellow capturing
6. Blue capturing
7. Yellow controlled
8. Blue controlled
9. Neutralizing
10. Paused
11. Game over

## 7. Game Unit Behavior

### Screen Behavior

The game unit screen should show:

- Current game mode
- Current team in control
- Yellow score or progress
- Blue score or progress
- Time remaining
- Capture progress
- Neutral, captured, paused, or game-over status

### Suggested Screen Colors

- Neutral: grey or white
- Yellow controlled: yellow
- Blue controlled: blue
- Paused: orange
- Game over: red or black

### Sound Effects

The game unit should play sounds for:

- Game starting
- Game on
- Capture started
- Capture completed
- Neutralized
- Failed capture
- Pause
- Resume
- Game over

## 8. Marshal Terminal Behavior

### Setup Controls

The marshal terminal should allow the marshal to:

- Select game mode
- Set time limit
- Set score limit
- Enable or disable neutral-before-capture
- Select active game units
- Start game

### In-Game Controls

During a game, the marshal terminal should allow the marshal to:

- View live scoreboard
- View time remaining
- View current team control
- View unit status
- Force unit neutral
- Force Yellow control
- Force Blue control
- Pause game
- End game

### Post-Game Controls

After a game, the marshal terminal should:

- Display the winner
- Display final scores
- Display final game stats
- Reset units for the next game

## 9. Suggested Software Modules

### Shared Modules

- LoRaCommunication
- MessageProtocol
- GameState
- DisplayManager
- AudioManager
- ConfigManager

### Game Unit Modules

- ButtonManager
- CaptureManager
- ScoringManager
- GameUnitController

### Marshal Terminal Modules

- KeypadManager
- GameSetupMenu
- LiveScoreboard
- MarshalController

## 10. Development Phases

### Phase 1: Basic Prototype

- Set up Arduino Uno Q boards
- Connect TFT screen
- Connect Yellow and Blue buttons
- Display button presses on screen
- Test speaker output

### Phase 2: LoRa Communication

- Send basic messages between two devices
- Define a simple message format
- Test marshal-to-unit commands
- Test unit-to-marshal status updates

### Phase 3: KOTH Game Logic

- Implement neutral state
- Implement button-hold capture
- Implement scoring
- Implement time limit
- Implement score limit
- Implement game-over condition

### Phase 4: Marshal Terminal

- Build setup menu
- Send game settings to game unit
- Display live scoreboard
- Add control override options

### Phase 5: Additional Game Modes

- Add Domination
- Add Tug of War
- Add Capture Race
- Add Holdout
- Reuse shared capture, scoring, display, and audio systems where possible

### Phase 6: Polish and Field Testing

- Add final sound effects
- Improve display graphics
- Add battery monitoring
- Add error handling
- Test communication range outdoors
- Test gameplay in real airsoft conditions

## 11. Suggested Next Steps

1. Finalize hardware for one game unit and one marshal terminal.
2. Decide the exact TFT screen and LoRa module models.
3. Define the LoRa message format.
4. Build a single-unit KOTH prototype.
5. Add marshal terminal setup and monitoring.
6. Add the extra game modes once the core system is stable.
