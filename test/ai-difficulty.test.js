const test = require('node:test');
const assert = require('node:assert/strict');
const { createBoard, randomizeShips, fire, allSunk } = require('../src/game.js');
const { createAI } = require('../src/ai.js');

const inBounds = (r, c) => r >= 0 && r < 10 && c >= 0 && c < 10;

function playGame(difficulty) {
  const board = createBoard();
  randomizeShips(board);
  const ai = createAI(difficulty);
  const seen = new Set();
  let shots = 0;
  let guard = 0;
  while (!allSunk(board) && guard++ < 200) {
    const [r, c] = ai.chooseShot();
    assert.ok(inBounds(r, c), `${difficulty}: off-board shot ${r},${c}`);
    const k = r + ',' + c;
    assert.ok(!seen.has(k), `${difficulty}: repeated shot ${k}`);
    seen.add(k);
    shots++;
    const res = fire(board, r, c);
    ai.record(r, c, res);
  }
  assert.ok(allSunk(board), `${difficulty}: game did not finish`);
  return shots;
}

test('easy AI never repeats a cell or fires off-board', () => {
  for (let g = 0; g < 10; g++) playGame('easy');
});

test('hard AI never repeats a cell or fires off-board', () => {
  for (let g = 0; g < 10; g++) playGame('hard');
});

test('hard AI switches to target mode after a hit', () => {
  const ai = createAI('hard');
  ai.record(5, 5, { result: 'hit' });
  const [r, c] = ai.chooseShot();
  const neighbors = new Set(['4,5', '6,5', '5,4', '5,6']);
  assert.ok(neighbors.has(r + ',' + c), `expected neighbor of 5,5, got ${r},${c}`);
});

test('hard AI averages fewer shots to win than normal over 50 games', () => {
  let hardTotal = 0;
  let normalTotal = 0;
  const GAMES = 50;
  for (let g = 0; g < GAMES; g++) {
    hardTotal += playGame('hard');
    normalTotal += playGame('normal');
  }
  const hardAvg = hardTotal / GAMES;
  const normalAvg = normalTotal / GAMES;
  console.log(`hard avg ${hardAvg.toFixed(1)} shots, normal avg ${normalAvg.toFixed(1)} shots`);
  assert.ok(hardAvg < normalAvg, `hard (${hardAvg}) not better than normal (${normalAvg})`);
});
