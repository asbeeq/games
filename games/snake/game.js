(function () {
  const HIGH_SCORE_KEY = 'snake';
  const GRID = 20;
  const CELLS = 20; // 400 / 20
  const SPEEDS = { slow: 160, normal: 110, fast: 70 };

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('score');
  const bestEl = document.getElementById('best');
  const overlay = document.getElementById('overlay');

  let snake, dir, nextDir, food, score, running, paused, loopId;
  let selectedSpeed = 'normal';

  overlay.addEventListener('click', (e) => {
    const speedBtn = e.target.closest('.speed-btn');
    if (speedBtn) {
      selectedSpeed = speedBtn.dataset.speed;
      overlay.querySelectorAll('.speed-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.speed === selectedSpeed);
      });
      return;
    }
    if (e.target.closest('#startBtn')) startGame();
  });

  function resetState() {
    snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
    dir = { x: 1, y: 0 };
    nextDir = dir;
    score = 0;
    paused = false;
    placeFood();
    updateScore();
  }

  function placeFood() {
    while (true) {
      const candidate = {
        x: Math.floor(Math.random() * CELLS),
        y: Math.floor(Math.random() * CELLS),
      };
      if (!snake.some((s) => s.x === candidate.x && s.y === candidate.y)) {
        food = candidate;
        return;
      }
    }
  }

  function updateScore() {
    scoreEl.textContent = String(score);
    bestEl.textContent = String(getHighScore(HIGH_SCORE_KEY));
  }

  function draw() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#ff2e97';
    ctx.shadowColor = '#ff2e97';
    ctx.shadowBlur = 8;
    ctx.fillRect(food.x * GRID + 2, food.y * GRID + 2, GRID - 4, GRID - 4);
    ctx.shadowBlur = 0;

    snake.forEach((seg, i) => {
      ctx.fillStyle = i === 0 ? '#00ffe0' : '#00b8a3';
      ctx.fillRect(seg.x * GRID + 1, seg.y * GRID + 1, GRID - 2, GRID - 2);
    });
  }

  function tick() {
    if (paused) return;
    dir = nextDir;
    const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };

    const hitWall = head.x < 0 || head.y < 0 || head.x >= CELLS || head.y >= CELLS;
    const hitSelf = snake.some((s) => s.x === head.x && s.y === head.y);
    if (hitWall || hitSelf) {
      gameOver();
      return;
    }

    snake.unshift(head);
    if (head.x === food.x && head.y === food.y) {
      score += 10;
      updateScore();
      placeFood();
    } else {
      snake.pop();
    }

    draw();
  }

  function speedSelectorHTML() {
    const labels = { slow: 'Медленно', normal: 'Нормально', fast: 'Быстро' };
    return `
      <div class="speed-select">
        ${Object.keys(SPEEDS).map((key) => `
          <button class="speed-btn${key === selectedSpeed ? ' active' : ''}" data-speed="${key}">${labels[key]}</button>
        `).join('')}
      </div>
    `;
  }

  function gameOver() {
    running = false;
    clearInterval(loopId);
    const isNewBest = setHighScore(HIGH_SCORE_KEY, score);
    updateScore();
    overlay.innerHTML = `
      <h2>ИГРА ОКОНЧЕНА</h2>
      <p class="controls-hint">Счёт: ${score}${isNewBest ? '<br />🏆 Новый рекорд!' : ''}</p>
      ${speedSelectorHTML()}
      <button class="btn" id="startBtn">Играть снова</button>
    `;
    overlay.style.display = 'flex';
  }

  function startGame() {
    resetState();
    running = true;
    overlay.style.display = 'none';
    draw();
    clearInterval(loopId);
    loopId = setInterval(tick, SPEEDS[selectedSpeed]);
  }

  function setDirection(x, y) {
    // prevent reversing directly into itself
    if (snake.length > 1 && dir.x === -x && dir.y === -y) return;
    nextDir = { x, y };
  }

  const KEY_MAP = {
    ArrowUp: [0, -1], w: [0, -1], W: [0, -1],
    ArrowDown: [0, 1], s: [0, 1], S: [0, 1],
    ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0],
    ArrowRight: [1, 0], d: [1, 0], D: [1, 0],
  };

  document.addEventListener('keydown', (e) => {
    if (e.key === ' ') {
      if (running) paused = !paused;
      e.preventDefault();
      return;
    }
    const mapped = KEY_MAP[e.key];
    if (mapped) {
      setDirection(mapped[0], mapped[1]);
      e.preventDefault();
    }
  });

  document.querySelectorAll('.touch-controls [data-dir]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const map = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
      const [x, y] = map[btn.dataset.dir];
      setDirection(x, y);
    });
  });

  bestEl.textContent = String(getHighScore(HIGH_SCORE_KEY));
})();
