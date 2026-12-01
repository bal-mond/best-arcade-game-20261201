// The deterministic screenshot scenes behind ?shot=start|play|end. Each one
// plays the real rules forward from a fresh world, steered by a simple
// autopilot that chases the lowest shard, keeps clear of rocks and fires the
// pulse when a rock closes in — so the frame is what a real game looks like
// and the same seed always gives the same frame.
import { FIELD, SKIFF, STEP } from './config.js';
import { EVENT_OVER, KIND_ROCK } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 24;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** Seconds until the skiff, moving at `vx`, is hit by a rock; Infinity if never. */
function timeToHit(state, vx, horizon) {
  const skiff = state.skiff;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(FIELD.width - SKIFF.width, Math.max(0, skiff.x + vx * t));
    for (const rock of state.rocks) {
      if (!rock.active) continue;
      const y = rock.y + rock.vy * t;
      if (y + rock.radius > skiff.y - 6 && y - rock.radius < skiff.y + SKIFF.height
        && rock.x + rock.radius > x - 8 && rock.x - rock.radius < x + SKIFF.width + 8) return t;
    }
  }
  return Infinity;
}

/** Steer toward the lowest shard when it is safe; otherwise take the way out that survives longest. */
function autopilot(state, horizon) {
  let shard = null;
  for (const item of state.shards) {
    if (item.active && (shard === null || item.y > shard.y)) shard = item;
  }
  const target = shard === null ? FIELD.width / 2 : shard.x;
  const centre = state.skiff.x + SKIFF.width / 2;
  const wanted = target > centre + 10 ? SKIFF.speed : target < centre - 10 ? -SKIFF.speed : 0;
  if (timeToHit(state, wanted, horizon) === Infinity) return wanted;
  let best = 0;
  let bestTime = timeToHit(state, 0, horizon);
  for (const vx of [-SKIFF.speed, SKIFF.speed]) {
    const t = timeToHit(state, vx, horizon);
    if (t > bestTime) {
      bestTime = t;
      best = vx;
    }
  }
  return best;
}

/** Fire the pulse when a rock is close above the skiff. */
function shouldFire(state) {
  const cx = state.skiff.x + SKIFF.width / 2;
  for (const rock of state.rocks) {
    if (!rock.active) continue;
    const dx = rock.x - cx;
    const dy = rock.y - state.skiff.y;
    if (dy > -170 && dy < 10 && dx * dx < 150 * 150) return true;
  }
  return false;
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    // Title scene: the skiff plays behind the panel, dodging and catching,
    // so the frame is alive but nothing can end the run.
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      const state = world.state;
      const vx = autopilot(state, 0.8);
      world.step(STEP, state.skiff.x + vx * 0.25, shouldFire(state));
      if (world.state.lives < 3) world.state.lives = 3;
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? 0.22 : 0.8;
  for (let i = 0; i < limit / STEP; i += 1) {
    const state = world.state;
    const vx = autopilot(state, horizon);
    const targetX = state.skiff.x + vx * 0.25;
    const events = world.step(STEP, targetX, shouldFire(state));
    if (events & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
