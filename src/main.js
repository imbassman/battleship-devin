(function () {
  const playerBoardEl = document.getElementById('player-board');
  const enemyBoardEl = document.getElementById('enemy-board');
  const setupScreen = document.getElementById('setup-screen');
  const battleScreen = document.getElementById('battle-screen');
  const setupBoardSlot = document.getElementById('setup-board-slot');
  const battlePlayerSlot = document.getElementById('battle-player-slot');
  const setupPanel = document.getElementById('setup-panel');
  const shipListEl = document.getElementById('ship-list');
  const setupHint = document.getElementById('setup-hint');
  const setupMessageEl = document.getElementById('setup-message');
  const statusMainEl = document.getElementById('status-main');
  const statusScoreEl = document.getElementById('status-score');
  const statusHistoryEl = document.getElementById('status-history');
  const rotateBtn = document.getElementById('rotate-btn');
  const randomizeBtn = document.getElementById('randomize-btn');
  const resetBtn = document.getElementById('reset-btn');
  const startBtn = document.getElementById('start-btn');
  const restartBtn = document.getElementById('restart-btn');
  const modal = document.getElementById('confirm-modal');
  const confirmYes = document.getElementById('confirm-yes');
  const confirmNo = document.getElementById('confirm-no');

  let game = createGame();
  let phase = 'setup';
  let selected = 0;
  let carried = -1;
  let horiz = true;
  let lastHover = null;
  let inputLocked = false;
  const history = [];

  function placedNames() {
    return new Set(game.player.ships.map((s) => s.name));
  }

  function allPlaced() {
    const placed = placedNames();
    return SHIP_DEFS.every((d) => placed.has(d.name));
  }

  function selectedDef() {
    return selected >= 0 ? SHIP_DEFS[selected] : null;
  }

  function carriedDef() {
    return carried >= 0 ? SHIP_DEFS[carried] : null;
  }

  function buildBoard(el, onClick) {
    el.innerHTML = '';
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.dataset.r = r;
        cell.dataset.c = c;
        cell.addEventListener('click', () => onClick(r, c, cell));
        el.appendChild(cell);
      }
    }
  }

  function cellAt(el, r, c) {
    return el.children[r * BOARD_SIZE + c];
  }

  function shipAt(board, r, c) {
    return board.ships.find((s) => s.cells.some(([sr, sc]) => sr === r && sc === c));
  }

  function shotState(board, r, c) {
    const ship = shipAt(board, r, c);
    if (ship && ship.hits.size === ship.size) return 'sunk';
    const shot = board.shots.get(key(r, c));
    return shot || '';
  }

  function renderBoards() {
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const pCell = cellAt(playerBoardEl, r, c);
        const eCell = cellAt(enemyBoardEl, r, c);
        const pState = shotState(game.player, r, c);
        pCell.className = 'cell ' + pState;
        if (!pState && shipAt(game.player, r, c)) pCell.classList.add('ship');
        eCell.className = 'cell ' + shotState(game.enemy, r, c);
      }
    }
  }

  function renderSetup() {
    const placed = placedNames();
    shipListEl.innerHTML = '';
    SHIP_DEFS.forEach((def, i) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ship-choice';
      btn.textContent = def.name + ' (' + def.size + ')';
      if (i === selected) btn.classList.add('selected');
      if (placed.has(def.name)) {
        li.classList.add('placed');
        const tag = document.createElement('span');
        tag.className = 'ship-status';
        tag.textContent = 'deployed - click to move';
        btn.appendChild(tag);
      }
      btn.addEventListener('click', () => onShipChoice(i));
      li.appendChild(btn);
      shipListEl.appendChild(li);
    });

    const def = selectedDef();
    if (def && carried === selected) {
      setupHint.textContent =
        'Carrying ' + def.name + ' — click a cell on your board to place it (' +
        (horiz ? 'horizontal' : 'vertical') + '). Press R or Rotate to change orientation.';
    } else if (def) {
      setupHint.textContent =
        'Placing ' + def.name + ' (' + def.size + ' cells, ' +
        (horiz ? 'horizontal' : 'vertical') +
        '). Click a ship button to pick one up. Press R or Rotate to change orientation.';
    } else if (allPlaced()) {
      setupHint.textContent = 'All ships deployed. Press Start Battle, or click a ship to move it.';
    } else {
      setupHint.textContent = 'Select a ship below, then click your board to place it.';
    }
    startBtn.disabled = !allPlaced();
  }

  function saySetup(text) {
    setupMessageEl.textContent = text || '';
  }

  function updateStatus() {
    let main;
    let cls = '';
    if (phase === 'battle') {
      if (game.over) {
        main =
          game.winner === 'player'
            ? 'Victory! All enemy ships destroyed.'
            : 'Defeat. Your fleet has been destroyed.';
        cls = game.winner === 'player' ? 'win' : 'lose';
      } else {
        main =
          game.turn === 'player' && !inputLocked
            ? 'Your turn — fire on Enemy Waters'
            : 'Enemy turn…';
      }
      statusScoreEl.textContent =
        'You: ' + game.enemy.shots.size + ' shots | Enemy: ' + game.player.shots.size + ' shots';
    } else {
      main = 'Deploy your fleet';
      statusScoreEl.textContent = '';
    }
    statusMainEl.textContent = main;
    statusMainEl.className = cls;
    statusHistoryEl.innerHTML = '';
    for (const h of history) {
      const div = document.createElement('div');
      div.className = 'history-entry' + (h.cls ? ' ' + h.cls : '');
      div.textContent = h.text;
      statusHistoryEl.appendChild(div);
    }
  }

  function say(text, cls) {
    history.push({ text, cls });
    if (history.length > 3) history.shift();
    updateStatus();
  }

  function clearLog() {
    history.length = 0;
    updateStatus();
  }

  function removeShip(name) {
    const idx = game.player.ships.findIndex((s) => s.name === name);
    if (idx >= 0) {
      const [ship] = game.player.ships.splice(idx, 1);
      return ship;
    }
    return null;
  }

  function onShipChoice(i) {
    if (phase !== 'setup') return;
    const carrying = carriedDef();
    if (carrying && i !== carried) {
      saySetup('Place your ' + carrying.name + ' first.');
      return;
    }
    const def = SHIP_DEFS[i];
    const existing = removeShip(def.name);
    if (existing) {
      carried = i;
      horiz = existing.horiz;
    }
    selected = i;
    saySetup('');
    renderSetup();
    renderBoards();
    previewLast();
  }

  function onPlayerCellClick(r, c) {
    if (phase !== 'setup') return;
    const existing = shipAt(game.player, r, c);
    if (existing) {
      saySetup("Can't place here — overlaps your " + existing.name);
      return;
    }
    const def = selectedDef();
    if (!def) {
      saySetup('Select a ship below to place or move.');
      return;
    }
    try {
      placeShip(game.player, def.name, r, c, horiz);
    } catch (e) {
      saySetup("Can't place " + def.name + ' here');
      return;
    }
    if (carried === selected) carried = -1;
    selected = SHIP_DEFS.findIndex((d) => !placedNames().has(d.name));
    saySetup('');
    renderSetup();
    renderBoards();
    previewLast();
  }

  function preview(r, c, horizState) {
    for (let i = 0; i < BOARD_SIZE * BOARD_SIZE; i++) {
      playerBoardEl.children[i].classList.remove('preview-ok', 'preview-bad');
    }
    const def = selectedDef();
    if (phase !== 'setup' || !def) return;
    const ok = canPlace(game.player, r, c, def.size, horizState);
    for (let i = 0; i < def.size; i++) {
      const rr = horizState ? r : r + i;
      const cc = horizState ? c + i : c;
      if (rr < BOARD_SIZE && cc < BOARD_SIZE) {
        cellAt(playerBoardEl, rr, cc).classList.add(ok ? 'preview-ok' : 'preview-bad');
      }
    }
  }

  function previewLast() {
    if (lastHover) preview(lastHover.r, lastHover.c, horiz);
  }

  function clearPreview() {
    for (let i = 0; i < BOARD_SIZE * BOARD_SIZE; i++) {
      playerBoardEl.children[i].classList.remove('preview-ok', 'preview-bad');
    }
  }

  function onEnemyCellClick(r, c) {
    if (phase !== 'battle' || game.over || inputLocked || game.turn !== 'player') return;
    if (game.enemy.shots.has(key(r, c))) return;
    let res;
    try {
      res = game.playerFire(r, c);
    } catch (e) {
      return;
    }
    if (res.result === 'miss') say('Miss.');
    else if (res.result === 'hit') say('Hit!');
    else say('You sunk my ' + res.ship.name + '!');
    renderBoards();
    if (!game.over) setTimeout(aiTurn, 500);
  }

  function aiTurn() {
    if (phase !== 'battle' || game.over) return;
    let res;
    try {
      res = game.aiFire();
    } catch (e) {
      say('AI error: ' + e.message);
      if (!game.over) game.turn = 'player';
      renderBoards();
      return;
    }
    if (res.result === 'miss') say('Enemy missed.');
    else if (res.result === 'hit') say('Enemy hit your ' + res.ship.name + '.');
    else say('Enemy sunk your ' + res.ship.name + '!');
    if (game.over) {
      say(
        game.winner === 'player'
          ? 'Victory! All enemy ships destroyed.'
          : 'Defeat. Your fleet has been destroyed.',
        game.winner === 'player' ? 'win' : 'lose'
      );
      renderBoards();
      return;
    }
    renderBoards();
    inputLocked = true;
    updateStatus();
    setTimeout(() => {
      inputLocked = false;
      updateStatus();
    }, 500);
  }

  function startBattle() {
    if (!allPlaced()) {
      saySetup('Place all ships before starting.');
      return;
    }
    game.randomizeEnemy();
    game.setupAI();
    phase = 'battle';
    setupScreen.classList.add('hidden');
    battleScreen.classList.remove('hidden');
    battlePlayerSlot.appendChild(playerBoardEl);
    say('Battle stations! Click a cell in Enemy Waters to fire.');
    renderSetup();
    renderBoards();
  }

  function reset() {
    game = createGame();
    phase = 'setup';
    selected = 0;
    carried = -1;
    horiz = true;
    lastHover = null;
    inputLocked = false;
    clearLog();
    saySetup('');
    setupScreen.classList.remove('hidden');
    battleScreen.classList.add('hidden');
    setupBoardSlot.appendChild(playerBoardEl);
    renderSetup();
    renderBoards();
    clearPreview();
  }

  function requestRestart() {
    if (phase === 'battle' && !game.over) {
      modal.classList.remove('hidden');
    } else {
      reset();
    }
  }

  function rotate() {
    if (phase !== 'setup') return;
    horiz = !horiz;
    renderSetup();
    previewLast();
  }

  rotateBtn.addEventListener('click', rotate);

  randomizeBtn.addEventListener('click', () => {
    if (phase !== 'setup') return;
    game.randomizePlayer();
    carried = -1;
    selected = SHIP_DEFS.findIndex((d) => !placedNames().has(d.name));
    saySetup('');
    renderSetup();
    renderBoards();
    previewLast();
  });

  resetBtn.addEventListener('click', reset);

  startBtn.addEventListener('click', startBattle);

  restartBtn.addEventListener('click', requestRestart);

  confirmYes.addEventListener('click', () => {
    modal.classList.add('hidden');
    reset();
  });

  confirmNo.addEventListener('click', () => modal.classList.add('hidden'));

  document.addEventListener('keydown', (e) => {
    if ((e.key === 'r' || e.key === 'R') && phase === 'setup') rotate();
  });

  buildBoard(playerBoardEl, onPlayerCellClick);
  buildBoard(enemyBoardEl, onEnemyCellClick);

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const pCell = cellAt(playerBoardEl, r, c);
      pCell.addEventListener('mouseenter', () => {
        lastHover = { r, c };
        preview(r, c, horiz);
      });
      pCell.addEventListener('mouseleave', clearPreview);
    }
  }

  renderSetup();
  renderBoards();
})();
