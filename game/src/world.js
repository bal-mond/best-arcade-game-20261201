// The simulation: the skiff, falling shards, rocks and comets, waves, combos,
// particles and popups. Pure state plus a fixed-step update; drawing lives in
// render.js and the screenshot pilot in shots.js drives it through step().
import { FIELD, STEP, SKIFF, SHARD, ROCK, COMET, GAME } from './config.js';
import { makeRng, range, clamp, pick } from './random.js';

export const EVENT_OVER = 1;
export const EVENT_HIT = 2;
export const EVENT_WAVE = 4;
export const KIND_SHARD = 'shard';
export const KIND_ROCK = 'rock';
export const KIND_COMET = 'comet';

const SHARD_COLORS = ['#ffd166', '#7ef0ff', '#ff9de2', '#b8ff7e'];
const ROCK_SHADES = ['#8d7d6b', '#a08b74', '#6f6257'];

export function createWorld(seed) {
  const rng = makeRng(seed);
  const state = freshState();

  function freshState() {
    return {
      score: 0,
      lives: GAME.startLives,
      wave: 1,
      combo: 0,
      comboTimer: 0,
      bestCombo: 0,
      time: 0,
      waveTime: 0,
      shardsCaught: 0,
      rocksShattered: 0,
      skiff: { x: FIELD.width / 2 - SKIFF.width / 2, y: SKIFF.y, vx: 0, tilt: 0 },
      pulse: { active: false, radius: 0, cooldown: 0, maxRadius: SKIFF.pulseRadius },
      invulnerable: 0,
      shake: 0,
      flash: 0,
      shards: [],
      rocks: [],
      comets: [],
      particles: [],
      popups: [],
      stars: makeStars(),
      over: false,
    };
  }

  function makeStars() {
    const layers = [];
    for (let layer = 0; layer < 3; layer += 1) {
      const stars = [];
      const count = 34 + layer * 22;
      for (let i = 0; i < count; i += 1) {
        stars.push({
          x: rng() * FIELD.width,
          y: rng() * FIELD.height,
          size: 0.6 + layer * 0.7 + rng() * 0.9,
          twinkle: rng() * Math.PI * 2,
          speed: 12 + layer * 26,
        });
      }
      layers.push(stars);
    }
    return layers;
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = rng() * Math.PI * 2;
      const v = range(rng, speed * 0.3, speed);
      state.particles.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v - 40,
        life: range(rng, 0.35, 0.8),
        maxLife: 0.8,
        color,
        size: range(rng, 2, 5),
      });
    }
  }

  function popup(x, y, text, color) {
    state.popups.push({ x, y, text, color, life: 1.1, maxLife: 1.1 });
  }

  function spawnShard() {
    state.shards.push({
      x: range(rng, 30, FIELD.width - 30),
      y: -24,
      vy: range(rng, SHARD.fallMin, SHARD.fallMax) * (1 + (state.wave - 1) * 0.07),
      vx: range(rng, -24, 24),
      radius: SHARD.radius,
      color: pick(rng, SHARD_COLORS),
      spin: range(rng, -2.4, 2.4),
      angle: rng() * Math.PI,
      kind: KIND_SHARD,
      active: true,
    });
  }

  function spawnRock() {
    const radius = range(rng, ROCK.radiusMin, ROCK.radiusMax);
    state.rocks.push({
      x: range(rng, 40, FIELD.width - 40),
      y: -radius - 10,
      vy: range(rng, ROCK.fallMin, ROCK.fallMax) * (1 + (state.wave - 1) * 0.09),
      vx: range(rng, -30, 30),
      radius,
      color: pick(rng, ROCK_SHADES),
      spin: range(rng, -1.6, 1.6),
      angle: rng() * Math.PI,
      kind: KIND_ROCK,
      active: true,
      bumps: 5 + Math.floor(rng() * 3),
    });
  }

  function spawnComet() {
    state.comets.push({
      x: range(rng, 60, FIELD.width - 60),
      y: -30,
      vy: COMET.fall,
      vx: range(rng, -60, 60),
      radius: COMET.radius,
      color: '#ffcf4d',
      spin: 3,
      angle: 0,
      kind: KIND_COMET,
      active: true,
      trail: 0,
    });
  }

  function catchShard(shard) {
    shard.active = false;
    state.combo = state.comboTimer > 0 ? Math.min(state.combo + 1, GAME.maxCombo) : 1;
    state.comboTimer = SHARD.comboWindow;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    const gained = SHARD.value * state.combo;
    state.score += gained;
    state.shardsCaught += 1;
    burst(shard.x, shard.y, shard.color, 14, 190);
    popup(shard.x, shard.y - 14, `+${gained}`, state.combo > 1 ? '#ffe066' : '#ffffff');
    if (state.combo >= 3) popup(shard.x, shard.y - 38, `COMBO x${state.combo}`, '#7ef0ff');
    return gained;
  }

  function hitRock(rock) {
    rock.active = false;
    state.lives -= 1;
    state.combo = 0;
    state.comboTimer = 0;
    state.invulnerable = GAME.invulnerableSeconds;
    state.shake = 16;
    state.flash = 0.55;
    burst(state.skiff.x + SKIFF.width / 2, state.skiff.y, '#ff6b5e', 26, 320);
    burst(rock.x, rock.y, rock.color, 18, 240);
    if (state.lives <= 0) {
      state.over = true;
      return EVENT_OVER | EVENT_HIT;
    }
    return EVENT_HIT;
  }

  function firePulse() {
    if (state.pulse.cooldown > 0 || state.over) return false;
    state.pulse.active = true;
    state.pulse.radius = 12;
    state.pulse.cooldown = SKIFF.pulseCooldown;
    const cx = state.skiff.x + SKIFF.width / 2;
    const cy = state.skiff.y;
    let shattered = 0;
    for (const rock of state.rocks) {
      if (!rock.active) continue;
      const dx = rock.x - cx;
      const dy = rock.y - cy;
      if (dx * dx + dy * dy < SKIFF.pulseRadius * SKIFF.pulseRadius) {
        rock.active = false;
        shattered += 1;
        burst(rock.x, rock.y, '#ffb37e', 12, 220);
      }
    }
    if (shattered > 0) {
      state.rocksShattered += shattered;
      state.score += shattered * 10;
      popup(cx, cy - 60, `SHATTERED x${shattered}  +${shattered * 10}`, '#ffb37e');
    }
    return true;
  }

  function step(dt, steer, fire) {
    if (state.over) return EVENT_OVER;
    state.time += dt;
    state.waveTime += dt;
    let events = 0;

    const nextWaveAt = state.wave * GAME.waveSeconds;
    if (state.waveTime >= nextWaveAt) {
      state.wave += 1;
      events |= EVENT_WAVE;
      popup(FIELD.width / 2, 200, `WAVE ${state.wave}`, '#7ef0ff');
    }

    // Skiff steering: -1 / 0 / 1 from keys, or a target x from the mouse.
    const skiff = state.skiff;
    if (typeof steer === 'number') {
      const target = clamp(steer, 0, FIELD.width - SKIFF.width);
      const diff = target - skiff.x;
      skiff.vx = clamp(diff * 14, -SKIFF.speed, SKIFF.speed);
      skiff.x = clamp(skiff.x + skiff.vx * dt, 0, FIELD.width - SKIFF.width);
      skiff.tilt = clamp(diff * 0.004, -0.3, 0.3);
    } else {
      const dir = steer || 0;
      skiff.vx += dir * SKIFF.accel * dt;
      skiff.vx = clamp(skiff.vx, -SKIFF.speed, SKIFF.speed);
      if (dir === 0) skiff.vx *= Math.pow(0.0015, dt);
      skiff.x = clamp(skiff.x + skiff.vx * dt, 0, FIELD.width - SKIFF.width);
      skiff.tilt = clamp(skiff.vx / SKIFF.speed, -1, 1) * 0.28;
    }
    if (fire) firePulse();

    if (state.pulse.active) {
      state.pulse.radius += 620 * dt;
      if (state.pulse.radius >= state.pulse.maxRadius) state.pulse.active = false;
    }
    if (state.pulse.cooldown > 0) state.pulse.cooldown -= dt;
    if (state.invulnerable > 0) state.invulnerable -= dt;
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - 42 * dt);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - 1.8 * dt);

    // Spawning scales with the wave: more shards, more rocks, comets from wave 2.
    const waveBoost = 1 + (state.wave - 1) * 0.16;
    state.shardTimer = (state.shardTimer ?? 0.4) - dt;
    if (state.shardTimer <= 0) {
      spawnShard();
      state.shardTimer = range(rng, 0.45, 0.9) / waveBoost;
    }
    state.rockTimer = (state.rockTimer ?? 1.1) - dt;
    if (state.rockTimer <= 0) {
      spawnRock();
      if (state.wave >= 3 && rng() < 0.35) spawnRock();
      state.rockTimer = range(rng, 0.8, 1.5) / waveBoost;
    }
    state.cometTimer = (state.cometTimer ?? 9) - dt;
    if (state.cometTimer <= 0) {
      if (state.wave >= 2) spawnComet();
      state.cometTimer = range(rng, 8, 14);
    }

    const catchY = skiff.y - 6;
    const catchX0 = skiff.x - 6;
    const catchX1 = skiff.x + SKIFF.width + 6;
    for (const shard of state.shards) {
      if (!shard.active) continue;
      shard.y += shard.vy * dt;
      shard.x += shard.vx * dt + Math.sin(state.time * 2 + shard.angle) * 12 * dt;
      shard.angle += shard.spin * dt;
      if (shard.y > FIELD.height + 30) { shard.active = false; continue; }
      if (shard.y > catchY - 14 && shard.y < catchY + 26 && shard.x > catchX0 && shard.x < catchX1) {
        catchShard(shard);
      }
    }
    for (const rock of state.rocks) {
      if (!rock.active) continue;
      rock.y += rock.vy * dt;
      rock.x += rock.vx * dt;
      rock.angle += rock.spin * dt;
      if (rock.x < rock.radius) { rock.x = rock.radius; rock.vx = Math.abs(rock.vx); }
      if (rock.x > FIELD.width - rock.radius) { rock.x = FIELD.width - rock.radius; rock.vx = -Math.abs(rock.vx); }
      if (rock.y > FIELD.height + 50) { rock.active = false; continue; }
      const cx = clamp(rock.x, skiff.x, skiff.x + SKIFF.width);
      const cy = clamp(rock.y, skiff.y - 8, skiff.y + SKIFF.height);
      const dx = rock.x - cx;
      const dy = rock.y - cy;
      if (dx * dx + dy * dy < rock.radius * rock.radius * 0.8 && state.invulnerable <= 0) {
        events |= hitRock(rock);
        if (state.over) return events;
      }
    }
    for (const comet of state.comets) {
      if (!comet.active) continue;
      comet.y += comet.vy * dt;
      comet.x += comet.vx * dt;
      comet.angle += comet.spin * dt;
      comet.trail += dt;
      if (comet.trail > 0.03) {
        comet.trail = 0;
        state.particles.push({
          x: comet.x, y: comet.y - 10,
          vx: range(rng, -20, 20), vy: -60,
          life: 0.5, maxLife: 0.5, color: '#ffcf4d', size: 3,
        });
      }
      if (comet.y > FIELD.height + 30) { comet.active = false; continue; }
      if (comet.y > catchY - 16 && comet.y < catchY + 26 && comet.x > catchX0 && comet.x < catchX1) {
        comet.active = false;
        state.score += COMET.value;
        state.shardsCaught += 1;
        burst(comet.x, comet.y, '#ffcf4d', 24, 300);
        popup(comet.x, comet.y - 16, `+${COMET.value} COMET!`, '#ffcf4d');
      }
    }

    for (const p of state.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);
    for (const p of state.popups) {
      p.life -= dt;
      p.y -= 42 * dt;
    }
    state.popups = state.popups.filter((p) => p.life > 0);
    state.shards = state.shards.filter((s) => s.active);
    state.rocks = state.rocks.filter((s) => s.active);
    state.comets = state.comets.filter((s) => s.active);

    // Background stars drift down slowly, twinkling as they go.
    for (const layer of state.stars) {
      for (const star of layer) {
        star.y += star.speed * dt;
        star.twinkle += dt * 2;
        if (star.y > FIELD.height + 2) {
          star.y = -2;
          star.x = rng() * FIELD.width;
        }
      }
    }
    return events;
  }

  // Background-only advance for the title screen: stars drift, nothing
  // spawns and nothing can hit the skiff.
  function drift(dt) {
    state.time += dt;
    for (const layer of state.stars) {
      for (const star of layer) {
        star.y += star.speed * dt;
        star.twinkle += dt * 2;
        if (star.y > FIELD.height + 2) {
          star.y = -2;
          star.x = rng() * FIELD.width;
        }
      }
    }
  }

  function reset() {
    const stars = state.stars;
    const fresh = freshState();
    fresh.stars = stars;
    Object.assign(state, fresh);
  }

  return { state, step, reset, firePulse, drift };
}
