// All drawing: the nebula sky, the skiff, shards, rocks, comets, particles,
// the HUD (score top centre, wave top left, lives top right) and the title,
// pause and game-over screens. Canvas vector art only — no images.
import { FIELD, SKIFF, GAME } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

const NEBULAE = [
  { x: 220, y: 150, r: 340, c1: 'rgba(88, 40, 160, 0.55)', c2: 'rgba(88, 40, 160, 0)' },
  { x: 1080, y: 420, r: 380, c1: 'rgba(16, 110, 140, 0.5)', c2: 'rgba(16, 110, 140, 0)' },
  { x: 640, y: 620, r: 300, c1: 'rgba(150, 40, 90, 0.4)', c2: 'rgba(150, 40, 90, 0)' },
];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, state) {
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  sky.addColorStop(0, '#070818');
  sky.addColorStop(0.55, '#0b1030');
  sky.addColorStop(1, '#160a2e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  for (const neb of NEBULAE) {
    const g = ctx.createRadialGradient(neb.x, neb.y, 0, neb.x, neb.y, neb.r);
    g.addColorStop(0, neb.c1);
    g.addColorStop(1, neb.c2);
    ctx.fillStyle = g;
    ctx.fillRect(neb.x - neb.r, neb.y - neb.r, neb.r * 2, neb.r * 2);
  }
  for (const layer of state.stars) {
    for (const star of layer) {
      const a = 0.35 + 0.65 * Math.abs(Math.sin(star.twinkle));
      ctx.globalAlpha = a;
      ctx.fillStyle = '#dfe9ff';
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
  }
  ctx.globalAlpha = 1;
}

function drawShard(ctx, shard) {
  ctx.save();
  ctx.translate(shard.x, shard.y);
  ctx.rotate(shard.angle);
  ctx.shadowColor = shard.color;
  ctx.shadowBlur = 16;
  ctx.fillStyle = shard.color;
  ctx.beginPath();
  ctx.moveTo(0, -shard.radius);
  ctx.lineTo(shard.radius * 0.7, 0);
  ctx.lineTo(0, shard.radius);
  ctx.lineTo(-shard.radius * 0.7, 0);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.moveTo(0, -shard.radius * 0.45);
  ctx.lineTo(shard.radius * 0.28, 0);
  ctx.lineTo(0, shard.radius * 0.45);
  ctx.lineTo(-shard.radius * 0.28, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawRock(ctx, rock) {
  ctx.save();
  ctx.translate(rock.x, rock.y);
  ctx.rotate(rock.angle);
  ctx.fillStyle = rock.color;
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < rock.bumps; i += 1) {
    const a = (i / rock.bumps) * Math.PI * 2;
    const r = rock.radius * (0.78 + 0.22 * Math.sin(i * 2.7 + rock.radius));
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 120, 90, 0.5)';
  ctx.beginPath();
  ctx.arc(-rock.radius * 0.3, -rock.radius * 0.25, rock.radius * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawComet(ctx, comet) {
  ctx.save();
  ctx.translate(comet.x, comet.y);
  ctx.rotate(comet.angle);
  const trail = ctx.createLinearGradient(0, 10, 0, 70);
  trail.addColorStop(0, 'rgba(255, 207, 77, 0.7)');
  trail.addColorStop(1, 'rgba(255, 207, 77, 0)');
  ctx.fillStyle = trail;
  ctx.beginPath();
  ctx.moveTo(-8, 8);
  ctx.lineTo(8, 8);
  ctx.lineTo(0, 70);
  ctx.closePath();
  ctx.fill();
  ctx.shadowColor = '#ffcf4d';
  ctx.shadowBlur = 22;
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(0, 0, comet.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ff9d00';
  ctx.beginPath();
  ctx.arc(-4, -3, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSkiff(ctx, state) {
  const skiff = state.skiff;
  const cx = skiff.x + SKIFF.width / 2;
  const blink = state.invulnerable > 0 && Math.floor(state.time * 14) % 2 === 0;
  ctx.save();
  ctx.translate(cx, skiff.y + 8);
  ctx.rotate(skiff.tilt);
  if (blink) ctx.globalAlpha = 0.35;
  // Engine flame.
  const flame = 14 + Math.sin(state.time * 31) * 5;
  const fg = ctx.createLinearGradient(0, 12, 0, 12 + flame + 14);
  fg.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
  fg.addColorStop(0.5, 'rgba(255, 140, 60, 0.8)');
  fg.addColorStop(1, 'rgba(255, 80, 40, 0)');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.moveTo(-9, 12);
  ctx.lineTo(9, 12);
  ctx.lineTo(0, 12 + flame + 12);
  ctx.closePath();
  ctx.fill();
  // Hull.
  ctx.shadowColor = '#37e0ff';
  ctx.shadowBlur = 18;
  const hull = ctx.createLinearGradient(0, -16, 0, 14);
  hull.addColorStop(0, '#bdf6ff');
  hull.addColorStop(0.45, '#37b6e8');
  hull.addColorStop(1, '#0e5f8f');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(26, 4);
  ctx.lineTo(42, 12);
  ctx.lineTo(18, 14);
  ctx.lineTo(-18, 14);
  ctx.lineTo(-42, 12);
  ctx.lineTo(-26, 4);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  // Canopy and cargo claw.
  ctx.fillStyle = '#0b2540';
  ctx.beginPath();
  ctx.ellipse(0, -6, 11, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9ff3ff';
  ctx.beginPath();
  ctx.ellipse(-2, -8, 6, 3.5, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-30, 14);
  ctx.lineTo(-36, 22);
  ctx.moveTo(30, 14);
  ctx.lineTo(36, 22);
  ctx.stroke();
  ctx.restore();
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPopups(ctx, state) {
  ctx.textAlign = 'center';
  for (const p of state.popups) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
}

function drawPulse(ctx, state) {
  if (!state.pulse.active) return;
  const cx = state.skiff.x + SKIFF.width / 2;
  const cy = state.skiff.y;
  const t = state.pulse.radius / state.pulse.maxRadius;
  ctx.save();
  ctx.globalAlpha = 1 - t * 0.7;
  ctx.strokeStyle = '#7ef0ff';
  ctx.lineWidth = 10 * (1 - t) + 2;
  ctx.shadowColor = '#7ef0ff';
  ctx.shadowBlur = 24;
  ctx.beginPath();
  ctx.arc(cx, cy, state.pulse.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawHearts(ctx, x, y, lives) {
  for (let i = 0; i < GAME.startLives; i += 1) {
    const hx = x + i * 34;
    ctx.save();
    ctx.translate(hx, y);
    ctx.fillStyle = i < lives ? '#ff5e7a' : 'rgba(255,255,255,0.18)';
    ctx.shadowColor = i < lives ? '#ff5e7a' : 'transparent';
    ctx.shadowBlur = i < lives ? 10 : 0;
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.bezierCurveTo(-11, -2, -6, -11, 0, -5);
    ctx.bezierCurveTo(6, -11, 11, -2, 0, 8);
    ctx.fill();
    ctx.restore();
  }
}

function drawHud(ctx, state, muted) {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  // Wave, top left.
  ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#7ef0ff';
  ctx.fillText(`WAVE ${state.wave}`, 28, 44);
  ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fillText(`caught ${state.shardsCaught}`, 28, 70);
  // Score, top centre.
  ctx.textAlign = 'center';
  ctx.font = 'bold 40px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = '#ffd166';
  ctx.shadowBlur = 14;
  ctx.fillText(`${state.score}`, FIELD.width / 2, 48);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('S C O R E', FIELD.width / 2, 72);
  if (state.combo > 1) {
    ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffe066';
    ctx.fillText(`COMBO x${state.combo}`, FIELD.width / 2, 100);
    const w = 120 * (state.comboTimer / 2.2);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(FIELD.width / 2 - 60, 108, 120, 5);
    ctx.fillStyle = '#ffe066';
    ctx.fillRect(FIELD.width / 2 - 60, 108, Math.max(0, w), 5);
  }
  // Lives, top right.
  ctx.textAlign = 'right';
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText('LIVES', FIELD.width - 28, 28);
  drawHearts(ctx, FIELD.width - 28 - 2 * 34, 40, state.lives);
  // Mute state, bottom right.
  ctx.font = '14px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillText(muted ? 'M — sound off' : 'M — mute · P — pause · R — restart', FIELD.width - 24, FIELD.height - 18);
}

function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(6, 10, 28, 0.82)';
  ctx.strokeStyle = 'rgba(126, 240, 255, 0.45)';
  ctx.lineWidth = 2;
  ctx.shadowColor = '#37e0ff';
  ctx.shadowBlur = 24;
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawTitle(ctx, state, best) {
  panel(ctx, 290, 128, 700, 452);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 58px "Trebuchet MS", Verdana, sans-serif';
  ctx.shadowColor = '#ff9d00';
  ctx.shadowBlur = 22;
  ctx.fillText('STARLIGHT', 640, 218);
  ctx.fillText('SALVAGE', 640, 282);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#7ef0ff';
  ctx.font = 'bold 21px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Catch the falling star-shards. Dodge the rocks.', 640, 330);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '18px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Chains build your combo — up to x8. Golden comets pay 150.', 640, 362);
  ctx.fillText('SPACE or CLICK fires a pulse that shatters nearby rocks.', 640, 390);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
  const blink = Math.floor(state.time * 2 + 0.5) % 2 === 0;
  if (blink) ctx.fillText('▶  PRESS ENTER OR CLICK TO LAUNCH', 640, 452);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Move: mouse or ← → arrow keys   ·   Pulse: Space / click', 640, 496);
  ctx.fillText('Pause: P   ·   Restart: R   ·   Mute: M', 640, 522);
  if (best > 0) {
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`BEST SCORE  ${best}`, 640, 556);
  }
}

function drawPause(ctx, state) {
  ctx.fillStyle = 'rgba(4, 6, 16, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, 440, 250, 400, 200);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('PAUSED', 640, 330);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '18px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('P to resume  ·  R to restart', 640, 380);
  ctx.fillText(`Score ${state.score}   ·   Wave ${state.wave}`, 640, 412);
}

function drawGameOver(ctx, state, best) {
  ctx.fillStyle = 'rgba(10, 4, 12, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, 330, 120, 620, 470);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5e7a';
  ctx.font = 'bold 56px "Trebuchet MS", Verdana, sans-serif';
  ctx.shadowColor = '#ff5e7a';
  ctx.shadowBlur = 20;
  ctx.fillText('GAME OVER', 640, 210);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('FINAL SCORE', 640, 268);
  ctx.font = 'bold 72px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.shadowColor = '#ffd166';
  ctx.shadowBlur = 18;
  ctx.fillText(`${state.score}`, 640, 348);
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`Wave ${state.wave} reached  ·  ${state.shardsCaught} shards salvaged  ·  Best combo x${state.bestCombo}`, 640, 400);
  ctx.fillText(`${state.rocksShattered} rocks shattered by pulse`, 640, 430);
  if (state.score >= best && state.score > 0) {
    ctx.fillStyle = '#7ef0ff';
    ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('★ NEW BEST SCORE ★', 640, 470);
  } else if (best > 0) {
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`Best score  ${best}`, 640, 470);
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
  const blink = Math.floor(state.time * 2 + 0.5) % 2 === 0;
  if (blink) ctx.fillText('PRESS R TO SALVAGE AGAIN', 640, 536);
}

export function drawGame(ctx, state, screen, best, muted) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawBackground(ctx, state);
  for (const shard of state.shards) drawShard(ctx, shard);
  for (const rock of state.rocks) drawRock(ctx, rock);
  for (const comet of state.comets) drawComet(ctx, comet);
  drawPulse(ctx, state);
  drawSkiff(ctx, state);
  drawParticles(ctx, state);
  drawPopups(ctx, state);
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255, 70, 60, ${state.flash * 0.45})`;
    ctx.fillRect(-20, -20, FIELD.width + 40, FIELD.height + 40);
  }
  ctx.restore();
  if (screen === SCREEN_PLAY || screen === SCREEN_PAUSE) drawHud(ctx, state, muted);
  if (screen === SCREEN_TITLE) drawTitle(ctx, state, best);
  if (screen === SCREEN_PAUSE) drawPause(ctx, state);
  if (screen === SCREEN_OVER) drawGameOver(ctx, state, best);
}
