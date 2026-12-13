const test = require('node:test');
const assert = require('node:assert/strict');
const {
  BOARD_SIZE,
  SHIP_DEFS,
  createBoard,
  canPlace,
  placeShip,
  randomizeShips,
  fire,
  allSunk,
  createGame,
} = require('../src/game.js');
const { createAI } = require('../src/ai.js');

function freshGame() {
  const game = createGame();
  game.randomizePlayer();
  game.randomizeEnemy();
  game.setupAI();
  return game;
}

test('placeShip places a ship with correct cells', () => {
  const board = createBoard();
  const ship = placeShip(board, 'Destroyer', 2, 3, true);
  assert.equal(ship.name, 'Destroyer');
  assert.equal(ship.size, 2);
  assert.deepEqual(ship.cells, [[2, 3], [2, 4]]);

  const sub = placeShip(board, 'Submarine', 5, 1, false);
  assert.deepEqual(sub.cells, [[5, 1], [6, 1], [7, 1]]);
});

test('placeShip rejects out-of-bounds placements', () => {
  const board = createBoard();
  assert.throws(() => placeShip(board, 'Carrier', 0, 6, true), /Cannot place/);
  assert.throws(() => placeShip(board, 'Battleship', 7, 0, false), /Cannot place/);
  assert.throws(() => placeShip(board, 'Carrier', -1, 0, true), /Cannot place/);
});

test('placeShip rejects overlapping ships', () => {
  const board = createBoard();
  placeShip(board, 'Destroyer', 0, 0, true);
  assert.throws(() => placeShip(board, 'Cruiser', 0, 1, false), /Cannot place/);
  assert.throws(() => placeShip(board, 'Cruiser', 0, 0, true), /Cannot place/);
});

test('placeShip rejects unknown ship and bad input', () => {
  const board = createBoard();
  assert.throws(() => placeShip(board, 'CarrierX', 0, 0, true), /Unknown ship/);
  assert.throws(() => placeShip(board, 'Carrier', 0, 0, 'yes'), /Orientation/);
  assert.throws(() => placeShip(board, 'Carrier', 0.5, 0, true), /coordinates/i);
});

test('canPlace reports validity without mutating', () => {
  const board = createBoard();
  placeShip(board, 'Destroyer', 4, 4, true);
  assert.equal(canPlace(board, 4, 4, 2, true), false);
  assert.equal(canPlace(board, 5, 0, 3, true), true);
  assert.equal(canPlace(board, 9, 8, 2, false), false);
});

test('randomizeShips places all ships without overlap', () => {
  const board = createBoard();
  randomizeShips(board);
  assert.equal(board.ships.length, SHIP_DEFS.length);
  const seen = new Set();
  for (const s of board.ships) {
    assert.equal(s.hits.size, 0);
    for (const [r, c] of s.cells) {
      assert.ok(r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE);
      const k = r + ',' + c;
      assert.ok(!seen.has(k), 'overlap at ' + k);
      seen.add(k);
    }
  }
});

test('randomizePlayer keeps manually placed ships and fills the rest', () => {
  const game = createGame();
  placeShip(game.player, 'Carrier', 0, 0, true); // (0,0)-(0,4)
  placeShip(game.player, 'Destroyer', 9, 0, true); // (9,0)-(9,1)
  game.randomizePlayer();

  assert.equal(game.player.ships.length, SHIP_DEFS.length);
  const carrier = game.player.ships.find((s) => s.name === 'Carrier');
  const destroyer = game.player.ships.find((s) => s.name === 'Destroyer');
  assert.deepEqual(carrier.cells, [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]]);
  assert.equal(carrier.horiz, true);
  assert.deepEqual(destroyer.cells, [[9, 0], [9, 1]]);

  const seen = new Set();
  for (const s of game.player.ships) {
    for (const [r, c] of s.cells) {
      const k = r + ',' + c;
      assert.ok(!seen.has(k), 'randomized ship overlaps at ' + k);
      seen.add(k);
    }
  }
});

test('randomizePlayer re-rolls the whole fleet when all ships are placed', () => {
  const game = createGame();
  const manual = {};
  manual.Carrier = placeShip(game.player, 'Carrier', 0, 0, true);
  manual.Battleship = placeShip(game.player, 'Battleship', 2, 0, false);
  manual.Cruiser = placeShip(game.player, 'Cruiser', 4, 5, true);
  manual.Submarine = placeShip(game.player, 'Submarine', 6, 8, false);
  manual.Destroyer = placeShip(game.player, 'Destroyer', 9, 0, true);
  game.randomizePlayer();

  assert.equal(game.player.ships.length, SHIP_DEFS.length);
  const seen = new Set();
  for (const s of game.player.ships) {
    for (const [r, c] of s.cells) {
      const k = r + ',' + c;
      assert.ok(!seen.has(k), 'overlap at ' + k);
      seen.add(k);
    }
  }
  const identical = SHIP_DEFS.every((d) => {
    const now = game.player.ships.find((s) => s.name === d.name);
    const before = manual[d.name];
    return (
      now.horiz === before.horiz &&
      now.cells.every(([r, c], i) => r === before.cells[i][0] && c === before.cells[i][1])
    );
  });
  assert.equal(identical, false, 'fleet was not re-randomized');
});

test('fire returns miss on water and hit on ship', () => {
  const board = createBoard();
  placeShip(board, 'Destroyer', 0, 0, true); // cells (0,0),(0,1)
  assert.equal(fire(board, 5, 5).result, 'miss');
  assert.equal(fire(board, 0, 0).result, 'hit');
});

test('fire rejects duplicate and out-of-bounds shots', () => {
  const board = createBoard();
  placeShip(board, 'Destroyer', 0, 0, true);
  fire(board, 3, 3);
  assert.throws(() => fire(board, 3, 3), /already fired/);
  assert.throws(() => fire(board, -1, 0), /out of bounds/);
  assert.throws(() => fire(board, 10, 0), /out of bounds/);
});

test('fire reports sunk only when all ship cells hit', () => {
  const board = createBoard();
  const ship = placeShip(board, 'Destroyer', 1, 1, false); // (1,1),(2,1)
  assert.equal(fire(board, 1, 1).result, 'hit');
  const res = fire(board, 2, 1);
  assert.equal(res.result, 'sunk');
  assert.equal(res.ship, ship);
  assert.equal(ship.hits.size, 2);
});

test('allSunk detects fleet destruction', () => {
  const board = createBoard();
  assert.equal(allSunk(board), false);
  placeShip(board, 'Destroyer', 0, 0, true);
  fire(board, 0, 0);
  assert.equal(allSunk(board), false);
  fire(board, 0, 1);
  assert.equal(allSunk(board), true);
});

test('game alternates turns and player wins by sinking all enemy ships', () => {
  const game = createGame();
  game.randomizePlayer();
  game.randomizeEnemy();
  game.setupAI();

  assert.equal(game.turn, 'player');
  const firstCell = game.enemy.ships[0].cells[0];
  const res = game.playerFire(firstCell[0], firstCell[1]);
  assert.ok(['hit', 'miss', 'sunk'].includes(res.result));
  assert.equal(game.turn, 'ai');

  // Sink every enemy ship cell.
  let guard = 0;
  while (!game.over && guard++ < 200) {
    if (game.turn === 'player') {
      const cell = game.enemy.ships
        .flatMap((s) => s.cells)
        .find(([r, c]) => !game.enemy.shots.has(r + ',' + c));
      game.playerFire(cell[0], cell[1]);
    } else {
      game.turn = 'player'; // skip AI turns for this test
    }
  }
  assert.equal(game.over, true);
  assert.equal(game.winner, 'player');
});

test('shots fired out of turn are rejected', () => {
  const game = freshGame();
  game.playerFire(0, 0);
  assert.equal(game.turn, 'ai');
  assert.throws(() => game.playerFire(1, 1), /Not player turn/);
  game.aiFire();
  assert.equal(game.turn, 'player');
  assert.throws(() => game.aiFire(), /Not AI turn/);
});

test('game detects AI win when player fleet is sunk', () => {
  const game = freshGame();
  let guard = 0;
  while (!game.over && guard++ < 300) {
    game.turn = 'ai';
    game.aiFire();
  }
  assert.equal(game.over, true);
  assert.equal(game.winner, 'ai');
});
