# Ember GP — Volcano Loop

[![Ember GP on make.fun](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![Rank](https://make.fun/badge/best-racing-game-20261202-2000/armin-arlert-win/racing-game/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![Reward](https://make.fun/badge/best-racing-game-20261202-2000/armin-arlert-win/racing-game/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)

A top-down 2D circuit racer around a volcano island. The whole track is
visible in a single frame: a hairpin on the left, a sweeping top straight, an
S-chicane down the crater's right edge, and a plank bridge over a lava stream.

## Play

- **3 laps, 6 cars.** Pick one of six cars — each has its own silhouette and
  handling (high grip, drift-happy, top speed, quick launch).
- **Brake early, win time.** Chevron boards mark the braking zones before the
  hairpin and the chicane; the AI brakes there too.
- **Drift the chicane.** Hold Space (handbrake) to step the tail out — tyre
  marks and smoke stay on the asphalt.
- **A close field.** Light rubber-banding keeps the six cars bunched until
  the last lap, and positions change every corner.

## Controls

| Key | Action |
| --- | --- |
| ↑ / W | Accelerate |
| ↓ / S | Brake / reverse |
| ← → / A D | Steer |
| Space | Handbrake / drift |
| R | Instant restart |
| P | Pause |
| Enter / click | Start the race, choose a car |

The HUD shows LAP x/3, your position P x/6, speed in km/h, race time, last
lap and best lap (best lap is saved on your machine). The chequered line at
the bottom straight is the start and the finish.

## Run it

```sh
node serve.ts        # serves game/ at http://localhost:8080/
```

No build step, no libraries, no network requests: plain Canvas 2D and
synthesised WebAudio, all assets drawn in code.

## Layout

- `game/index.html` — the page, wires the modules together
- `game/src/config.js` — track shape, cars, constants
- `game/src/random.js` — seeded RNG (deterministic replays)
- `game/src/input.js` — keyboard + mouse
- `game/src/track.js` — circuit spline, laps, checkpoints
- `game/src/physics.js` — car movement, drift, wall collisions
- `game/src/cars.js` — the field, AI drivers, positions
- `game/src/render.js` — island, track, cars, HUD, menus
- `game/src/audio.js` — synthesised engine, skid and beeps
- `game/src/main.js` — game loop and race state machine
- `game/src/shots.js` — seeded screenshot driver (`?shot=…&seed=N`)

<sub>Entered on [make.fun](https://make.fun/?ref=r8j1sy7t)</sub>
