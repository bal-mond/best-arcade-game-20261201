// Entry point: canvas setup, the frame loop, screen state, and the
// ?shot=start|play|end&seed=N deterministic screenshot mode. The game runs at
// a fixed 60 Hz step with an accumulator so play is identical at any refresh.
import { FIELD, STEP } from './config.js';
import { createWorld, EVENT_HIT, EVENT_OVER, EVENT_WAVE } from './world.js';
import { drawGame, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSE, SCREEN_OVER } from './render.js';
import { createInput } from './input.js';
import { createSoundBank } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '7') || 7;

const world = createWorld(seed);
const sounds = createSoundBank();
let screen = SCREEN_TITLE;
let best = 0;
try {
  best = Number(window.localStorage.getItem('starlight-salvage-best') || '0') || 0;
} catch {
  best = 0;
}

function announce(text) {
  statusEl.textContent = text;
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  const ox = (canvas.width - FIELD.width * scale) / 2;
  const oy = (canvas.height - FIELD.height * scale) / 2;
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
}
window.addEventListener('resize', resize);
resize();

const input = createInput(canvas, (action) => {
  if (action === 'pause') {
    if (screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSE;
      sounds.stopMusic();
      announce('Paused');
    } else if (screen === SCREEN_PAUSE) {
      screen = SCREEN_PLAY;
      sounds.startMusic();
      announce('Resumed');
    }
  }
  if (action === 'restart') startGame();
  if (action === 'mute') {
    const muted = sounds.toggleMute();
    announce(muted ? 'Sound off' : 'Sound on');
  }
  if (action === 'confirm') {
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
  }
});

canvas.addEventListener('pointerdown', () => {
  if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
});

function startGame() {
  world.reset();
  screen = SCREEN_PLAY;
  sounds.unlock();
  sounds.startMusic();
  announce('Salvage run started. Catch shards, dodge rocks.');
}

function saveBest() {
  if (world.state.score > best) {
    best = world.state.score;
    try {
      window.localStorage.setItem('starlight-salvage-best', String(best));
    } catch {
      // Storage unavailable (file:// in some browsers): best stays in memory.
    }
  }
}

let shot = null;
if (shotName) {
  shot = stageShot(shotName, world);
  screen = shot.screen;
  best = shot.best;
  if (screen === SCREEN_OVER) saveBest();
}

let last = performance.now();
let accumulator = 0;

function frame(now) {
  const elapsed = Math.min((now - last) / 1000, 0.25);
  last = now;
  if (!shot) {
    accumulator += elapsed;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      if (screen === SCREEN_PLAY) {
        const st = input.state;
        let steer = 0;
        if (st.mouseActive && st.mouseX !== null) {
          steer = st.mouseX - 42;
        } else {
          steer = (st.right ? 1 : 0) - (st.left ? 1 : 0);
        }
        const fire = input.consumeFire();
        const events = world.step(STEP, steer, fire);
        if (events & EVENT_HIT) {
          sounds.hit();
          announce(`Hit! ${world.state.lives} lives left.`);
        }
        if (events & EVENT_WAVE) {
          sounds.wave();
          announce(`Wave ${world.state.wave}`);
        }
        if (events & EVENT_OVER) {
          screen = SCREEN_OVER;
          saveBest();
          sounds.stopMusic();
          sounds.gameOver();
          announce(`Game over. Final score ${world.state.score}. Press R to play again.`);
        }
      } else if (screen === SCREEN_TITLE) {
        // Idle drift behind the title: stars fall, nothing spawns.
        world.drift(STEP);
      }
    }
  }
  drawGame(ctx, world.state, screen, best, sounds.muted);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
