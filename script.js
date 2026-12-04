const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const overlay = document.getElementById('overlay');
const startBtn = document.getElementById('startBtn');
const scoreEl = document.getElementById('score');
const highScoreEl = document.getElementById('highScore');
const titleEl = document.getElementById('title');
const instructionsEl = document.getElementById('instructions');

// Ajusta resolução interna do canvas
function resizeCanvas() {
  canvas.width = canvas.parentElement.clientWidth;
  canvas.height = canvas.parentElement.clientHeight;
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// Variáveis do jogo
let gameRunning = false;
let score = 0;
let highScore = localStorage.getItem('meteoroRecorde') || 0;
highScoreEl.textContent = highScore;

const player = {
  width: 40,
  height: 40,
  x: 0,
  y: 0,
  speed: 6,
  dx: 0
};

let obstacles = [];
let particles = [];
let spawnTimer = 0;
let difficulty = 1;

// Controles de Teclado
document.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') player.dx = -player.speed;
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') player.dx = player.speed;
});

document.addEventListener('keyup', (e) => {
  if (
    e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A' ||
    e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D'
  ) {
    player.dx = 0;
  }
});

// Controles de Toque (Celular)
canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  const touchX = e.touches[0].clientX;
  const screenMiddle = window.innerWidth / 2;
  player.dx = touchX < screenMiddle ? -player.speed : player.speed;
}, { passive: false });

canvas.addEventListener('touchend', () => {
  player.dx = 0;
});

function resetGame() {
  player.x = canvas.width / 2 - player.width / 2;
  player.y = canvas.height - player.height - 20;
  player.dx = 0;
  obstacles = [];
  particles = [];
  score = 0;
  difficulty = 1;
  spawnTimer = 0;
  scoreEl.textContent = score;
}

function spawnObstacle() {
  const size = Math.random() * 25 + 20;
  const x = Math.random() * (canvas.width - size);
  const speed = (Math.random() * 2.5 + 3) * difficulty;
  obstacles.push({ x, y: -size, size, speed });
}

function createExplosion(x, y, color) {
  for (let i = 0; i < 20; i++) {
    particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 8,
      vy: (Math.random() - 0.5) * 8,
      alpha: 1,
      color
    });
  }
}

function update() {
  if (!gameRunning) return;

  // Move jogador
  player.x += player.dx;
  if (player.x < 0) player.x = 0;
  if (player.x + player.width > canvas.width) player.x = canvas.width - player.width;

  // Gera meteoros
  spawnTimer++;
  const spawnRate = Math.max(18, Math.floor(45 - difficulty * 4));
  if (spawnTimer >= spawnRate) {
    spawnObstacle();
    spawnTimer = 0;
  }

  // Atualiza meteoros
  for (let i = obstacles.length - 1; i >= 0; i--) {
    const obs = obstacles[i];
    obs.y += obs.speed;

    // Colisão
    const margin = 5;
    if (
      player.x + margin < obs.x + obs.size - margin &&
      player.x + player.width - margin > obs.x + margin &&
      player.y + margin < obs.y + obs.size - margin &&
      player.y + player.height - margin > obs.y + margin
    ) {
      gameOver();
      return;
    }

    // Saiu da tela (ganha ponto)
    if (obs.y > canvas.height) {
      obstacles.splice(i, 1);
      score++;
      scoreEl.textContent = score;
      if (score % 10 === 0) difficulty += 0.15;
    }
  }

  // Atualiza partículas
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.alpha -= 0.03;
    if (p.alpha <= 0) particles.splice(i, 1);
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Desenha jogador
  if (gameRunning) {
    ctx.fillStyle = '#58a6ff';
    ctx.shadowColor = '#58a6ff';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(player.x + player.width / 2, player.y);
    ctx.lineTo(player.x + player.width, player.y + player.height);
    ctx.lineTo(player.x, player.y + player.height);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // Desenha meteoros
  ctx.fillStyle = '#ff7b72';
  ctx.shadowColor = '#ff7b72';
  ctx.shadowBlur = 10;
  for (const obs of obstacles) {
    ctx.beginPath();
    ctx.arc(obs.x + obs.size / 2, obs.y + obs.size / 2, obs.size / 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;

  // Desenha partículas
  for (const p of particles) {
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, 4, 4);
  }
  ctx.globalAlpha = 1;
}

function gameLoop() {
  update();
  draw();
  requestAnimationFrame(gameLoop);
}

function gameOver() {
  gameRunning = false;
  createExplosion(player.x + player.width / 2, player.y + player.height / 2, '#58a6ff');

  if (score > highScore) {
    highScore = score;
    localStorage.setItem('meteoroRecorde', highScore);
    highScoreEl.textContent = highScore;
  }

  titleEl.textContent = 'FIM DE JOGO!';
  instructionsEl.innerHTML = `Você fez <b>${score}</b> pontos.<br>Tente bater seu recorde!`;
  startBtn.textContent = 'JOGAR DE NOVO';
  overlay.style.display = 'flex';
}

startBtn.addEventListener('click', () => {
  resetGame();
  overlay.style.display = 'none';
  gameRunning = true;
});

// Inicia loop visual
gameLoop();