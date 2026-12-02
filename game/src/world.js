// Starfall Defender - the simulation. Owns every entity (ship, bullets,
// meteors, drones, enemy bolts, star shards, particles) and the rules that
// move them: spawning, waves, collisions, scoring, lives and game over.
// Rendering lives in render.js; this file never touches the canvas.

import {
  VIEW_W, VIEW_H, SHIP_SPEED, SHIP_RADIUS, FIRE_INTERVAL, BULLET_SPEED,
  START_LIVES, MAX_LIVES, SHARDS_PER_EXTRA_LIFE, SCORE, WAVE,
} from './config.js';
import { mulberry32, range } from './random.js';
import { keys, pointer } from './input.js';
import { sfx } from './audio.js';

export function createWorld(seed = 1) {
  const rng = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < 150; i++) {
    stars.push({ x: rng() * VIEW_W, y: rng() * VIEW_H, r: rng() * 1.6 + 0.4, tw: rng() * Math.PI * 2, speed: 12 + rng() * 30 });
  }
  return {
    mode: 'title', // title | playing | paused | over
    time: 0,
    rng,
    stars,
    ship: { x: VIEW_W / 2, y: VIEW_H - 90, vx: 0, invuln: 0, tilt: 0 },
    bullets: [],
    bolts: [],
    meteors: [],
    drones: [],
    shards: [],
    particles: [],
    score: 0,
    lives: START_LIVES,
    shardsHeld: 0,
    wave: 1,
    toSpawn: 0,
    spawnTimer: 0,
    fireTimer: 0,
    banner: 0, // seconds left showing the wave banner
    shake: 0,
    finalScore: 0,
  };
}

export function startRun(world) {
  const fresh = createWorld((Math.random() * 1e9) | 0);
  Object.assign(world, fresh, { mode: 'playing' });
  beginWave(world, 1);
}

function beginWave(world, n) {
  world.wave = n;
  world.toSpawn = WAVE.baseMeteors + n * WAVE.meteorsPerWave;
  world.spawnTimer = 0.4;
  world.banner = 1.8;
  sfx.wave();
}

function spawnGap(world) {
  return Math.max(WAVE.minSpawnGap, WAVE.baseSpawnGap - world.wave * WAVE.spawnGapPerWave);
}

function fallSpeed(world) {
  return WAVE.baseFall + world.wave * WAVE.fallPerWave;
}

function spawnMeteor(world) {
  const big = world.rng() < 0.45;
  const r = big ? range(world.rng, 26, 38) : range(world.rng, 13, 20);
  world.meteors.push({
    x: range(world.rng, r, VIEW_W - r),
    y: -r - 10,
    vx: range(world.rng, -28, 28),
    vy: fallSpeed(world) * range(world.rng, 0.8, 1.3),
    r,
    hp: big ? 3 : 1,
    spin: range(world.rng, -1.4, 1.4),
    angle: world.rng() * Math.PI * 2,
    seed: (world.rng() * 1e9) | 0,
  });
}

// The two halves of a destroyed big meteor, flung apart with the parent's
// downward drift. They are ordinary small meteors after this: 1 hp, fast,
// and worth the small-meteor score when the player finishes them.
function splitMeteor(world, parent) {
  for (const side of [-1, 1]) {
    const r = range(world.rng, 12, 16);
    world.meteors.push({
      x: parent.x + side * parent.r * 0.5,
      y: parent.y,
      vx: parent.vx + side * range(world.rng, 55, 95),
      vy: parent.vy * range(world.rng, 1.05, 1.3),
      r,
      hp: 1,
      spin: range(world.rng, -2.2, 2.2),
      angle: world.rng() * Math.PI * 2,
      seed: (world.rng() * 1e9) | 0,
    });
  }
}

function spawnDrone(world) {
  const dir = world.rng() < 0.5 ? 1 : -1;
  world.drones.push({
    x: dir > 0 ? -30 : VIEW_W + 30,
    y: range(world.rng, 90, 210),
    vx: dir * range(world.rng, 55, 85),
    phase: world.rng() * Math.PI * 2,
    hp: 2,
    fireTimer: range(world.rng, 1.2, 2.4),
  });
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = world.rng() * Math.PI * 2;
    const v = range(world.rng, speed * 0.25, speed);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: range(world.rng, 0.3, 0.8),
      maxLife: 0.8,
      size: range(world.rng, 1.5, 3.6),
      color,
    });
  }
}

function loseLife(world) {
  world.lives -= 1;
  world.shake = 0.45;
  sfx.hurt();
  burst(world, world.ship.x, world.ship.y, '#ff5d73', 26, 260);
  if (world.lives <= 0) {
    world.mode = 'over';
    world.finalScore = world.score;
    sfx.gameOver();
  } else {
    world.ship.invuln = 2.2;
  }
}

export function updateWorld(world, dt) {
  world.time += dt;
  for (const star of world.stars) {
    star.y += star.speed * dt * (world.mode === 'playing' ? 1.6 : 0.5);
    if (star.y > VIEW_H) { star.y = -2; star.x = world.rng() * VIEW_W; }
  }
  updateParticles(world, dt);
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt);
  if (world.mode !== 'playing') return;
  if (world.banner > 0) world.banner -= dt;

  updateShip(world, dt);
  updateSpawning(world, dt);
  updateBullets(world, dt);
  updateMeteors(world, dt);
  updateDrones(world, dt);
  updateShards(world, dt);

  if (world.toSpawn <= 0 && world.meteors.length === 0 && world.drones.length === 0) {
    world.score += 100 * world.wave;
    beginWave(world, world.wave + 1);
  }
}

function updateShip(world, dt) {
  const ship = world.ship;
  let mx = 0;
  let my = 0;
  if (keys.has('ArrowLeft') || keys.has('a')) mx -= 1;
  if (keys.has('ArrowRight') || keys.has('d')) mx += 1;
  if (keys.has('ArrowUp') || keys.has('w')) my -= 1;
  if (keys.has('ArrowDown') || keys.has('s')) my += 1;
  if (mx !== 0 || my !== 0) {
    const len = Math.hypot(mx, my);
    ship.x += (mx / len) * SHIP_SPEED * dt;
    ship.y += (my / len) * SHIP_SPEED * dt;
    ship.tilt = (mx / len) * 0.35;
  } else if (pointer.inside) {
    const dx = pointer.x - ship.x;
    const dy = pointer.y - ship.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 4) {
      const step = Math.min(dist, SHIP_SPEED * 1.35 * dt);
      ship.x += (dx / dist) * step;
      ship.y += (dy / dist) * step;
      ship.tilt = Math.max(-0.4, Math.min(0.4, dx / 220));
    } else {
      ship.tilt *= 0.8;
    }
  } else {
    ship.tilt *= 0.8;
  }
  ship.x = Math.max(SHIP_RADIUS, Math.min(VIEW_W - SHIP_RADIUS, ship.x));
  ship.y = Math.max(120, Math.min(VIEW_H - SHIP_RADIUS - 6, ship.y));
  if (ship.invuln > 0) ship.invuln -= dt;

  // Engine trail.
  if (world.rng() < 0.7) {
    world.particles.push({
      x: ship.x + range(world.rng, -4, 4), y: ship.y + 20,
      vx: range(world.rng, -12, 12), vy: range(world.rng, 90, 150),
      life: 0.32, maxLife: 0.32, size: range(world.rng, 1.6, 3.2), color: '#57b6ff',
    });
  }

  world.fireTimer -= dt;
  const firing = keys.has(' ') || pointer.down;
  if (firing && world.fireTimer <= 0) {
    world.fireTimer = FIRE_INTERVAL;
    world.bullets.push({ x: ship.x - 9, y: ship.y - 14, vy: -BULLET_SPEED });
    world.bullets.push({ x: ship.x + 9, y: ship.y - 14, vy: -BULLET_SPEED });
    sfx.shoot();
  }
}

function updateSpawning(world, dt) {
  if (world.toSpawn <= 0) return;
  world.spawnTimer -= dt;
  if (world.spawnTimer > 0) return;
  world.spawnTimer = spawnGap(world) * range(world.rng, 0.7, 1.3);
  spawnMeteor(world);
  world.toSpawn -= 1;
  if (world.wave >= 2 && world.toSpawn % 4 === 0) spawnDrone(world);
}

function updateBullets(world, dt) {
  for (const b of world.bullets) b.y += b.vy * dt;
  for (const b of world.bolts) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }
  world.bullets = world.bullets.filter((b) => b.y > -16);
  world.bolts = world.bolts.filter((b) => b.y < VIEW_H + 16 && b.x > -16 && b.x < VIEW_W + 16);

  const ship = world.ship;
  for (const bolt of world.bolts) {
    if (ship.invuln <= 0 && Math.hypot(bolt.x - ship.x, bolt.y - ship.y) < SHIP_RADIUS + 5) {
      bolt.dead = true;
      loseLife(world);
      if (world.mode === 'over') return;
    }
  }
  world.bolts = world.bolts.filter((b) => !b.dead);
}

function hitByBullet(world, target, radius) {
  for (const b of world.bullets) {
    if (!b.dead && Math.hypot(b.x - target.x, b.y - target.y) < radius + 3) {
      b.dead = true;
      return true;
    }
  }
  return false;
}

function updateMeteors(world, dt) {
  const ship = world.ship;
  for (const m of world.meteors) {
    m.x += m.vx * dt;
    m.y += m.vy * dt;
    m.angle += m.spin * dt;
    if (hitByBullet(world, m, m.r)) {
      m.hp -= 1;
      burst(world, m.x, m.y - m.r * 0.4, '#ffb37a', 5, 130);
      if (m.hp <= 0) {
        m.dead = true;
        const wasBig = m.r > 22;
        world.score += wasBig ? SCORE.meteorBig : SCORE.meteorSmall;
        burst(world, m.x, m.y, '#ffb37a', wasBig ? 22 : 12, 240);
        sfx.explosion(wasBig);
        if (wasBig) splitMeteor(world, m); // a shattered big rock is not gone, it is two smaller ones
        if (world.rng() < 0.35) {
          world.shards.push({ x: m.x, y: m.y, vy: 120, phase: world.rng() * Math.PI * 2 });
        }
      }
    }
    if (!m.dead && ship.invuln <= 0 && Math.hypot(m.x - ship.x, m.y - ship.y) < m.r * 0.82 + SHIP_RADIUS) {
      m.dead = true;
      burst(world, m.x, m.y, '#ff9a3d', 18, 240);
      loseLife(world);
      if (world.mode === 'over') return;
    }
    if (m.y > VIEW_H + m.r) {
      m.dead = true;
      if (ship.invuln <= 0) loseLife(world); // a meteor that gets through costs a life
      if (world.mode === 'over') return;
    }
  }
  world.meteors = world.meteors.filter((m) => !m.dead);
  world.bullets = world.bullets.filter((b) => !b.dead);
}

function updateDrones(world, dt) {
  const ship = world.ship;
  for (const d of world.drones) {
    d.phase += dt * 2.4;
    d.x += d.vx * dt;
    d.y += Math.sin(d.phase) * 26 * dt + 12 * dt;
    d.fireTimer -= dt;
    if (d.fireTimer <= 0 && d.x > 20 && d.x < VIEW_W - 20) {
      d.fireTimer = range(world.rng, 1.6, 2.8);
      const dx = ship.x - d.x;
      const dy = ship.y - d.y;
      const len = Math.hypot(dx, dy) || 1;
      world.bolts.push({ x: d.x, y: d.y + 12, vx: (dx / len) * 210, vy: (dy / len) * 210 });
    }
    if (hitByBullet(world, d, 17)) {
      d.hp -= 1;
      burst(world, d.x, d.y, '#c65bff', 5, 130);
      if (d.hp <= 0) {
        d.dead = true;
        world.score += SCORE.drone;
        burst(world, d.x, d.y, '#c65bff', 18, 250);
        sfx.explosion(false);
        if (world.rng() < 0.5) { // drones carry a shard half the time
          world.shards.push({ x: d.x, y: d.y, vy: 110, phase: world.rng() * Math.PI * 2 });
        }
      }
    }
    if (!d.dead && ship.invuln <= 0 && Math.hypot(d.x - ship.x, d.y - ship.y) < 17 + SHIP_RADIUS) {
      d.dead = true;
      burst(world, d.x, d.y, '#c65bff', 16, 230);
      loseLife(world);
      if (world.mode === 'over') return;
    }
    if (d.x < -50 || d.x > VIEW_W + 50 || d.y > VIEW_H + 40) d.dead = true;
  }
  world.drones = world.drones.filter((d) => !d.dead);
  world.bullets = world.bullets.filter((b) => !b.dead);
}

function updateShards(world, dt) {
  const ship = world.ship;
  for (const s of world.shards) {
    s.phase += dt * 5;
    s.y += s.vy * dt;
    s.x += Math.sin(s.phase) * 18 * dt;
    const dx = ship.x - s.x;
    const dy = ship.y - s.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 110) { // shards home in on the ship when close
      s.x += (dx / dist) * 190 * dt;
      s.y += (dy / dist) * 190 * dt;
    }
    if (dist < SHIP_RADIUS + 12) {
      s.dead = true;
      world.score += SCORE.shard;
      world.shardsHeld += 1;
      burst(world, s.x, s.y, '#ffe94d', 6, 120);
      sfx.pickup();
      if (world.shardsHeld % SHARDS_PER_EXTRA_LIFE === 0 && world.lives < MAX_LIVES) {
        world.lives += 1;
      }
    }
    if (s.y > VIEW_H + 14) s.dead = true;
  }
  world.shards = world.shards.filter((s) => !s.dead);
}

function updateParticles(world, dt) {
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.98;
    p.vy *= 0.98;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
}
