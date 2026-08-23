(function () {
  const HIGH_SCORE_KEY = '2048';
  const SIZE = 4;

  const boardEl = document.getElementById('board');
  const scoreEl = document.getElementById('score');
  const bestEl = document.getElementById('best');
  const overlay = document.getElementById('overlay');
  const overlayTitle = document.getElementById('overlayTitle');
  const startBtn = document.getElementById('startBtn');

  let grid, score, over, won;

  function emptyGrid() {
    return Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
  }

  function addRandomTile() {
    const empties = [];
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (grid[r][c] === 0) empties.push([r, c]);
      }
    }
    if (empties.length === 0) return;
    const [r, c] = empties[Math.floor(Math.random() * empties.length)];
    grid[r][c] = Math.random() < 0.9 ? 2 : 4;
  }

  function resetState() {
    grid = emptyGrid();
    score = 0;
    over = false;
    won = false;
    addRandomTile();
    addRandomTile();
    render();
  }

  function render() {
    boardEl.innerHTML = '';
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const v = grid[r][c];
        const div = document.createElement('div');
        div.className = 'tile';
        div.dataset.v = String(v);
        div.textContent = v === 0 ? '' : String(v);
        boardEl.appendChild(div);
      }
    }
    scoreEl.textContent = String(score);
    bestEl.textContent = String(getHighScore(HIGH_SCORE_KEY));
  }

  function slideRowLeft(row) {
    const vals = row.filter((v) => v !== 0);
    const result = [];
    let gained = 0;
    for (let i = 0; i < vals.length; i++) {
      if (vals[i] === vals[i + 1]) {
        const merged = vals[i] * 2;
        result.push(merged);
        gained += merged;
        if (merged === 2048) won = true;
        i++;
      } else {
        result.push(vals[i]);
      }
    }
    while (result.length < SIZE) result.push(0);
    return { row: result, gained };
  }

  function rotateGridCW(g) {
    const n = g.length;
    const res = emptyGrid();
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        res[c][n - 1 - r] = g[r][c];
      }
    }
    return res;
  }

  function move(dir) {
    if (over) return;
    // normalize every direction to "slide left" by rotating the grid
    let rotations = 0;
    if (dir === 'up') rotations = 3;
    else if (dir === 'right') rotations = 2;
    else if (dir === 'down') rotations = 1;

    let g = grid;
    for (let i = 0; i < rotations; i++) g = rotateGridCW(g);

    let moved = false;
    let gained = 0;
    const newGrid = g.map((row) => {
      const before = row.join(',');
      const { row: newRow, gained: g2 } = slideRowLeft(row);
      gained += g2;
      if (newRow.join(',') !== before) moved = true;
      return newRow;
    });

    let result = newGrid;
    const backRotations = (4 - rotations) % 4;
    for (let i = 0; i < backRotations; i++) result = rotateGridCW(result);

    if (!moved) return;

    grid = result;
    score += gained;
    addRandomTile();
    render();

    if (won) {
      endGame(true);
      return;
    }
    if (!hasMoves()) {
      endGame(false);
    }
  }

  function hasMoves() {
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (grid[r][c] === 0) return true;
        if (c < SIZE - 1 && grid[r][c] === grid[r][c + 1]) return true;
        if (r < SIZE - 1 && grid[r][c] === grid[r + 1][c]) return true;
      }
    }
    return false;
  }

  function endGame(isWin) {
    over = true;
    setHighScore(HIGH_SCORE_KEY, score);
    render();
    overlayTitle.textContent = isWin ? 'ПОБЕДА! 2048!' : 'ИГРА ОКОНЧЕНА';
    overlay.style.display = 'flex';
  }

  const KEY_MAP = {
    ArrowUp: 'up', w: 'up', W: 'up',
    ArrowDown: 'down', s: 'down', S: 'down',
    ArrowLeft: 'left', a: 'left', A: 'left',
    ArrowRight: 'right', d: 'right', D: 'right',
  };

  document.addEventListener('keydown', (e) => {
    const dir = KEY_MAP[e.key];
    if (dir) {
      e.preventDefault();
      move(dir);
    }
  });

  document.querySelectorAll('.touch-controls [data-dir]').forEach((btn) => {
    btn.addEventListener('click', () => move(btn.dataset.dir));
  });

  // basic swipe support
  let touchStartX = 0, touchStartY = 0;
  boardEl.addEventListener('touchstart', (e) => {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  });
  boardEl.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) > Math.abs(dy)) {
      move(dx > 0 ? 'right' : 'left');
    } else {
      move(dy > 0 ? 'down' : 'up');
    }
  });

  startBtn.addEventListener('click', () => {
    overlay.style.display = 'none';
    resetState();
  });

  bestEl.textContent = String(getHighScore(HIGH_SCORE_KEY));
  resetState();
})();
