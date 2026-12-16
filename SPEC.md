# Harbor Defense — Battleship vs AI

## Stack
Plain HTML/CSS/JavaScript, no frameworks, no build step. Game logic in its own module, separate from UI, so it can be unit tested.

## Rules
- 10x10 grid per side. Ships: Carrier (5), Battleship (4), Cruiser (3), Submarine (3), Destroyer (2).
- Ships placed horizontally or vertically, no overlaps, fully on the board.
- One shot per turn, alternating. Player goes first. Can't fire at the same cell twice.
- Ship sink announcements and win/lose are handled by the UI (see Theme); the game logic reports `hit` / `miss` / `sunk` per shot.

## Setup
- On launch — and after every finished game (Play again or Restart) — a start screen asks the player to choose a harbor: San Francisco Bay or New York Harbor. The AI defends the other. Fleet setup never appears without a harbor choice.
- Player places ships manually (click to place, button or R key to rotate), or clicks "Randomize" to auto-place.
- AI places its ships randomly.
- Boards are labeled with city names: the player's board shows their harbor, the enemy board shows the AI's.

## AI
The AI has three difficulty levels, chosen on the harbor select screen:
- Easy: fires at random untried cells. Never repeats a cell or fires off-board.
- Normal (default): hunt/target.
  - Hunt: fire at random untried cells in a checkerboard pattern.
  - Target: after a hit, try the 4 neighbors. After 2 hits in a line, continue along that line (both directions) until the ship sinks, then return to hunt.
- Hard: probability targeting. Each turn, count how many ways each remaining enemy ship could fit on each untried cell, and fire at the highest-probability cell (random tie-break). Still switches to target mode while a ship is damaged, and stops counting placements for ships already sunk.
- All difficulties never fire at a cell twice or off the board.

## Theme (Phase 2 — implemented)
- Military radar/command-center look: dark green-black background, green accents, monospace type for headers, buttons, and the status banner, plus a slow radar-sweep gradient overlay.
- One detailed landmark banner (inline SVG, no external images) sits above each board, centered and wider than the grid. The 10x10 grids themselves remain all water.
  - SF: Golden Gate Bridge — Art Deco towers, main cables, suspender lines, road deck and stiffening truss, in International Orange.
  - NYC: Statue of Liberty — crown rays, raised torch with flame, tablet, robe folds and pedestal, in copper-patina green.
- Shot feedback:
  - Hit: solid-color cell with a small animated fire.
  - Sunk: the ship's cells turn dark and emit animated smoke.
  - Miss: brief splash ring in the water, then a gray ✕ marker.
- Status banner (monospace) shows whose turn it is plus shot counts for both sides.
- Sink announcements: themed toast, "HARBOR COMMAND: Enemy [ship] destroyed." / "HARBOR COMMAND: Our [ship] has been sunk.", fading after ~2s.
- Win/lose: full-screen letter from the "Office of the Mayor" of the defended city with a large headline — "VICTORY — [CITY] IS SAFE" (green) or "DEFEAT — [CITY] HAS FALLEN" (red) — plus clearly worded win/loss copy. No real names. Includes a "Play again" button that returns to the harbor select screen.
- Restart: in-game confirm pop-up ("Are you sure you want to give up?"), no browser alerts.

## Phase 3 — polish (implemented)
- Difficulty select (Easy / Normal / Hard) on the harbor select screen.
- AI Vision toggle during battle: overlays a heat map on the player's board showing where the AI believes ships are, using the same probability math as Hard mode. Off by default.
- Sound effects via the Web Audio API (no audio files): sonar ping on every shot, explosion on hit, splash on miss, deeper blast on sink. A mute toggle in the battle controls persists the setting in `localStorage`.
- Screen shake (short) whenever any ship sinks.
- Mayor letter now includes end-of-game stats: accuracy %, longest hit streak, total turns, and an all-time win/loss record persisted in `localStorage`.

## Testing
Unit tests for the game logic: placement validation, duplicate/out-of-bounds shots, hit/miss/sunk detection, win detection, AI never repeats a cell or fires off-board, AI target mode follows a line. Tests must pass before every PR.

## Deploy
GitHub Pages from main branch, root folder.
