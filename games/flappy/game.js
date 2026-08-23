(function () {
  const HIGH_SCORE_KEY = 'flappy';
  const W = 360, H = 480;
  const GRAVITY = 0.45;
  const FLAP = -7.5;
  const PIPE_W = 56;
  const PIPE_GAP = 140;
  const PIPE_SPEED = 2.4;
  const PIPE_INTERVAL = 95; // frames

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('score');
  const bestEl = document.getElementById('best');
  const overlay = document.getElementById('overlay');
  const startBtn = document.getElementById('startBtn');

  let bird, pipes, score, running, frame, rafId;

  function resetState() {
    bird = { x: 70, y: H / 2, vy: 0 };
    pipes = [];
    score = 0;
    frame = 0;
    updateScore();
  }

  function updateScore() {
    scoreEl.textContent = String(score);
    bestEl.textContent = String(getHighScore(HIGH_SCORE_KEY));
  }

  function spawnPipe() {
    const margin = 50;
    const gapY = margin + Math.random() * (H - margin * 2 - PIPE_GAP);
    pipes.push({ x: W, gapY, passed: false });
  }

  function draw() {
    ctx.fillStyle = '#0a1a2a';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#1c9e5e';
    pipes.forEach((p) => {
      ctx.fillRect(p.x, 0, PIPE_W, p.gapY);
      ctx.fillRect(p.x, p.gapY + PIPE_GAP, PIPE_W, H - p.gapY - PIPE_GAP);
    });

    ctx.save();
    ctx.translate(bird.x, bird.y);
    ctx.rotate(Math.max(-0.5, Math.min(0.9, bird.vy / 10)));
    ctx.fillStyle = '#ffe14d';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(5, -3, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function step() {
    frame++;
    bird.vy += GRAVITY;
    bird.y += bird.vy;

    if (frame % PIPE_INTERVAL === 0) spawnPipe();

    pipes.forEach((p) => { p.x -= PIPE_SPEED; });
    pipes = pipes.filter((p) => p.x > -PIPE_W);

    for (const p of pipes) {
      if (!p.passed && p.x + PIPE_W < bird.x) {
        p.passed = true;
        score++;
        updateScore();
      }
      const inX = bird.x + 12 > p.x && bird.x - 12 < p.x + PIPE_W;
      const hitGap = bird.y - 12 < p.gapY || bird.y + 12 > p.gapY + PIPE_GAP;
      if (inX && hitGap) {
        endGame();
        return;
      }
    }

    if (bird.y > H - 12 || bird.y < 12) {
      endGame();
      return;
    }

    draw();
    if (running) rafId = requestAnimationFrame(step);
  }

  function endGame() {
    running = false;
    cancelAnimationFrame(rafId);
    const isNewBest = setHighScore(HIGH_SCORE_KEY, score);
    updateScore();
    overlay.innerHTML = `
      <h2>ИГРА ОКОНЧЕНА</h2>
      <p class="controls-hint">Счёт: ${score}${isNewBest ? '<br />🏆 Новый рекорд!' : ''}</p>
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
    rafId = requestAnimationFrame(step);
  }

  function flap() {
    if (!running) return;
    bird.vy = FLAP;
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === ' ') {
      e.preventDefault();
      flap();
    }
  });
  canvas.addEventListener('mousedown', flap);
  canvas.addEventListener('touchstart', (e) => { e.preventDefault(); flap(); });

  startBtn.addEventListener('click', startGame);
  bestEl.textContent = String(getHighScore(HIGH_SCORE_KEY));
  resetState();
  draw();
})();
