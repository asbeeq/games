(function () {
  const HIGH_SCORE_KEY = 'pong';
  const W = 480, H = 360;
  const PADDLE_W = 10, PADDLE_H = 70;
  const WIN_SCORE = 5;

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const scorePEl = document.getElementById('scoreP');
  const scoreCEl = document.getElementById('scoreC');
  const bestEl = document.getElementById('best');
  const overlay = document.getElementById('overlay');
  const startBtn = document.getElementById('startBtn');

  let playerY, compY, ball, scoreP, scoreC, running, rafId;

  function resetState() {
    playerY = H / 2 - PADDLE_H / 2;
    compY = H / 2 - PADDLE_H / 2;
    scoreP = 0;
    scoreC = 0;
    resetBall(1);
    updateScore();
  }

  function resetBall(dir) {
    ball = {
      x: W / 2,
      y: H / 2,
      vx: 4 * dir,
      vy: (Math.random() * 4 - 2) || 2,
    };
  }

  function updateScore() {
    scorePEl.textContent = String(scoreP);
    scoreCEl.textContent = String(scoreC);
    bestEl.textContent = String(getHighScore(HIGH_SCORE_KEY));
  }

  function draw() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = '#2a2a4a';
    ctx.setLineDash([6, 10]);
    ctx.beginPath();
    ctx.moveTo(W / 2, 0);
    ctx.lineTo(W / 2, H);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#00ffe0';
    ctx.fillRect(10, playerY, PADDLE_W, PADDLE_H);
    ctx.fillStyle = '#ff2e97';
    ctx.fillRect(W - 20, compY, PADDLE_W, PADDLE_H);

    ctx.fillStyle = '#ffe14d';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  function step() {
    ball.x += ball.vx;
    ball.y += ball.vy;

    if (ball.y < 6 || ball.y > H - 6) ball.vy *= -1;

    // player paddle collision
    if (
      ball.x - 6 < 10 + PADDLE_W &&
      ball.x - 6 > 10 &&
      ball.y > playerY &&
      ball.y < playerY + PADDLE_H
    ) {
      ball.vx = Math.abs(ball.vx) * 1.05;
      const relative = (ball.y - (playerY + PADDLE_H / 2)) / (PADDLE_H / 2);
      ball.vy = relative * 5;
    }

    // computer paddle collision
    if (
      ball.x + 6 > W - 20 &&
      ball.x + 6 < W - 20 + PADDLE_W &&
      ball.y > compY &&
      ball.y < compY + PADDLE_H
    ) {
      ball.vx = -Math.abs(ball.vx) * 1.05;
      const relative = (ball.y - (compY + PADDLE_H / 2)) / (PADDLE_H / 2);
      ball.vy = relative * 5;
    }

    // simple AI tracking
    const compCenter = compY + PADDLE_H / 2;
    if (compCenter < ball.y - 10) compY += 3.5;
    else if (compCenter > ball.y + 10) compY -= 3.5;
    compY = Math.max(0, Math.min(H - PADDLE_H, compY));

    if (ball.x < 0) {
      scoreC++;
      updateScore();
      checkWin() || resetBall(1);
    } else if (ball.x > W) {
      scoreP++;
      updateScore();
      checkWin() || resetBall(-1);
    }

    draw();
    if (running) rafId = requestAnimationFrame(step);
  }

  function checkWin() {
    if (scoreP >= WIN_SCORE || scoreC >= WIN_SCORE) {
      endGame();
      return true;
    }
    return false;
  }

  function endGame() {
    running = false;
    cancelAnimationFrame(rafId);
    const won = scoreP > scoreC;
    const isNewBest = won ? setHighScore(HIGH_SCORE_KEY, scoreP) : false;
    updateScore();
    overlay.innerHTML = `
      <h2>${won ? 'ПОБЕДА!' : 'ПОРАЖЕНИЕ'}</h2>
      <p class="controls-hint">Счёт: ${scoreP} : ${scoreC}${isNewBest ? '<br />🏆 Новый рекорд!' : ''}</p>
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

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleY = H / rect.height;
    const y = (e.clientY - rect.top) * scaleY;
    playerY = Math.max(0, Math.min(H - PADDLE_H, y - PADDLE_H / 2));
  });

  const keys = {};
  document.addEventListener('keydown', (e) => { keys[e.key] = true; });
  document.addEventListener('keyup', (e) => { keys[e.key] = false; });
  setInterval(() => {
    if (!running) return;
    if (keys['ArrowUp']) playerY = Math.max(0, playerY - 6);
    if (keys['ArrowDown']) playerY = Math.min(H - PADDLE_H, playerY + 6);
  }, 16);

  startBtn.addEventListener('click', startGame);
  bestEl.textContent = String(getHighScore(HIGH_SCORE_KEY));
  resetState();
  draw();
})();
