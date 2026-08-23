(function () {
  const HIGH_SCORE_KEY = 'breakout';
  const W = 480, H = 360;
  const PADDLE_W = 80, PADDLE_H = 12;
  const BALL_R = 6;
  const ROWS = 5, COLS = 8;
  const BRICK_W = 52, BRICK_H = 18, BRICK_GAP = 4, BRICK_TOP = 40, BRICK_LEFT = 16;
  const COLORS = ['#ff2e97', '#ffe14d', '#00ffe0', '#7dff4d', '#4dc4ff'];
  const SPEEDS = { slow: 0.7, normal: 1, fast: 1.5 };

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('score');
  const livesEl = document.getElementById('lives');
  const bestEl = document.getElementById('best');
  const overlay = document.getElementById('overlay');

  let paddleX, ball, bricks, score, lives, running, rafId;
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
    paddleX = W / 2 - PADDLE_W / 2;
    score = 0;
    lives = 3;
    resetBall();
    buildBricks();
    updateHud();
  }

  function resetBall() {
    const mult = SPEEDS[selectedSpeed];
    ball = { x: W / 2, y: H - 40, vx: 3 * mult, vy: -3.5 * mult };
  }

  function buildBricks() {
    bricks = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        bricks.push({
          x: BRICK_LEFT + c * (BRICK_W + BRICK_GAP),
          y: BRICK_TOP + r * (BRICK_H + BRICK_GAP),
          alive: true,
          color: COLORS[r % COLORS.length],
        });
      }
    }
  }

  function updateHud() {
    scoreEl.textContent = String(score);
    livesEl.textContent = String(lives);
    bestEl.textContent = String(getHighScore(HIGH_SCORE_KEY));
  }

  function draw() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);

    bricks.forEach((b) => {
      if (!b.alive) return;
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x, b.y, BRICK_W, BRICK_H);
    });

    ctx.fillStyle = '#00ffe0';
    ctx.fillRect(paddleX, H - 16, PADDLE_W, PADDLE_H);

    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
    ctx.fill();
  }

  function step() {
    ball.x += ball.vx;
    ball.y += ball.vy;

    if (ball.x < BALL_R || ball.x > W - BALL_R) ball.vx *= -1;
    if (ball.y < BALL_R) ball.vy *= -1;

    if (
      ball.y + BALL_R > H - 16 &&
      ball.y + BALL_R < H - 16 + PADDLE_H + 6 &&
      ball.x > paddleX &&
      ball.x < paddleX + PADDLE_W &&
      ball.vy > 0
    ) {
      const relative = (ball.x - (paddleX + PADDLE_W / 2)) / (PADDLE_W / 2);
      ball.vx = relative * 4.5 * SPEEDS[selectedSpeed];
      ball.vy = -Math.abs(ball.vy);
    }

    if (ball.y > H) {
      lives--;
      updateHud();
      if (lives <= 0) {
        endGame(false);
        return;
      }
      resetBall();
    }

    for (const b of bricks) {
      if (!b.alive) continue;
      if (
        ball.x + BALL_R > b.x &&
        ball.x - BALL_R < b.x + BRICK_W &&
        ball.y + BALL_R > b.y &&
        ball.y - BALL_R < b.y + BRICK_H
      ) {
        b.alive = false;
        ball.vy *= -1;
        score += 10;
        updateHud();
        break;
      }
    }

    if (bricks.every((b) => !b.alive)) {
      endGame(true);
      return;
    }

    draw();
    if (running) rafId = requestAnimationFrame(step);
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

  function endGame(won) {
    running = false;
    cancelAnimationFrame(rafId);
    const isNewBest = setHighScore(HIGH_SCORE_KEY, score);
    updateHud();
    overlay.innerHTML = `
      <h2>${won ? 'ПОБЕДА!' : 'ИГРА ОКОНЧЕНА'}</h2>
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
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(step);
  }

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = W / rect.width;
    const x = (e.clientX - rect.left) * scaleX;
    paddleX = Math.max(0, Math.min(W - PADDLE_W, x - PADDLE_W / 2));
  });

  const keys = {};
  document.addEventListener('keydown', (e) => { keys[e.key] = true; });
  document.addEventListener('keyup', (e) => { keys[e.key] = false; });

  document.querySelectorAll('.touch-controls-row [data-dir]').forEach((btn) => {
    const dir = btn.dataset.dir;
    const key = dir === 'left' ? 'ArrowLeft' : 'ArrowRight';
    const press = (e) => { e.preventDefault(); keys[key] = true; };
    const release = () => { keys[key] = false; };
    btn.addEventListener('touchstart', press);
    btn.addEventListener('touchend', release);
    btn.addEventListener('mousedown', press);
    btn.addEventListener('mouseup', release);
    btn.addEventListener('mouseleave', release);
  });

  setInterval(() => {
    if (!running) return;
    if (keys['ArrowLeft']) paddleX = Math.max(0, paddleX - 7);
    if (keys['ArrowRight']) paddleX = Math.min(W - PADDLE_W, paddleX + 7);
  }, 16);

  bestEl.textContent = String(getHighScore(HIGH_SCORE_KEY));
  paddleX = W / 2 - PADDLE_W / 2;
  resetBall();
  buildBricks();
  draw();
})();
