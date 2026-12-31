import { LEVELS } from './levels.js';
import { PhysicsWorld } from './physics.js';
import { GameRenderer } from './renderer.js';
import { SoundEngine } from './audio.js';

const canvas = document.getElementById('gameCanvas');
const levelBadge = document.getElementById('levelBadge');
const timerDisplay = document.getElementById('timerDisplay');
const progressFill = document.getElementById('progressFill');
const overlay = document.getElementById('overlay');
const overlayEyebrow = document.getElementById('overlayEyebrow');
const overlayTitle = document.getElementById('overlayTitle');
const overlaySubtitle = document.getElementById('overlaySubtitle');
const overlayActionBtn = document.getElementById('overlayActionBtn');
const restartBtn = document.getElementById('restartBtn');
const audioBtn = document.getElementById('audioBtn');
const btnLeft = document.getElementById('btnLeft');
const btnRight = document.getElementById('btnRight');

const physics = new PhysicsWorld();
const renderer = new GameRenderer(canvas);
const audio = new SoundEngine();

const input = { left: false, right: false };
let levelIndex = 0;
let state = 'menu'; // 'menu' | 'playing' | 'crashed' | 'won'
let elapsedSec = 0;
let lastFrameTime = performance.now();

function waitForMatter(cb) {
  if (window.Matter) {
    cb();
  } else {
    setTimeout(() => waitForMatter(cb), 40);
  }
}

function startLevel(idx) {
  levelIndex = idx % LEVELS.length;
  const level = LEVELS[levelIndex];
  physics.loadLevel(level);
  elapsedSec = 0;
  state = 'playing';
  levelBadge.textContent = `STAGE 0${level.id}`;
  overlay.classList.remove('visible');
  audio.unlock();
}

function showOverlay(eyebrow, title, subtitle, btnLabel) {
  overlayEyebrow.textContent = eyebrow;
  overlayTitle.textContent = title;
  overlaySubtitle.textContent = subtitle;
  overlayActionBtn.textContent = btnLabel;
  overlay.classList.add('visible');
}

function bindPedal(btn, key) {
  const press = (e) => {
    e.preventDefault();
    input[key] = true;
    btn.classList.add('active');
    audio.unlock();
  };
  const release = (e) => {
    e.preventDefault();
    input[key] = false;
    btn.classList.remove('active');
  };
  btn.addEventListener('pointerdown', press);
  btn.addEventListener('pointerup', release);
  btn.addEventListener('pointercancel', release);
  btn.addEventListener('pointerleave', release);
}

bindPedal(btnLeft, 'left');
bindPedal(btnRight, 'right');

window.addEventListener('keydown', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = true;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = true;
  if (e.code === 'KeyR' && state !== 'menu') startLevel(levelIndex);
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = false;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = false;
});
window.addEventListener('resize', () => renderer.resize());

overlayActionBtn.addEventListener('click', () => {
  if (state === 'won') startLevel(levelIndex + 1);
  else startLevel(levelIndex);
});
restartBtn.addEventListener('click', () => startLevel(levelIndex));
audioBtn.addEventListener('click', () => {
  audio.unlock();
  const on = audio.toggle();
  audioBtn.textContent = on ? '🔊' : '🔇';
});

function loop(now) {
  const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
  lastFrameTime = now;

  if (state === 'playing') {
    elapsedSec += dt;
    physics.step(input);

    const speed = physics.getSpeed();
    audio.updateEngine(speed / 12, input.left || input.right);

    if (physics.wheelContacts > 0 && speed > 4.5 && (input.left || input.right)) {
      const rw = physics.car.wheelRear.position;
      renderer.spawnDust(rw.x, rw.y + 18, 1);
    }

    const level = LEVELS[levelIndex];
    const progress = Math.max(0, Math.min(100, ((physics.car.chassis.position.x - level.spawn.x) / (level.goalX - level.spawn.x)) * 100));
    progressFill.style.width = `${progress.toFixed(1)}%`;
    timerDisplay.textContent = `${elapsedSec.toFixed(1)}s`;

    if (physics.crashed) {
      state = 'crashed';
      audio.playCrash();
      showOverlay('CHASSIS INVERTED', 'CRASHED', 'Balance your pitch in mid-air or ease off the throttle.', 'RETRY STAGE');
    } else if (physics.won) {
      state = 'won';
      audio.playWin();
      const nextIdx = (levelIndex + 1) % LEVELS.length;
      showOverlay(`STAGE 0${level.id} CLEARED`, `${elapsedSec.toFixed(1)}s`, LEVELS[nextIdx].hint, nextIdx === 0 ? 'REPLAY FROM 01' : `PLAY STAGE 0${LEVELS[nextIdx].id}`);
    }
  }

  renderer.render(physics);
  requestAnimationFrame(loop);
}

waitForMatter(() => {
  physics.loadLevel(LEVELS[0]);
  requestAnimationFrame(loop);
});
