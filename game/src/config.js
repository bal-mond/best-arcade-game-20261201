// Field and tuning constants for Starlight Salvage: one place for every number
// the world, the renderer and the screenshot pilot all agree on.
export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;

export const SKIFF = {
  width: 84,
  height: 30,
  y: 648,
  speed: 620,
  accel: 4200,
  pulseRadius: 150,
  pulseCooldown: 0.9,
};

export const SHARD = {
  radius: 13,
  fallMin: 130,
  fallMax: 210,
  value: 25,
  comboWindow: 2.2,
};

export const ROCK = {
  radiusMin: 16,
  radiusMax: 34,
  fallMin: 150,
  fallMax: 260,
};

export const COMET = {
  radius: 17,
  fall: 430,
  value: 150,
};

export const GAME = {
  startLives: 3,
  waveSeconds: 22,
  invulnerableSeconds: 1.6,
  maxCombo: 8,
};
