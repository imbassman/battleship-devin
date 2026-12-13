(function () {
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

  function createAI() {
    return new BattleshipAI();
  }

  globalThis.createAI = createAI;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { BattleshipAI, createAI, BOARD_SIZE };
  }
})();
