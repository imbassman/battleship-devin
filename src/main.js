(function () {
  const playerBoardEl = document.getElementById('player-board');
  const enemyBoardEl = document.getElementById('enemy-board');
  const setupPanel = document.getElementById('setup-panel');
  const shipListEl = document.getElementById('ship-list');
  const setupHint = document.getElementById('setup-hint');
  const messageEl = document.getElementById('message');
  const rotateBtn = document.getElementById('rotate-btn');
  const randomizeBtn = document.getElementById('randomize-btn');
  const startBtn = document.getElementById('start-btn');
  const restartBtn = document.getElementById('restart-btn');
  const modal = document.getElementById('confirm-modal');
  const confirmYes = document.getElementById('confirm-yes');
  const confirmNo = document.getElementById('confirm-no');

  let game = createGame();
  let phase = 'setup';
  let shipIndex = 0;
  let horiz = true;
  const log = [];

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
    const shot = board.shots.get(key(r, c));
    if (!shot) return '';
    if (shot === 'miss') return 'miss';
    const ship = shipAt(board, r, c);
    return ship && ship.hits.size === ship.size ? 'sunk' : 'hit';
  }

  function renderBoards() {
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const pCell = cellAt(playerBoardEl, r, c);
        const eCell = cellAt(enemyBoardEl, r, c);
        pCell.className = 'cell ' + shotState(game.player, r, c);
        if (!shotState(game.player, r, c) && shipAt(game.player, r, c)) {
          pCell.classList.add('ship');
        }
        eCell.className = 'cell ' + shotState(game.enemy, r, c);
        if (shotState(game.enemy, r, c) === 'sunk') {
          eCell.classList.add('sunk');
        }
      }
    }
  }

  function renderSetup() {
    shipListEl.innerHTML = '';
    SHIP_DEFS.forEach((def, i) => {
      const li = document.createElement('li');
      li.textContent = def.name + ' (' + def.size + ')';
      if (i < shipIndex) li.classList.add('placed');
      if (i === shipIndex && phase === 'setup') li.classList.add('current');
      shipListEl.appendChild(li);
    });
    startBtn.disabled = phase !== 'setup' || shipIndex < SHIP_DEFS.length;
    setupHint.textContent =
      phase === 'setup' && shipIndex < SHIP_DEFS.length
        ? 'Place ' + SHIP_DEFS[shipIndex].name + ' (' + SHIP_DEFS[shipIndex].size + ' cells, ' +
          (horiz ? 'horizontal' : 'vertical') + '). Press R or Rotate to change orientation.'
        : '';
  }

  function say(text, cls) {
    const div = document.createElement('div');
    if (cls) div.className = cls;
    div.textContent = text;
    log.push(div);
    if (log.length > 8) log.shift();
    messageEl.innerHTML = '';
    for (const el of log) messageEl.appendChild(el);
  }

  function clearLog() {
    log.length = 0;
    messageEl.innerHTML = '';
  }

  function onPlayerCellClick(r, c) {
    if (phase !== 'setup' || shipIndex >= SHIP_DEFS.length) return;
    const def = SHIP_DEFS[shipIndex];
    try {
      placeShip(game.player, def.name, r, c, horiz);
      shipIndex++;
    } catch (e) {
      say(e.message);
      return;
    }
    renderSetup();
    renderBoards();
  }

  function preview(r, c, horizState) {
    for (let i = 0; i < BOARD_SIZE * BOARD_SIZE; i++) {
      const el = playerBoardEl.children[i];
      el.classList.remove('preview-ok', 'preview-bad');
    }
    if (phase !== 'setup' || shipIndex >= SHIP_DEFS.length) return;
    const def = SHIP_DEFS[shipIndex];
    const ok = canPlace(game.player, r, c, def.size, horizState);
    for (let i = 0; i < def.size; i++) {
      const rr = horizState ? r : r + i;
      const cc = horizState ? c + i : c;
      if (rr < BOARD_SIZE && cc < BOARD_SIZE) {
        cellAt(playerBoardEl, rr, cc).classList.add(ok ? 'preview-ok' : 'preview-bad');
      }
    }
  }

  function clearPreview() {
    for (let i = 0; i < BOARD_SIZE * BOARD_SIZE; i++) {
      playerBoardEl.children[i].classList.remove('preview-ok', 'preview-bad');
    }
  }

  function onEnemyCellClick(r, c) {
    if (phase !== 'battle' || game.over || game.turn !== 'player') return;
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
    if (game.over) return;
    const res = game.aiFire();
    if (res.result === 'miss') say('Enemy missed.');
    else if (res.result === 'hit') say('Enemy hit your ' + res.ship.name + '.');
    else say('Enemy sunk your ' + res.ship.name + '!');
    if (game.over) {
      say(game.winner === 'player' ? 'Victory! All enemy ships destroyed.' : 'Defeat. Your fleet has been destroyed.', game.winner === 'player' ? 'win' : 'lose');
    }
    renderBoards();
  }

  function startBattle() {
    if (shipIndex < SHIP_DEFS.length) {
      say('Place all ships before starting.');
      return;
    }
    phase = 'battle';
    game.randomizeEnemy();
    game.setupAI();
    setupPanel.classList.add('hidden');
    rotateBtn.disabled = true;
    randomizeBtn.disabled = true;
    startBtn.disabled = true;
    say('Battle stations! Click a cell in Enemy Waters to fire.');
    renderSetup();
    renderBoards();
  }

  function reset() {
    game = createGame();
    phase = 'setup';
    shipIndex = 0;
    horiz = true;
    clearLog();
    setupPanel.classList.remove('hidden');
    rotateBtn.disabled = false;
    randomizeBtn.disabled = false;
    startBtn.disabled = true;
    renderSetup();
    renderBoards();
  }

  function requestRestart() {
    if (phase === 'battle' && !game.over) {
      modal.classList.remove('hidden');
    } else {
      reset();
    }
  }

  rotateBtn.addEventListener('click', () => {
    horiz = !horiz;
    renderSetup();
  });

  randomizeBtn.addEventListener('click', () => {
    if (phase !== 'setup') return;
    game.randomizePlayer();
    shipIndex = SHIP_DEFS.length;
    renderSetup();
    renderBoards();
  });

  startBtn.addEventListener('click', startBattle);

  restartBtn.addEventListener('click', requestRestart);

  confirmYes.addEventListener('click', () => {
    modal.classList.add('hidden');
    reset();
  });

  confirmNo.addEventListener('click', () => modal.classList.add('hidden'));

  document.addEventListener('keydown', (e) => {
    if ((e.key === 'r' || e.key === 'R') && phase === 'setup') {
      horiz = !horiz;
      renderSetup();
    }
  });

  buildBoard(playerBoardEl, onPlayerCellClick);
  buildBoard(enemyBoardEl, onEnemyCellClick);

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const pCell = cellAt(playerBoardEl, r, c);
      pCell.addEventListener('mouseenter', () => preview(r, c, horiz));
      pCell.addEventListener('mouseleave', clearPreview);
    }
  }
  renderSetup();
  renderBoards();
})();
