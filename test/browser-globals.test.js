const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Browser classic scripts share one global scope across files. This test
// reproduces that environment: both src files run in a single vm context.
// Regression: ai.js previously declared top-level const BOARD_SIZE etc.,
// colliding with game.js and preventing the whole script from evaluating.
function loadBrowserScripts() {
  const ctx = vm.createContext({ console });
  for (const file of ['game.js', 'ai.js']) {
    const src = fs.readFileSync(path.join(__dirname, '..', 'src', file), 'utf8');
    vm.runInContext(src, ctx, { filename: file });
  }
  return ctx;
}

test('game.js and ai.js coexist in a shared global scope', () => {
  const ctx = loadBrowserScripts();
  assert.equal(typeof ctx.createGame, 'function');
  assert.equal(typeof ctx.createAI, 'function');
});

test('game.setupAI works when scripts share a global scope', () => {
  const ctx = loadBrowserScripts();
  const game = ctx.createGame();
  game.randomizePlayer();
  game.randomizeEnemy();
  game.setupAI();
  assert.ok(game.ai, 'AI was not attached to the game');
  game.turn = 'ai';
  const res = game.aiFire();
  assert.ok(res && res.r !== undefined && res.c !== undefined);
});
