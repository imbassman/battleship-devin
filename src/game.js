const BOARD_SIZE = 10;

const SHIP_DEFS = [
  { name: 'Carrier', size: 5 },
  { name: 'Battleship', size: 4 },
  { name: 'Cruiser', size: 3 },
  { name: 'Submarine', size: 3 },
  { name: 'Destroyer', size: 2 },
];

function inBounds(r, c) {
  return r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE;
}

function key(r, c) {
  return r + ',' + c;
}

function createBoard() {
  return { ships: [], shots: new Map() };
}

function shipCells(r, c, size, horiz) {
  const cells = [];
  for (let i = 0; i < size; i++) {
    cells.push(horiz ? [r, c + i] : [r + i, c]);
  }
  return cells;
}

function canPlace(board, r, c, size, horiz) {
  const cells = shipCells(r, c, size, horiz);
  if (!cells.every(([cr, cc]) => inBounds(cr, cc))) return false;
  const occupied = new Set();
  for (const s of board.ships) for (const [sr, sc] of s.cells) occupied.add(key(sr, sc));
  return cells.every(([cr, cc]) => !occupied.has(key(cr, cc)));
}

function placeShip(board, name, r, c, horiz) {
  const def = SHIP_DEFS.find((d) => d.name === name);
  if (!def) throw new Error('Unknown ship: ' + name);
  if (typeof horiz !== 'boolean') throw new Error('Orientation must be boolean');
  if (!Number.isInteger(r) || !Number.isInteger(c)) throw new Error('Invalid coordinates');
  if (!canPlace(board, r, c, def.size, horiz)) {
    throw new Error('Cannot place ' + name + ' at ' + r + ',' + c);
  }
  const ship = {
    name: def.name,
    size: def.size,
    cells: shipCells(r, c, def.size, horiz),
    hits: new Set(),
    horiz,
  };
  board.ships.push(ship);
  return ship;
}

function placeRandomly(board, def) {
  for (let guard = 0; guard < 10000; guard++) {
    const horiz = Math.random() < 0.5;
    const r = Math.floor(Math.random() * BOARD_SIZE);
    const c = Math.floor(Math.random() * BOARD_SIZE);
    if (canPlace(board, r, c, def.size, horiz)) {
      placeShip(board, def.name, r, c, horiz);
      return;
    }
  }
  throw new Error('Failed to place ' + def.name);
}

function randomizeShips(board) {
  board.ships = [];
  for (const def of SHIP_DEFS) placeRandomly(board, def);
}

function fillRemainingShips(board) {
  const placed = new Set(board.ships.map((s) => s.name));
  for (const def of SHIP_DEFS) {
    if (!placed.has(def.name)) placeRandomly(board, def);
  }
}

function fire(board, r, c) {
  if (!inBounds(r, c)) throw new Error('Shot out of bounds: ' + r + ',' + c);
  const k = key(r, c);
  if (board.shots.has(k)) throw new Error('Cell already fired upon: ' + k);
  const ship = board.ships.find((s) => s.cells.some(([sr, sc]) => sr === r && sc === c));
  if (!ship) {
    board.shots.set(k, 'miss');
    return { result: 'miss' };
  }
  ship.hits.add(k);
  board.shots.set(k, 'hit');
  if (ship.hits.size === ship.size) {
    return { result: 'sunk', ship };
  }
  return { result: 'hit', ship };
}

function allSunk(board) {
  return board.ships.length > 0 && board.ships.every((s) => s.hits.size === s.size);
}

function createGame() {
  const player = createBoard();
  const enemy = createBoard();
  return {
    player,
    enemy,
    turn: 'player',
    over: false,
    winner: null,
    ai: null,
    randomizePlayer() {
      const placed = new Set(player.ships.map((s) => s.name));
      if (SHIP_DEFS.every((d) => placed.has(d.name))) {
        randomizeShips(player);
      } else {
        fillRemainingShips(player);
      }
    },
    randomizeEnemy() {
      randomizeShips(enemy);
    },
    setupAI(difficulty) {
      if (typeof createAI === 'function') this.ai = createAI(difficulty);
      if (!this.ai) throw new Error('AI module not loaded');
    },
    playerFire(r, c) {
      if (this.over) throw new Error('Game is over');
      if (this.turn !== 'player') throw new Error('Not player turn');
      const res = fire(enemy, r, c);
      this._afterShot('player', res);
      return res;
    },
    aiFire() {
      if (this.over) throw new Error('Game is over');
      if (this.turn !== 'ai' || !this.ai) throw new Error('Not AI turn');
      const [r, c] = this.ai.chooseShot();
      const res = fire(player, r, c);
      this.ai.record(r, c, res);
      this._afterShot('ai', { ...res, r, c });
      return { ...res, r, c };
    },
    _afterShot(side, res) {
      const target = side === 'player' ? enemy : player;
      if (allSunk(target)) {
        this.over = true;
        this.winner = side;
      } else {
        this.turn = side === 'player' ? 'ai' : 'player';
      }
    },
  };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    BOARD_SIZE,
    SHIP_DEFS,
    inBounds,
    key,
    createBoard,
    canPlace,
    placeShip,
    randomizeShips,
    fillRemainingShips,
    fire,
    allSunk,
    createGame,
  };
}
