// Staged scenes for screenshots: ?shot=start|play|end&seed=1 freezes the
// game into a composed frame (title screen, mid-wave action, game over)
// so the maker can capture the game's own screens in a browser.

import { VIEW_W, VIEW_H } from './config.js';
import { mulberry32, range } from './random.js';

export function readShotRequest() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return null;
  const seed = Number(params.get('seed') ?? 1) || 1;
  return { name: shot, seed };
}

export function stageShot(world, name, seed) {
  const rng = mulberry32(seed * 7919 + 13);
  world.rng = rng;
  if (name === 'start') {
    world.mode = 'title';
    return;
  }
  if (name === 'play') {
    world.mode = 'playing';
    world.score = 12840;
    world.wave = 3;
    world.lives = 2;
    world.shardsHeld = 7;
    world.ship.x = 430;
    world.ship.y = 590;
    world.ship.tilt = 0.18;
    const meteorSpots = [
      [180, 150, 34], [330, 300, 18], [620, 130, 28], [760, 330, 16],
      [540, 430, 22], [250, 500, 15], [845, 520, 30],
    ];
    for (const [x, y, r] of meteorSpots) {
      world.meteors.push({
        x, y, vx: 0, vy: 0, r, hp: r > 22 ? 2 : 1,
        spin: 0.4, angle: rng() * Math.PI * 2, seed: (rng() * 1e9) | 0,
      });
    }
    world.drones.push({ x: 690, y: 210, vx: 0, phase: 1.2, hp: 2, fireTimer: 9 });
    world.drones.push({ x: 150, y: 90, vx: 0, phase: 3.4, hp: 2, fireTimer: 9 });
    for (let i = 0; i < 5; i++) {
      world.bullets.push({ x: 421 - 9 + (i % 2) * 18, y: 540 - i * 46, vy: 0 });
    }
    world.bolts.push({ x: 640, y: 300, vx: 0, vy: 0 });
    world.bolts.push({ x: 590, y: 380, vx: 0, vy: 0 });
    world.shards.push({ x: 505, y: 470, vy: 0, phase: 0.8 });
    world.shards.push({ x: 350, y: 620, vy: 0, phase: 2.1 });
    world.shards.push({ x: 800, y: 620, vy: 0, phase: 4.0 });
    for (let i = 0; i < 26; i++) {
      world.particles.push({
        x: 620 + range(rng, -50, 50), y: 130 + range(rng, -50, 50),
        vx: 0, vy: 0, life: range(rng, 0.3, 0.8), maxLife: 0.8,
        size: range(rng, 1.6, 3.6), color: '#ffb37a',
      });
    }
    return;
  }
  if (name === 'end') {
    world.mode = 'over';
    world.score = 23150;
    world.finalScore = 23150;
    world.wave = 5;
    world.lives = 0;
    world.shardsHeld = 14;
    world.meteors.push({
      x: 240, y: 200, vx: 0, vy: 0, r: 30, hp: 3,
      spin: 0.3, angle: 1.1, seed: 4242,
    });
    world.meteors.push({
      x: 730, y: 150, vx: 0, vy: 0, r: 18, hp: 1,
      spin: 0.5, angle: 2.4, seed: 777,
    });
    return;
  }
  world.mode = 'title';
}

export { VIEW_W, VIEW_H };
