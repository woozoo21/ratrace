# Rat Race

A daily 3D maze racer that runs in the browser. Everyone gets the same three mazes each day (UTC). Collect every cheese to open the gate, then run through the ring. Race your own ghost, the leaderboard's ghosts, or up to 9 friends in real time.

**Play:** https://woozoo21.github.io/ratrace/

![Rat Race home screen](og.jpg)

## Controls

| | Keyboard | Touch |
|---|---|---|
| Go / reverse | `W` / `S` | Left thumb joystick: push to go, pull down to reverse |
| Steer | `A` / `D` | Joystick left / right |
| Look around | Drag, scroll to zoom | Drag on the right side |

## Modes

- **Daily solo:** Easy, Medium and Hard mazes, new every day at 00:00 UTC. Your best run is saved as a ghost, and the top 10 go on the leaderboard.
- **Multiplayer:** share a 4-letter room code, then play 3 rounds. Most points wins. One hidden cheese slows everyone else down.

Leaderboard names and times are public. The game signs you in anonymously (no account, no email) so only you can update your own time.

## Running locally

No build step. Serve the folder over HTTP:

```sh
python3 -m http.server 8000
# open http://localhost:8000/playtogether.html
```

Dev tools (optional, need Node and Java):

```sh
npm install
npm run check:seeds   # no maze repeats across days or levels
npm run test:rules    # Firebase rules against the local emulator
./scripts/build-itch.sh   # dist/ratrace-itch.zip for itch.io
```

## Tech

Three.js (ES modules from a CDN), Firebase Firestore for the leaderboard, and Firebase Realtime Database for multiplayer. `core.js` holds the game rules with no browser dependencies, so the bot and the tests use the same physics.

## Credits

Made by Sashreek Rewatkar.

- [Three.js](https://threejs.org/) (MIT)
- Skybox "Swedish Royal Castle" by Emil Persson (Humus), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), via the Three.js examples
- Barlow Condensed font by Jeremy Tribby, SIL Open Font License
<!-- TODO: credit rat.glb and cheese.glb (source + license) -->
