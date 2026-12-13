const test = require('node:test');
const assert = require('node:assert/strict');
const { createBoard, placeShip, randomizeShips, fire, allSunk, createGame } = require('../src/game.js');
const { createAI } = require('../src/ai.js');

const inBounds = (r, c) => r >= 0 && r < 10 && c >= 0 && c < 10;

test('AI hunt mode fires on checkerboard cells', () => {
  const ai = createAI();
  for (let i = 0; i < 20; i++) {
    const [r, c] = ai.chooseShot();
    assert.ok(inBounds(r, c));
    assert.equal((r + c) % 2, 0, `shot ${r},${c} not on checkerboard`);
    ai.record(r, c, { result: 'miss' });
  }
});

test('AI never repeats a cell or fires off-board across full games', () => {
  for (let g = 0; g < 10; g++) {
    const board = createBoard();
    randomizeShips(board);
    const ai = createAI();
    const seen = new Set();
    let guard = 0;
    while (!allSunk(board) && guard++ < 200) {
      const [r, c] = ai.chooseShot();
      assert.ok(inBounds(r, c), `off-board shot ${r},${c}`);
      const k = r + ',' + c;
      assert.ok(!seen.has(k), `repeated shot ${k}`);
      seen.add(k);
      const res = fire(board, r, c);
      ai.record(r, c, res);
    }
    assert.ok(allSunk(board), 'game did not finish');
    assert.ok(seen.size <= 100);
  }
});

test('AI targets neighbors after a single hit', () => {
  const ai = createAI();
  ai.record(5, 5, { result: 'hit' });
  const [r, c] = ai.chooseShot();
  const neighbors = new Set(['4,5', '6,5', '5,4', '5,6']);
  assert.ok(neighbors.has(r + ',' + c), `expected neighbor of 5,5, got ${r},${c}`);
});

test('AI follows a line after two collinear hits', () => {
  const ai = createAI();
  ai.record(3, 3, { result: 'hit' });
  ai.record(3, 4, { result: 'hit' });

  const first = ai.chooseShot();
  assert.equal(first[0], 3);
  assert.ok([2, 5].includes(first[1]), `expected line end, got ${first}`);
  ai.record(first[0], first[1], { result: 'hit' });

  const second = ai.chooseShot();
  assert.equal(second[0], 3);
  const cols = ai.openHits.map(([, c]) => c).sort((a, b) => a - b);
  const ends = [cols[0] - 1, cols[cols.length - 1] + 1];
  assert.ok(ends.includes(second[1]), `expected continuing line, got ${second}`);
});

test('AI handles collinear hits from two different ships', () => {
  const ai = createAI();
  // Ship A: horizontal hits at (3,3),(3,4). Ship B: vertical hits at (3,6),(4,6).
  // Row 3 now has hit cols 3,4,6 — not one contiguous line.
  ai.record(3, 3, { result: 'hit' });
  ai.record(3, 4, { result: 'hit' });
  ai.record(3, 6, { result: 'hit' });
  ai.record(4, 6, { result: 'hit' });
  const valid = new Set(['3,2', '3,5', '2,6', '5,6']);
  for (let i = 0; i < 50; i++) {
    const [r, c] = ai.chooseShot();
    assert.ok(valid.has(r + ',' + c), `shot ${r},${c} outside valid targets`);
  }
});

test('AI returns to hunt after sinking a ship', () => {
  const ai = createAI();
  ai.record(3, 3, { result: 'hit' });
  ai.record(3, 4, { result: 'hit' });
  const cells = [
    [3, 3],
    [3, 4],
    [3, 5],
    [3, 6],
    [3, 7],
  ];
  // Mark middle hits then sink the whole ship.
  ai.openHits = cells.slice(0, 3).map(([r, c]) => [r, c]);
  ai.tried = new Set(cells.map(([r, c]) => r + ',' + c));
  const [r, c] = ai.chooseShot();
  // After the sunk record below, verify hunt behavior.
  ai.record(r, c, {
    result: 'sunk',
    ship: { name: 'Carrier', size: 5, cells },
  });
  const next = ai.chooseShot();
  assert.ok(inBounds(next[0], next[1]));
  assert.equal((next[0] + next[1]) % 2, 0, 'expected hunt-mode checkerboard shot');
});

test('full game: player vs AI completes with legal AI shots', () => {
  const game = createGame();
  game.randomizePlayer();
  game.randomizeEnemy();
  game.setupAI();
  let guard = 0;
  while (!game.over && guard++ < 400) {
    if (game.turn === 'player') {
      // Player fires randomly at untried enemy cells.
      const cell = game.enemy.ships
        .flatMap((s) => s.cells)
        .find(([r, c]) => !game.enemy.shots.has(r + ',' + c));
      if (cell) {
        game.playerFire(cell[0], cell[1]);
      } else {
        // All ship cells hit but game not over shouldn't happen; fire any untried cell.
        let fired = false;
        for (let r = 0; r < 10 && !fired; r++) {
          for (let c = 0; c < 10 && !fired; c++) {
            if (!game.enemy.shots.has(r + ',' + c)) {
              game.playerFire(r, c);
              fired = true;
            }
          }
        }
      }
    } else {
      const before = game.ai.tried.size;
      game.aiFire();
      assert.equal(game.ai.tried.size, before + 1);
    }
  }
  assert.ok(game.over, 'game did not finish');
  assert.ok(['player', 'ai'].includes(game.winner));
  assert.ok(game.ai.tried.size <= 100);
});
