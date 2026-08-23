(function () {
  const BEST_KEY = 'arcade90:minesweeper-best-time';
  const ROWS = 12, COLS = 12, MINES = 18;

  const boardEl = document.getElementById('board');
  const minesLeftEl = document.getElementById('minesLeft');
  const bestEl = document.getElementById('best');
  const overlay = document.getElementById('overlay');
  const overlayTitle = document.getElementById('overlayTitle');
  const startBtn = document.getElementById('startBtn');

  boardEl.style.gridTemplateColumns = `repeat(${COLS}, 28px)`;

  let cells, revealedCount, flagCount, over, startTime, timerId;

  function getBestTime() {
    const v = localStorage.getItem(BEST_KEY);
    return v ? Number(v) : null;
  }

  function setBestTime(seconds) {
    const current = getBestTime();
    if (current === null || seconds < current) {
      localStorage.setItem(BEST_KEY, String(seconds));
      return true;
    }
    return false;
  }

  function renderBest() {
    const best = getBestTime();
    bestEl.textContent = best === null ? '—' : `${best}s`;
  }

  function buildBoard(safeR, safeC) {
    cells = Array.from({ length: ROWS }, () =>
      Array.from({ length: COLS }, () => ({
        mine: false, revealed: false, flagged: false, count: 0,
      }))
    );

    let placed = 0;
    while (placed < MINES) {
      const r = Math.floor(Math.random() * ROWS);
      const c = Math.floor(Math.random() * COLS);
      if (cells[r][c].mine) continue;
      if (Math.abs(r - safeR) <= 1 && Math.abs(c - safeC) <= 1) continue;
      cells[r][c].mine = true;
      placed++;
    }

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (cells[r][c].mine) continue;
        let count = 0;
        forEachNeighbor(r, c, (nr, nc) => { if (cells[nr][nc].mine) count++; });
        cells[r][c].count = count;
      }
    }
  }

  function forEachNeighbor(r, c, fn) {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) fn(nr, nc);
      }
    }
  }

  function resetState() {
    cells = null;
    revealedCount = 0;
    flagCount = 0;
    over = false;
    startTime = null;
    clearInterval(timerId);
    minesLeftEl.textContent = String(MINES);
    renderEmptyGrid();
    renderBest();
  }

  function renderEmptyGrid() {
    boardEl.innerHTML = '';
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const div = document.createElement('div');
        div.className = 'cell';
        div.dataset.r = r;
        div.dataset.c = c;
        div.addEventListener('click', () => onReveal(r, c));
        div.addEventListener('contextmenu', (e) => { e.preventDefault(); onFlag(r, c); });
        let pressTimer;
        div.addEventListener('touchstart', () => {
          pressTimer = setTimeout(() => onFlag(r, c), 450);
        });
        div.addEventListener('touchend', () => clearTimeout(pressTimer));
        boardEl.appendChild(div);
      }
    }
  }

  function render() {
    if (!cells) return;
    const nodes = boardEl.children;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = cells[r][c];
        const div = nodes[r * COLS + c];
        div.className = 'cell';
        div.textContent = '';
        if (cell.revealed) {
          div.classList.add('revealed');
          if (cell.mine) {
            div.classList.add('mine');
            div.textContent = '💣';
          } else if (cell.count > 0) {
            div.classList.add('n' + cell.count);
            div.textContent = String(cell.count);
          }
        } else if (cell.flagged) {
          div.classList.add('flag');
          div.textContent = '🚩';
        }
      }
    }
  }

  function onReveal(r, c) {
    if (over) return;
    if (!cells) {
      buildBoard(r, c);
      startTime = Date.now();
      timerId = setInterval(() => {}, 1000);
    }
    const cell = cells[r][c];
    if (cell.flagged || cell.revealed) return;

    if (cell.mine) {
      cell.revealed = true;
      revealAllMines();
      render();
      endGame(false);
      return;
    }

    floodReveal(r, c);
    render();

    if (revealedCount === ROWS * COLS - MINES) {
      endGame(true);
    }
  }

  function floodReveal(r, c) {
    const cell = cells[r][c];
    if (cell.revealed || cell.flagged) return;
    cell.revealed = true;
    revealedCount++;
    if (cell.count === 0) {
      forEachNeighbor(r, c, (nr, nc) => floodReveal(nr, nc));
    }
  }

  function revealAllMines() {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (cells[r][c].mine) cells[r][c].revealed = true;
      }
    }
  }

  function onFlag(r, c) {
    if (over || !cells) return;
    const cell = cells[r][c];
    if (cell.revealed) return;
    cell.flagged = !cell.flagged;
    flagCount += cell.flagged ? 1 : -1;
    minesLeftEl.textContent = String(MINES - flagCount);
    render();
  }

  function endGame(won) {
    over = true;
    clearInterval(timerId);
    const elapsed = startTime ? Math.round((Date.now() - startTime) / 1000) : 0;
    const isNewBest = won ? setBestTime(elapsed) : false;
    renderBest();
    overlayTitle.textContent = won
      ? `ПОБЕДА! Время: ${elapsed}с${isNewBest ? ' 🏆 Новый рекорд!' : ''}`
      : 'БУМ! Игра окончена';
    overlay.style.display = 'flex';
  }

  startBtn.addEventListener('click', () => {
    overlay.style.display = 'none';
    resetState();
  });

  resetState();
})();
