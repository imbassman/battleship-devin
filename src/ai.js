(function () {
  const BOARD_SIZE = 10;
  const SHIP_SIZES = [5, 4, 3, 3, 2];
  const DIRS = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  const DIFFICULTIES = ['easy', 'normal', 'hard'];

  function inBounds(r, c) {
    return r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE;
  }

  function key(r, c) {
    return r + ',' + c;
  }

  function rand(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  // For each untried cell, count how many ways each remaining enemy ship
  // could be placed covering that cell without touching any tried cell.
  // Returns a BOARD_SIZE x BOARD_SIZE array of counts.
  function probabilityMap(tried, remainingSizes) {
    const heat = [];
    for (let r = 0; r < BOARD_SIZE; r++) {
      heat.push(new Array(BOARD_SIZE).fill(0));
    }
    for (const size of remainingSizes) {
      for (const horiz of [true, false]) {
        const rowCount = horiz ? BOARD_SIZE : BOARD_SIZE - size + 1;
        const colCount = horiz ? BOARD_SIZE - size + 1 : BOARD_SIZE;
        for (let r = 0; r < rowCount; r++) {
          for (let c = 0; c < colCount; c++) {
            let fits = true;
            for (let i = 0; i < size; i++) {
              const rr = horiz ? r : r + i;
              const cc = horiz ? c + i : c;
              if (tried.has(key(rr, cc))) {
                fits = false;
                break;
              }
            }
            if (!fits) continue;
            for (let i = 0; i < size; i++) {
              const rr = horiz ? r : r + i;
              const cc = horiz ? c + i : c;
              heat[rr][cc]++;
            }
          }
        }
      }
    }
    return heat;
  }

  class BattleshipAI {
    constructor(difficulty) {
      this.difficulty = DIFFICULTIES.includes(difficulty) ? difficulty : 'normal';
      this.tried = new Set();
      this.openHits = [];
      this.remaining = SHIP_SIZES.slice();
    }

    chooseShot() {
      if (this.difficulty === 'easy') {
        const shot = this._randomShot();
        if (shot) return shot;
      }
      if (this.openHits.length) {
        const targeted = this._targetShot();
        if (targeted) return targeted;
      }
      if (this.difficulty === 'hard') {
        const shot = this._probabilityShot();
        if (shot) return shot;
      }
      return this._huntShot();
    }

    record(r, c, res) {
      this.tried.add(key(r, c));
      if (res.result === 'hit') {
        this.openHits.push([r, c]);
      } else if (res.result === 'sunk' && res.ship) {
        const sunk = new Set(res.ship.cells.map(([sr, sc]) => key(sr, sc)));
        this.openHits = this.openHits.filter(([hr, hc]) => !sunk.has(key(hr, hc)));
        const idx = this.remaining.indexOf(res.ship.size);
        if (idx >= 0) this.remaining.splice(idx, 1);
      }
    }

    heatMap() {
      return probabilityMap(this.tried, this.remaining);
    }

    _untried(r, c) {
      return inBounds(r, c) && !this.tried.has(key(r, c));
    }

    _randomShot() {
      const all = [];
      for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
          if (this._untried(r, c)) all.push([r, c]);
        }
      }
      return all.length ? rand(all) : null;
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

    _probabilityShot() {
      const heat = this.heatMap();
      let best = 0;
      const cells = [];
      for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
          if (!this._untried(r, c)) continue;
          const v = heat[r][c];
          if (v > best) {
            best = v;
            cells.length = 0;
            cells.push([r, c]);
          } else if (v === best && v > 0) {
            cells.push([r, c]);
          }
        }
      }
      return cells.length ? rand(cells) : null;
    }

    _clusters() {
      const cellSet = new Set(this.openHits.map(([r, c]) => key(r, c)));
      const visited = new Set();
      const clusters = [];
      for (const [sr, sc] of this.openHits) {
        const startKey = key(sr, sc);
        if (visited.has(startKey)) continue;
        const cluster = [];
        const stack = [[sr, sc]];
        visited.add(startKey);
        while (stack.length) {
          const [r, c] = stack.pop();
          cluster.push([r, c]);
          for (const [dr, dc] of DIRS) {
            const nk = key(r + dr, c + dc);
            if (cellSet.has(nk) && !visited.has(nk)) {
              visited.add(nk);
              stack.push([r + dr, c + dc]);
            }
          }
        }
        clusters.push(cluster);
      }
      return clusters;
    }

    _clusterLine(cluster) {
      if (cluster.length < 2) return null;
      const sameRow = cluster.every(([r]) => r === cluster[0][0]);
      const sameCol = cluster.every(([, c]) => c === cluster[0][1]);
      if (sameRow) {
        const cols = cluster.map(([, c]) => c);
        return { axis: 'h', fixed: cluster[0][0], min: Math.min(...cols), max: Math.max(...cols) };
      }
      if (sameCol) {
        const rows = cluster.map(([r]) => r);
        return { axis: 'v', fixed: cluster[0][1], min: Math.min(...rows), max: Math.max(...rows) };
      }
      return null;
    }

    _targetShot() {
      const candidates = [];
      const seen = new Set();
      const add = (r, c) => {
        if (!this._untried(r, c)) return;
        const k = key(r, c);
        if (seen.has(k)) return;
        seen.add(k);
        candidates.push([r, c]);
      };
      for (const cluster of this._clusters()) {
        const line = this._clusterLine(cluster);
        if (line) {
          for (const pos of [line.min - 1, line.max + 1]) {
            add(line.axis === 'h' ? line.fixed : pos, line.axis === 'h' ? pos : line.fixed);
          }
        } else {
          for (const [r, c] of cluster) {
            for (const [dr, dc] of DIRS) add(r + dr, c + dc);
          }
        }
      }
      return candidates.length ? rand(candidates) : null;
    }
  }

  function createAI(difficulty) {
    return new BattleshipAI(difficulty);
  }

  globalThis.createAI = createAI;
  globalThis.probabilityMap = probabilityMap;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { BattleshipAI, createAI, probabilityMap, BOARD_SIZE, SHIP_SIZES };
  }
})();
