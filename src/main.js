(function () {
  const playerBoardEl = document.getElementById('player-board');
  const enemyBoardEl = document.getElementById('enemy-board');
  const startScreen = document.getElementById('start-screen');
  const setupScreen = document.getElementById('setup-screen');
  const battleScreen = document.getElementById('battle-screen');
  const setupBoardSlot = document.getElementById('setup-board-slot');
  const battlePlayerSlot = document.getElementById('battle-player-slot');
  const setupPanel = document.getElementById('setup-panel');
  const shipListEl = document.getElementById('ship-list');
  const setupHint = document.getElementById('setup-hint');
  const setupMessageEl = document.getElementById('setup-message');
  const statusMainEl = document.getElementById('status-main');
  const rotateBtn = document.getElementById('rotate-btn');
  const randomizeBtn = document.getElementById('randomize-btn');
  const resetBtn = document.getElementById('reset-btn');
  const startBtn = document.getElementById('start-btn');
  const restartBtn = document.getElementById('restart-btn');
  const setupBoardTitle = document.getElementById('setup-board-title');
  const playerBoardTitle = document.getElementById('player-board-title');
  const enemyBoardTitle = document.getElementById('enemy-board-title');
  const toastEl = document.getElementById('toast');
  const gameoverScreen = document.getElementById('gameover-screen');
  const mayorHeadlineEl = document.getElementById('mayor-headline');
  const mayorBodyEl = document.getElementById('mayor-body');
  const playAgainBtn = document.getElementById('play-again-btn');
  const mayorStatsEl = document.getElementById('mayor-stats');
  const visionBtn = document.getElementById('vision-btn');
  const muteBtn = document.getElementById('mute-btn');
  const chooseSfBtn = document.getElementById('choose-sf');
  const chooseNycBtn = document.getElementById('choose-nyc');
  const diffBtns = Array.from(document.querySelectorAll('.diff-btn'));
  const modal = document.getElementById('confirm-modal');
  const confirmYes = document.getElementById('confirm-yes');
  const confirmNo = document.getElementById('confirm-no');

  const CITIES = {
    sf: { harbor: 'San Francisco Bay', defense: 'San Francisco' },
    nyc: { harbor: 'New York Harbor', defense: 'New York' },
  };

  let game = createGame();
  let phase = 'title';
  let playerCity = null;
  let enemyCity = null;
  let selected = -1;
  let carried = -1;
  let horiz = true;
  let lastHover = null;
  let inputLocked = false;
  let difficulty = 'normal';
  let visionOn = false;
  let stats = null;

  function loadRecord() {
    try {
      const raw = localStorage.getItem('hd-record');
      if (raw) {
        const rec = JSON.parse(raw);
        if (rec && typeof rec.wins === 'number' && typeof rec.losses === 'number') {
          return { wins: rec.wins, losses: rec.losses };
        }
      }
    } catch (e) {}
    return { wins: 0, losses: 0 };
  }

  let record = loadRecord();

  function freshStats() {
    return { shots: 0, hits: 0, streak: 0, bestStreak: 0 };
  }

  function recordShot(res) {
    stats.shots++;
    if (res.result === 'hit' || res.result === 'sunk') {
      stats.hits++;
      stats.streak++;
      if (stats.streak > stats.bestStreak) stats.bestStreak = stats.streak;
    } else {
      stats.streak = 0;
    }
  }

  function saveRecord() {
    try {
      localStorage.setItem('hd-record', JSON.stringify(record));
    } catch (e) {}
  }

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
        const heat = document.createElement('i');
        heat.className = 'heat-cell';
        heat.setAttribute('aria-hidden', 'true');
        cell.appendChild(heat);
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
    paintVision();
    updateStatus();
  }

  function paintVision() {
    if (visionOn && phase === 'battle' && game.ai && typeof game.ai.heatMap === 'function') {
      const heat = game.ai.heatMap();
      let max = 0;
      for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
          if (heat[r][c] > max) max = heat[r][c];
        }
      }
      for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
          const hEl = cellAt(playerBoardEl, r, c).querySelector('.heat-cell');
          const frac = max ? heat[r][c] / max : 0;
          hEl.style.setProperty('--heat', frac.toFixed(3));
        }
      }
      playerBoardEl.classList.add('vision-on');
    } else {
      playerBoardEl.classList.remove('vision-on');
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
      setupHint.textContent = 'Select a ship below to place it, or click a deployed ship to move it.';
    }
    startBtn.disabled = !allPlaced();
  }

  function saySetup(text) {
    setupMessageEl.textContent = text || '';
  }

  function paintLandmarks() {
    document.querySelectorAll('.landmarks').forEach((svg) => {
      const cityKey = svg.dataset.side === 'player' ? playerCity : enemyCity;
      const art = cityKey && window.HARBOR_LANDMARKS ? HARBOR_LANDMARKS[cityKey] : '';
      svg.innerHTML = art || '';
    });
  }

  function chooseCity(key) {
    playerCity = key;
    enemyCity = key === 'sf' ? 'nyc' : 'sf';
    setupBoardTitle.textContent = 'Your Fleet — ' + CITIES[playerCity].harbor;
    playerBoardTitle.textContent = CITIES[playerCity].harbor + ' — You';
    enemyBoardTitle.textContent = CITIES[enemyCity].harbor + ' — Enemy';
    paintLandmarks();
    phase = 'setup';
    startScreen.classList.add('hidden');
    setupScreen.classList.remove('hidden');
    renderSetup();
    renderBoards();
  }

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove('show');
    void toastEl.offsetWidth;
    toastEl.classList.add('show');
  }

  function showGameOver() {
    const win = game.winner === 'player';
    const city = CITIES[playerCity].defense;
    mayorHeadlineEl.textContent = win
      ? 'VICTORY — ' + city.toUpperCase() + ' IS SAFE'
      : 'DEFEAT — ' + city.toUpperCase() + ' HAS FALLEN';
    mayorHeadlineEl.className = 'letter-headline ' + (win ? 'win' : 'lose');
    mayorBodyEl.textContent = win
      ? 'To the people of ' + city +
        ': our harbor stands, our skyline stands, and our way of life stands — because you stood watch tonight. Every enemy vessel resting on the seabed is a morning this city gets to keep. The Office of the Mayor thanks you, Defender, and invites you to a celebration at dawn.'
      : 'To the people of ' + city +
        ': tonight the harbor was lost. We grieve with you, Defender, and we thank you for fighting anyway. The city will rise again — and we will be ready next time.';
    const s = stats || freshStats();
    const acc = s.shots ? Math.round((s.hits / s.shots) * 100) : 0;
    mayorStatsEl.innerHTML =
      '<div class="stat-line">ACCURACY ' + acc + '% (' + s.hits + '/' + s.shots + ' hits)</div>' +
      '<div class="stat-line">LONGEST HIT STREAK ' + s.bestStreak + '</div>' +
      '<div class="stat-line record">SERVICE RECORD: ' + record.wins + ' W — ' + record.losses + ' L</div>';
    gameoverScreen.classList.remove('hidden');
  }

  function maybeGameOver() {
    if (phase === 'battle' && game.over && !game._recorded) {
      game._recorded = true;
      if (game.winner === 'player') record.wins++;
      else record.losses++;
      saveRecord();
      setTimeout(showGameOver, 900);
    }
  }

  function playShotSound(res) {
    SFX.ping();
    if (res.result === 'sunk') {
      SFX.sink();
      shake();
    } else if (res.result === 'hit') {
      SFX.boom();
    } else {
      SFX.splash();
    }
  }

  function shake() {
    const el = document.getElementById('boards');
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
  }

  let statusFlash = null;

  function updateStatus() {
    let main;
    let cls = '';
    if (statusFlash) {
      main = statusFlash.text;
      cls = statusFlash.cls;
    } else if (phase === 'battle') {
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
    } else {
      main = 'Deploy your fleet';
    }
    statusMainEl.textContent = main;
    statusMainEl.className = cls;
  }

  function showFlash(text, cls) {
    if (statusFlash) clearTimeout(statusFlash.timer);
    statusFlash = { text, cls, timer: null };
    updateStatus();
    statusFlash.timer = setTimeout(() => {
      statusFlash = null;
      updateStatus();
    }, 1500);
  }

  function clearFlash() {
    if (statusFlash) {
      clearTimeout(statusFlash.timer);
      statusFlash = null;
    }
  }

  function playerFlash(res) {
    if (res.result === 'sunk') showFlash('Enemy ' + res.ship.name + ' sunk!', 'win');
    else if (res.result === 'hit') showFlash('Hit!', 'win');
    else showFlash('Miss', '');
  }

  function aiFlash(res) {
    if (res.result === 'sunk') showFlash('Your ' + res.ship.name + ' was sunk', 'lose');
    else if (res.result === 'hit') showFlash('Enemy hit your ' + res.ship.name, 'lose');
    else showFlash('Enemy missed', 'win');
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
    const def = selectedDef();
    if (!def) {
      if (existing) {
        const idx = SHIP_DEFS.findIndex((d) => d.name === existing.name);
        removeShip(existing.name);
        carried = idx;
        selected = idx;
        horiz = existing.horiz;
        saySetup('');
      } else {
        saySetup('Select a ship below to place it, or click a deployed ship to move it.');
      }
      renderSetup();
      renderBoards();
      previewLast();
      return;
    }
    if (existing) {
      saySetup("Can't place here — overlaps your " + existing.name);
      return;
    }
    try {
      placeShip(game.player, def.name, r, c, horiz);
    } catch (e) {
      saySetup("Can't place " + def.name + ' here');
      return;
    }
    carried = -1;
    selected = -1;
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
    recordShot(res);
    playShotSound(res);
    playerFlash(res);
    if (res.result === 'sunk') {
      toast('HARBOR COMMAND: Enemy ' + res.ship.name + ' destroyed.');
    }
    renderBoards();
    maybeGameOver();
    if (!game.over) setTimeout(aiTurn, 500);
  }

  function aiTurn() {
    if (phase !== 'battle' || game.over) return;
    let res;
    try {
      res = game.aiFire();
    } catch (e) {
      if (!game.over) game.turn = 'player';
      renderBoards();
      statusMainEl.textContent = 'AI error: ' + e.message;
      statusMainEl.className = 'lose';
      return;
    }
    playShotSound(res);
    aiFlash(res);
    if (res.result === 'sunk') {
      toast('HARBOR COMMAND: Our ' + res.ship.name + ' has been sunk.');
    }
    renderBoards();
    maybeGameOver();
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
    game.setupAI(difficulty);
    stats = freshStats();
    visionOn = false;
    clearFlash();
    updateVisionBtn();
    phase = 'battle';
    setupScreen.classList.add('hidden');
    battleScreen.classList.remove('hidden');
    battlePlayerSlot.appendChild(playerBoardEl);
    renderSetup();
    renderBoards();
  }

  function reset() {
    game = createGame();
    phase = 'setup';
    selected = -1;
    carried = -1;
    horiz = true;
    lastHover = null;
    inputLocked = false;
    clearFlash();
    saySetup('');
    startScreen.classList.add('hidden');
    setupScreen.classList.remove('hidden');
    battleScreen.classList.add('hidden');
    gameoverScreen.classList.add('hidden');
    setupBoardSlot.appendChild(playerBoardEl);
    renderSetup();
    renderBoards();
    clearPreview();
  }

  function toTitle() {
    reset();
    playerCity = null;
    enemyCity = null;
    paintLandmarks();
    setupScreen.classList.add('hidden');
    startScreen.classList.remove('hidden');
    phase = 'title';
  }

  function requestRestart() {
    if (phase === 'battle' && !game.over) {
      modal.classList.remove('hidden');
    } else {
      toTitle();
    }
  }

  function rotate() {
    if (phase !== 'setup') return;
    horiz = !horiz;
    renderSetup();
    previewLast();
  }

  chooseSfBtn.addEventListener('click', () => chooseCity('sf'));
  chooseNycBtn.addEventListener('click', () => chooseCity('nyc'));

  playAgainBtn.addEventListener('click', toTitle);

  rotateBtn.addEventListener('click', rotate);

  randomizeBtn.addEventListener('click', () => {
    if (phase !== 'setup') return;
    game.randomizePlayer();
    carried = -1;
    selected = -1;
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
    toTitle();
  });

  confirmNo.addEventListener('click', () => modal.classList.add('hidden'));

  function updateVisionBtn() {
    visionBtn.textContent = 'AI Vision: ' + (visionOn ? 'On' : 'Off');
    visionBtn.setAttribute('aria-pressed', visionOn ? 'true' : 'false');
  }

  function updateMuteBtn() {
    const muted = SFX.isMuted();
    muteBtn.textContent = 'Sound: ' + (muted ? 'Off' : 'On');
    muteBtn.setAttribute('aria-pressed', muted ? 'true' : 'false');
  }

  visionBtn.addEventListener('click', () => {
    visionOn = !visionOn;
    updateVisionBtn();
    renderBoards();
  });

  muteBtn.addEventListener('click', () => {
    SFX.toggleMuted();
    updateMuteBtn();
  });

  diffBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      difficulty = btn.dataset.diff;
      diffBtns.forEach((b) => b.classList.toggle('selected', b === btn));
    });
  });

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

  startScreen.classList.remove('hidden');
  setupScreen.classList.add('hidden');
  battleScreen.classList.add('hidden');
  gameoverScreen.classList.add('hidden');
  modal.classList.add('hidden');

  renderSetup();
  renderBoards();
  updateMuteBtn();
})();
