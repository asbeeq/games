(function () {
  const HIGH_SCORE_KEY = 'tetris';
  const COLS = 10, ROWS = 20, CELL = 24;

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('score');
  const linesEl = document.getElementById('lines');
  const bestEl = document.getElementById('best');
  const overlay = document.getElementById('overlay');
  const startBtn = document.getElementById('startBtn');

  const SHAPES = {
    I: { color: '#00ffe0', cells: [[0,1],[1,1],[2,1],[3,1]] },
    O: { color: '#ffe14d', cells: [[1,0],[2,0],[1,1],[2,1]] },
    T: { color: '#ff2e97', cells: [[1,0],[0,1],[1,1],[2,1]] },
    S: { color: '#7dff4d', cells: [[1,0],[2,0],[0,1],[1,1]] },
    Z: { color: '#ff6a3d', cells: [[0,0],[1,0],[1,1],[2,1]] },
    J: { color: '#4dc4ff', cells: [[0,0],[0,1],[1,1],[2,1]] },
    L: { color: '#ffa64d', cells: [[2,0],[0,1],[1,1],[2,1]] },
  };
  const KEYS = Object.keys(SHAPES);

  let board, current, score, lines, running, dropTimer, dropInterval, lastTime, rafId;

  function emptyBoard() {
    return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  }

  function spawnPiece() {
    const key = KEYS[Math.floor(Math.random() * KEYS.length)];
    const shape = SHAPES[key];
    return {
      cells: shape.cells.map(([x, y]) => ({ x, y })),
      color: shape.color,
      x: 3,
      y: 0,
    };
  }

  function resetState() {
    board = emptyBoard();
    current = spawnPiece();
    score = 0;
    lines = 0;
    dropInterval = 700;
    dropTimer = 0;
    lastTime = performance.now();
    updateHud();
  }

  function updateHud() {
    scoreEl.textContent = String(score);
    linesEl.textContent = String(lines);
    bestEl.textContent = String(getHighScore(HIGH_SCORE_KEY));
  }

  function collides(cells, offX, offY) {
    return cells.some(({ x, y }) => {
      const nx = x + offX, ny = y + offY;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny < 0) return false;
      return board[ny][nx] !== null;
    });
  }

  function rotate(piece) {
    // rotate around approximate center (1,1) of the 4x4 box
    const rotated = piece.cells.map(({ x, y }) => ({ x: 1 - (y - 1), y: 1 + (x - 1) }));
    return rotated;
  }

  function tryRotate() {
    const rotated = rotate(current);
    if (!collides(rotated, current.x, current.y)) {
      current.cells = rotated;
    }
  }

  function lockPiece() {
    current.cells.forEach(({ x, y }) => {
      const bx = current.x + x, by = current.y + y;
      if (by >= 0) board[by][bx] = current.color;
    });
    clearLines();
    current = spawnPiece();
    if (collides(current.cells, current.x, current.y)) {
      endGame();
    }
  }

  function clearLines() {
    let cleared = 0;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (board[r].every((cell) => cell !== null)) {
        board.splice(r, 1);
        board.unshift(Array(COLS).fill(null));
        cleared++;
        r++;
      }
    }
    if (cleared > 0) {
      const points = [0, 100, 300, 500, 800][cleared] || 1000;
      score += points;
      lines += cleared;
      dropInterval = Math.max(120, 700 - lines * 15);
      updateHud();
    }
  }

  function moveCurrent(dx, dy) {
    if (!collides(current.cells, current.x + dx, current.y + dy)) {
      current.x += dx;
      current.y += dy;
      return true;
    }
    return false;
  }

  function hardDrop() {
    while (moveCurrent(0, 1)) { score += 1; }
    lockPiece();
    updateHud();
  }

  function draw() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (board[r][c]) {
          ctx.fillStyle = board[r][c];
          ctx.fillRect(c * CELL + 1, r * CELL + 1, CELL - 2, CELL - 2);
        }
      }
    }

    ctx.fillStyle = current.color;
    current.cells.forEach(({ x, y }) => {
      const by = current.y + y;
      if (by >= 0) {
        ctx.fillRect((current.x + x) * CELL + 1, by * CELL + 1, CELL - 2, CELL - 2);
      }
    });
  }

  function loop(now) {
    if (!running) return;
    const dt = now - lastTime;
    lastTime = now;
    dropTimer += dt;
    if (dropTimer > dropInterval) {
      dropTimer = 0;
      if (!moveCurrent(0, 1)) lockPiece();
    }
    draw();
    rafId = requestAnimationFrame(loop);
  }

  function endGame() {
    running = false;
    cancelAnimationFrame(rafId);
    const isNewBest = setHighScore(HIGH_SCORE_KEY, score);
    updateHud();
    overlay.innerHTML = `
      <h2>ИГРА ОКОНЧЕНА</h2>
      <p class="controls-hint">Счёт: ${score}, линий: ${lines}${isNewBest ? '<br />🏆 Новый рекорд!' : ''}</p>
      <button class="btn" id="startBtn">Играть снова</button>
    `;
    overlay.style.display = 'flex';
    document.getElementById('startBtn').addEventListener('click', startGame);
  }

  function startGame() {
    resetState();
    running = true;
    overlay.style.display = 'none';
    draw();
    cancelAnimationFrame(rafId);
    lastTime = performance.now();
    rafId = requestAnimationFrame(loop);
  }

  document.addEventListener('keydown', (e) => {
    if (!running) return;
    if (e.key === 'ArrowLeft') { moveCurrent(-1, 0); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { moveCurrent(1, 0); e.preventDefault(); }
    else if (e.key === 'ArrowDown') { moveCurrent(0, 1); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { tryRotate(); e.preventDefault(); }
    else if (e.key === ' ') { hardDrop(); e.preventDefault(); }
  });

  document.querySelectorAll('.touch-controls [data-act]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!running) return;
      const act = btn.dataset.act;
      if (act === 'left') moveCurrent(-1, 0);
      else if (act === 'right') moveCurrent(1, 0);
      else if (act === 'down') moveCurrent(0, 1);
      else if (act === 'rotate') tryRotate();
    });
  });

  startBtn.addEventListener('click', startGame);
  bestEl.textContent = String(getHighScore(HIGH_SCORE_KEY));
  board = emptyBoard();
  current = spawnPiece();
  draw();
})();
