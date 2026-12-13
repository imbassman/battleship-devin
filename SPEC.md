# Harbor Defense — Battleship vs AI

## Stack
Plain HTML/CSS/JavaScript, no frameworks, no build step. Game logic in its own module, separate from UI, so it can be unit tested.

## Rules
- 10x10 grid per side. Ships: Carrier (5), Battleship (4), Cruiser (3), Submarine (3), Destroyer (2).
- Ships placed horizontally or vertically, no overlaps, fully on the board.
- One shot per turn, alternating. Player goes first. Can't fire at the same cell twice.
- Announce "You sunk my [ship]" when a ship sinks. Game ends when all of one side's ships are sunk.

## Setup
- Player places ships manually (click to place, button or R key to rotate), or clicks "Randomize" to auto-place.
- AI places its ships randomly.

## AI
Hunt/target:
- Hunt: fire at random untried cells in a checkerboard pattern.
- Target: after a hit, try the 4 neighbors. After 2 hits in a line, continue along that line (both directions) until the ship sinks, then return to hunt.
- Never fires at a cell twice or off the board.

## Theme (Phase 2)
- Military radar/command-center look.
- Player picks a side: defend the San Francisco Bay or the New York Harbor. AI defends the other.
- The grid is all water. Landmarks are drawn as simple silhouettes around the board's border, roughly where they'd sit geographically (SF: Golden Gate Bridge, Bay Bridge, Alcatraz, Transamerica Pyramid, Salesforce Tower, Coit Tower. NYC: Statue of Liberty, Brooklyn Bridge, One World Trade Center, Empire State Building, Chrysler Building).
- Hit: small fire on the ship cell. Sunk: the ship's cells start smoking as it goes under. Miss: splash/explosion in the water.
- Win/lose: message from "Office of the Mayor" of the defended city thanking the player (or consoling on a loss). No real names.
- Restart: in-game confirm pop-up ("Are you sure you want to give up?"), no browser alerts.

## Testing
Unit tests for the game logic: placement validation, duplicate/out-of-bounds shots, hit/miss/sunk detection, win detection, AI never repeats a cell or fires off-board, AI target mode follows a line. Tests must pass before every PR.

## Deploy
GitHub Pages from main branch, root folder.
