// Configuração da Cena 3D, Câmera e Renderizador
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0c10);
scene.fog = new THREE.Fog(0x0b0c10, 15, 65); // Neblina no horizonte

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 4.5, 7);
camera.lookAt(0, 1, -5);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// Iluminação
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
dirLight.position.set(5, 15, 10);
scene.add(dirLight);

// Chão e Trilhos (3 pistas)
const groundGeo = new THREE.PlaneGeometry(12, 200);
const groundMat = new THREE.MeshStandardMaterial({ color: 0x1f2833 });
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
ground.position.z = -80;
scene.add(ground);

// Linhas divisórias das pistas
const lanePositions = [-2.5, 0, 2.5];
[-1.25, 1.25].forEach(xPos => {
  const lineGeo = new THREE.PlaneGeometry(0.15, 200);
  const lineMat = new THREE.MeshBasicMaterial({ color: 0x45a29e });
  const line = new THREE.Mesh(lineGeo, lineMat);
  line.rotation.x = -Math.PI / 2;
  line.position.set(xPos, 0.01, -80);
  scene.add(line);
});

// Jogador
const playerGeo = new THREE.BoxGeometry(1, 1.6, 1);
const playerMat = new THREE.MeshStandardMaterial({ color: 0x66fcf1 });
const player = new THREE.Mesh(playerGeo, playerMat);
player.position.set(0, 0.8, 0);
scene.add(player);

// Variáveis de Estado
let gameRunning = false;
let currentLane = 1; // 0 = esquerda, 1 = meio, 2 = direita
let velocityY = 0;
let isJumping = false;
const gravity = -0.025;
let speed = 0.4;
let score = 0;
let coins = 0;

let obstacles = [];
let coinItems = [];
let spawnTimer = 0;

// Elementos de Interface
const overlay = document.getElementById('overlay');
const startBtn = document.getElementById('startBtn');
const scoreEl = document.getElementById('score');
const coinsEl = document.getElementById('coins');
const titleEl = document.getElementById('title');
const instructionsEl = document.getElementById('instructions');

// Controles
function moveLeft() {
  if (currentLane > 0) currentLane--;
}

function moveRight() {
  if (currentLane < 2) currentLane++;
}

function jump() {
  if (!isJumping && gameRunning) {
    velocityY = 0.42;
    isJumping = true;
  }
}

document.addEventListener('keydown', (e) => {
  if (!gameRunning) return;
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') moveLeft();
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') moveRight();
  if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') jump();
});

// Controles Touch (Deslizar o dedo no celular)
let touchStartX = 0;
let touchStartY = 0;

document.addEventListener('touchstart', (e) => {
  touchStartX = e.touches[0].clientX;
  touchStartY = e.touches[0].clientY;
});

document.addEventListener('touchend', (e) => {
  if (!gameRunning) return;
  const dx = e.changedTouches[0].clientX - touchStartX;
  const dy = e.changedTouches[0].clientY - touchStartY;

  if (Math.abs(dx) > Math.abs(dy)) {
    if (dx > 30) moveRight();
    else if (dx < -30) moveLeft();
  } else {
    if (dy < -30) jump();
  }
});

// Criar Obstáculos (Trens/Barreiras) e Moedas
function spawnRow() {
  const safeLane = Math.floor(Math.random() * 3);

  for (let i = 0; i < 3; i++) {
    if (i === safeLane) {
      // Chance de colocar moeda na pista livre
      if (Math.random() > 0.3) {
        const coinGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.15, 16);
        const coinMat = new THREE.MeshStandardMaterial({ color: 0xffd700, emissive: 0xaa7700 });
        const coin = new THREE.Mesh(coinGeo, coinMat);
        coin.rotation.x = Math.PI / 2;
        coin.position.set(lanePositions[i], 1, -60);
        scene.add(coin);
        coinItems.push(coin);
      }
    } else if (Math.random() > 0.35) {
      // Cria um bloco/trem obstáculo
      const isTrain = Math.random() > 0.5;
      const height = isTrain ? 2.4 : 1.1;
      const obsGeo = new THREE.BoxGeometry(1.7, height, isTrain ? 5 : 1.2);
      const obsMat = new THREE.MeshStandardMaterial({ color: isTrain ? 0xff4c4c : 0xff9f1c });
      const obs = new THREE.Mesh(obsGeo, obsMat);
      obs.position.set(lanePositions[i], height / 2, -60);
      obs.userData = { height };
      scene.add(obs);
      obstacles.push(obs);
    }
  }
}

function resetGame() {
  obstacles.forEach(o => scene.remove(o));
  coinItems.forEach(c => scene.remove(c));
  obstacles = [];
  coinItems = [];

  currentLane = 1;
  player.position.set(0, 0.8, 0);
  velocityY = 0;
  isJumping = false;
  speed = 0.4;
  score = 0;
  coins = 0;
  spawnTimer = 0;

  scoreEl.textContent = '0';
  coinsEl.textContent = '0';
}

function gameOver() {
  gameRunning = false;
  titleEl.textContent = 'BATEU!';
  instructionsEl.innerHTML = `Distância: <b>${Math.floor(score)}m</b> | Moedas: <b>${coins}</b>`;
  startBtn.textContent = 'JOGAR NOVAMENTE';
  overlay.style.display = 'flex';
}

// Loop Principal
function animate() {
  requestAnimationFrame(animate);

  if (gameRunning) {
    // Movimento suave entre pistas
    const targetX = lanePositions[currentLane];
    player.position.x += (targetX - player.position.x) * 0.2;

    // Física do Pulo
    if (isJumping) {
      player.position.y += velocityY;
      velocityY += gravity;
      if (player.position.y <= 0.8) {
        player.position.y = 0.8;
        isJumping = false;
        velocityY = 0;
      }
    }

    // Aumenta pontuação e velocidade gradualmente
    score += speed * 0.5;
    speed += 0.0001;
    scoreEl.textContent = Math.floor(score);

    // Gera novas fileiras
    spawnTimer += speed;
    if (spawnTimer > 14) {
      spawnRow();
      spawnTimer = 0;
    }

    // Atualiza e checa colisão com Obstáculos
    const playerBox = new THREE.Box3().setFromObject(player);
    // Reduz um pouco a caixa de colisão para não ser injusto
    playerBox.expandByScalar(-0.15);

    for (let i = obstacles.length - 1; i >= 0; i--) {
      const obs = obstacles[i];
      obs.position.z += speed;

      const obsBox = new THREE.Box3().setFromObject(obs);
      if (playerBox.intersectsBox(obsBox)) {
        gameOver();
      }

      if (obs.position.z > 12) {
        scene.remove(obs);
        obstacles.splice(i, 1);
      }
    }

    // Atualiza e checa coleta de Moedas
    for (let i = coinItems.length - 1; i >= 0; i--) {
      const coin = coinItems[i];
      coin.position.z += speed;
      coin.rotation.z += 0.08;

      const coinBox = new THREE.Box3().setFromObject(coin);
      if (playerBox.intersectsBox(coinBox)) {
        coins++;
        coinsEl.textContent = coins;
        scene.remove(coin);
        coinItems.splice(i, 1);
        continue;
      }

      if (coin.position.z > 12) {
        scene.remove(coin);
        coinItems.splice(i, 1);
      }
    }
  }

  renderer.render(scene, camera);
}

// Ajusta tela ao redimensionar janela
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

startBtn.addEventListener('click', () => {
  resetGame();
  overlay.style.display = 'none';
  gameRunning = true;
});

animate();
