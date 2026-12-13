const BOARD_SIZE = 10;
const DIRS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

function inBounds(r, c) {
  return r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE;
}

function key(r, c) {
  return r + ',' + c;
}

function rand(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

class BattleshipAI {
  constructor() {
    this.tried = new Set();
    this.openHits = [];
  }

  chooseShot() {
    const targeted = this._targetShot();
    if (targeted) return targeted;
    return this._huntShot();
  }

  record(r, c, res) {
    this.tried.add(key(r, c));
    if (res.result === 'hit') {
      this.openHits.push([r, c]);
    } else if (res.result === 'sunk' && res.ship) {
      const sunk = new Set(res.ship.cells.map(([sr, sc]) => key(sr, sc)));
      this.openHits = this.openHits.filter(([hr, hc]) => !sunk.has(key(hr, hc)));
    }
  }

  _untried(r, c) {
    return inBounds(r, c) && !this.tried.has(key(r, c));
  }

  _huntShot() {
    const even = [];
    const all = [];
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        if (!this._untried(r, c)) continue;
        all.push([r, c]);
        if ((r + c) % 2 === 0) even.push([r, c]);
      }
    }
    return rand(even.length ? even : all);
  }

  _line() {
    const byRow = new Map();
    const byCol = new Map();
    for (const [r, c] of this.openHits) {
      if (!byRow.has(r)) byRow.set(r, []);
      byRow.get(r).push(c);
      if (!byCol.has(c)) byCol.set(c, []);
      byCol.get(c).push(r);
    }
    for (const [row, cols] of byRow) {
      if (cols.length >= 2) {
        return { axis: 'h', fixed: row, min: Math.min(...cols), max: Math.max(...cols) };
      }
    }
    for (const [col, rows] of byCol) {
      if (rows.length >= 2) {
        return { axis: 'v', fixed: col, min: Math.min(...rows), max: Math.max(...rows) };
      }
    }
    return null;
  }

  _targetShot() {
    const line = this._line();
    if (line) {
      const ends = [line.min - 1, line.max + 1];
      const candidates = [];
      for (const pos of ends) {
        const r = line.axis === 'h' ? line.fixed : pos;
        const c = line.axis === 'h' ? pos : line.fixed;
        if (this._untried(r, c)) candidates.push([r, c]);
      }
      if (candidates.length) return rand(candidates);
    }
    const candidates = [];
    for (const [r, c] of this.openHits) {
      for (const [dr, dc] of DIRS) {
        const nr = r + dr;
        const nc = c + dc;
        if (this._untried(nr, nc)) candidates.push([nr, nc]);
      }
    }
    return candidates.length ? rand(candidates) : null;
  }
}

function createAI() {
  return new BattleshipAI();
}

globalThis.createAI = createAI;

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { BattleshipAI, createAI, BOARD_SIZE };
}
