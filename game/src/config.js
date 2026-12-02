// Starfall Defender - tuning constants and the shared colour palette.
// Everything the other modules need to agree on lives here: the playfield
// size, the ship's handling, weapon timing, scoring and difficulty scaling.

export const VIEW_W = 960;
export const VIEW_H = 720;

export const SHIP_SPEED = 430;          // pixels per second, keyboard flight
export const SHIP_RADIUS = 16;
export const FIRE_INTERVAL = 0.13;      // seconds between bullets
export const BULLET_SPEED = 640;
export const START_LIVES = 3;
export const MAX_LIVES = 5;
export const SHARDS_PER_EXTRA_LIFE = 10;

export const SCORE = {
  meteorSmall: 20,
  meteorBig: 10,
  drone: 50,
  shard: 25,
};

// Wave n spawns BASE + n * STEP meteors; fall speed and spawn pace scale
// with the wave so later waves press the player harder.
export const WAVE = {
  baseMeteors: 7,
  meteorsPerWave: 3,
  baseFall: 68,
  fallPerWave: 16,
  baseSpawnGap: 1.15,
  spawnGapPerWave: 0.09,
  minSpawnGap: 0.38,
};

export const COLORS = {
  spaceTop: '#070d24',
  spaceBottom: '#03040c',
  nebulaA: 'rgba(64, 60, 160, 0.20)',
  nebulaB: 'rgba(16, 110, 140, 0.16)',
  shipBody: '#dfe9ff',
  shipTrim: '#57b6ff',
  shipCockpit: '#ffd94d',
  flameOuter: '#ff9a3d',
  flameInner: '#ffe9a3',
  bullet: '#aef3ff',
  bolt: '#ff7a6b',
  meteorRock: '#8a6f5c',
  meteorDark: '#5d493a',
  meteorGlow: '#ffb37a',
  droneBody: '#c65bff',
  droneEye: '#ff4d6d',
  shard: '#ffe94d',
  shardCore: '#fffbe0',
  hudText: '#e8efff',
  hudDim: '#8fa3d9',
  accent: '#57b6ff',
  danger: '#ff5d73',
  gold: '#ffd94d',
};
