(function () {
  const HIGH_SCORE_KEY = 'invaders';
  const W = 480, H = 420;
  const PLAYER_W = 30, PLAYER_H = 14;
  const ENEMY_ROWS = 4, ENEMY_COLS = 8;
  const ENEMY_W = 28, ENEMY_H = 18, ENEMY_GAP_X = 12, ENEMY_GAP_Y = 14;
  const ENEMY_TOP = 40, ENEMY_LEFT = 20;

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('score');
  const livesEl = document.getElementById('lives');
  const bestEl = document.getElementById('best');
  const overlay = document.getElementById('overlay');
  const startBtn = document.getElementById('startBtn');

  let player, enemies, bullets, enemyBullets, score, lives, running, rafId;
  let enemyDir, enemySpeed, enemyMoveTimer, frame;

  function resetState() {
    player = { x: W / 2 - PLAYER_W / 2, y: H - 30 };
    enemies = [];
    for (let r = 0; r < ENEMY_ROWS; r++) {
      for (let c = 0; c < ENEMY_COLS; c++) {
        enemies.push({
          x: ENEMY_LEFT + c * (ENEMY_W + ENEMY_GAP_X),
          y: ENEMY_TOP + r * (ENEMY_H + ENEMY_GAP_Y),
          alive: true,
        });
      }
    }
    bullets = [];
    enemyBullets = [];
    score = 0;
    lives = 3;
    enemyDir = 1;
    enemySpeed = 8;
    enemyMoveTimer = 0;
    frame = 0;
    updateHud();
  }

  function updateHud() {
    scoreEl.textContent = String(score);
    livesEl.textContent = String(lives);
    bestEl.textContent = String(getHighScore(HIGH_SCORE_KEY));
  }

  function draw() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#00ffe0';
    ctx.fillRect(player.x, player.y, PLAYER_W, PLAYER_H);

    ctx.fillStyle = '#ff2e97';
    enemies.forEach((en) => {
      if (en.alive) ctx.fillRect(en.x, en.y, ENEMY_W, ENEMY_H);
    });

    ctx.fillStyle = '#ffe14d';
    bullets.forEach((b) => ctx.fillRect(b.x - 2, b.y, 4, 10));

    ctx.fillStyle = '#4dc4ff';
    enemyBullets.forEach((b) => ctx.fillRect(b.x - 2, b.y, 4, 10));
  }

  function step() {
    frame++;

    bullets.forEach((b) => { b.y -= 6; });
    bullets = bullets.filter((b) => b.y > -10);

    enemyBullets.forEach((b) => { b.y += 4; });
    enemyBullets = enemyBullets.filter((b) => b.y < H + 10);

    enemyMoveTimer++;
    if (enemyMoveTimer >= enemySpeed) {
      enemyMoveTimer = 0;
      const aliveEnemies = enemies.filter((e) => e.alive);
      const rightMost = Math.max(...aliveEnemies.map((e) => e.x + ENEMY_W), 0);
      const leftMost = Math.min(...aliveEnemies.map((e) => e.x), W);
      let dropRow = false;
      if ((rightMost >= W - 4 && enemyDir > 0) || (leftMost <= 4 && enemyDir < 0)) {
        enemyDir *= -1;
        dropRow = true;
      }
      enemies.forEach((en) => {
        if (!en.alive) return;
        if (dropRow) en.y += 14;
        else en.x += enemyDir * 8;
      });
    }

    if (frame % 70 === 0) {
      const aliveEnemies = enemies.filter((e) => e.alive);
      if (aliveEnemies.length) {
        const shooter = aliveEnemies[Math.floor(Math.random() * aliveEnemies.length)];
        enemyBullets.push({ x: shooter.x + ENEMY_W / 2, y: shooter.y + ENEMY_H });
      }
    }

    for (const b of bullets) {
      for (const en of enemies) {
        if (!en.alive) continue;
        if (b.x > en.x && b.x < en.x + ENEMY_W && b.y > en.y && b.y < en.y + ENEMY_H) {
          en.alive = false;
          b.hit = true;
          score += 20;
          updateHud();
        }
      }
    }
    bullets = bullets.filter((b) => !b.hit);

    for (const b of enemyBullets) {
      if (b.x > player.x && b.x < player.x + PLAYER_W && b.y > player.y && b.y < player.y + PLAYER_H) {
        b.hit = true;
        lives--;
        updateHud();
        if (lives <= 0) {
          endGame(false);
          return;
        }
      }
    }
    enemyBullets = enemyBullets.filter((b) => !b.hit);

    if (enemies.some((en) => en.alive && en.y + ENEMY_H >= player.y)) {
      endGame(false);
      return;
    }

    if (enemies.every((en) => !en.alive)) {
      endGame(true);
      return;
    }

    draw();
    if (running) rafId = requestAnimationFrame(step);
  }

  function endGame(won) {
    running = false;
    cancelAnimationFrame(rafId);
    const isNewBest = setHighScore(HIGH_SCORE_KEY, score);
    updateHud();
    overlay.innerHTML = `
      <h2>${won ? 'ПОБЕДА!' : 'ИГРА ОКОНЧЕНА'}</h2>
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

  function fire() {
    if (!running) return;
    if (bullets.length >= 3) return;
    bullets.push({ x: player.x + PLAYER_W / 2, y: player.y });
  }

  const keys = {};
  document.addEventListener('keydown', (e) => {
    keys[e.key] = true;
    if (e.key === ' ') {
      e.preventDefault();
      fire();
    }
  });
  document.addEventListener('keyup', (e) => { keys[e.key] = false; });
  setInterval(() => {
    if (!running) return;
    if (keys['ArrowLeft']) player.x = Math.max(0, player.x - 6);
    if (keys['ArrowRight']) player.x = Math.min(W - PLAYER_W, player.x + 6);
  }, 16);

  document.querySelectorAll('.touch-controls [data-act]').forEach((btn) => {
    const act = btn.dataset.act;
    if (act === 'fire') {
      btn.addEventListener('click', fire);
    } else {
      let holding = false;
      const move = () => {
        if (!holding || !running) return;
        player.x = act === 'left'
          ? Math.max(0, player.x - 6)
          : Math.min(W - PLAYER_W, player.x + 6);
        requestAnimationFrame(move);
      };
      btn.addEventListener('touchstart', (e) => { e.preventDefault(); holding = true; move(); });
      btn.addEventListener('touchend', () => { holding = false; });
      btn.addEventListener('mousedown', () => { holding = true; move(); });
      btn.addEventListener('mouseup', () => { holding = false; });
    }
  });

  startBtn.addEventListener('click', startGame);
  bestEl.textContent = String(getHighScore(HIGH_SCORE_KEY));
  resetState();
  draw();
})();
