// Starfall Defender - drawing. Every frame the world is painted here:
// layered starfield and nebulae, the ship, meteors, drones, shards, bolts,
// bullets and particles, then the HUD (score across the top, lives in the
// top-left corner, wave in the top-right) and any full-screen overlay for
// the title, pause and game-over states.

import { VIEW_W, VIEW_H, COLORS, MAX_LIVES } from './config.js';
import { mulberry32 } from './random.js';

export function drawWorld(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    const s = world.shake * 14;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawSky(ctx, world);
  for (const shard of world.shards) drawShard(ctx, shard, world.time);
  for (const m of world.meteors) drawMeteor(ctx, m);
  for (const d of world.drones) drawDrone(ctx, d, world.time);
  for (const b of world.bolts) drawBolt(ctx, b);
  for (const b of world.bullets) drawBullet(ctx, b);
  drawParticles(ctx, world);
  if (world.mode !== 'over') drawShip(ctx, world);
  ctx.restore();

  drawHud(ctx, world);
  if (world.mode === 'title') drawTitle(ctx, world);
  if (world.mode === 'paused') drawPaused(ctx);
  if (world.mode === 'over') drawGameOver(ctx, world);
  if (world.mode === 'playing' && world.banner > 0) drawWaveBanner(ctx, world);
}

function drawSky(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, COLORS.spaceTop);
  g.addColorStop(1, COLORS.spaceBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  ctx.fillStyle = COLORS.nebulaA;
  blob(ctx, 210 + Math.sin(world.time * 0.05) * 12, 170, 190);
  ctx.fillStyle = COLORS.nebulaB;
  blob(ctx, 760, 420 + Math.cos(world.time * 0.04) * 10, 230);
  ctx.fillStyle = 'rgba(150, 60, 130, 0.10)';
  blob(ctx, 480, 640, 260);

  for (const star of world.stars) {
    const tw = 0.55 + 0.45 * Math.sin(world.time * 2 + star.tw);
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#cfe0ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function blob(ctx, x, y, r) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, ctx.fillStyle);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

export function drawShipShape(ctx, x, y, scale, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  // Wings.
  ctx.fillStyle = COLORS.shipTrim;
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.lineTo(-19, 17);
  ctx.lineTo(-8, 3);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.lineTo(19, 17);
  ctx.lineTo(8, 3);
  ctx.closePath();
  ctx.fill();
  // Hull.
  ctx.fillStyle = COLORS.shipBody;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(7, 4);
  ctx.lineTo(5, 16);
  ctx.lineTo(-5, 16);
  ctx.lineTo(-7, 4);
  ctx.closePath();
  ctx.fill();
  // Cockpit.
  ctx.fillStyle = COLORS.shipCockpit;
  ctx.beginPath();
  ctx.ellipse(0, -6, 3.4, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShip(ctx, world) {
  const ship = world.ship;
  if (ship.invuln > 0 && Math.floor(world.time * 14) % 2 === 0 && world.mode === 'playing') {
    ctx.globalAlpha = 0.35;
  }
  // Engine flame, flickering.
  const flame = 13 + Math.sin(world.time * 42) * 4 + Math.random() * 3;
  ctx.fillStyle = COLORS.flameOuter;
  ctx.beginPath();
  ctx.moveTo(ship.x - 5, ship.y + 16);
  ctx.lineTo(ship.x + 5, ship.y + 16);
  ctx.lineTo(ship.x, ship.y + 16 + flame);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.flameInner;
  ctx.beginPath();
  ctx.moveTo(ship.x - 2.6, ship.y + 16);
  ctx.lineTo(ship.x + 2.6, ship.y + 16);
  ctx.lineTo(ship.x, ship.y + 16 + flame * 0.55);
  ctx.closePath();
  ctx.fill();
  drawShipShape(ctx, ship.x, ship.y, 1, ship.tilt);
  ctx.globalAlpha = 1;
}

function drawBullet(ctx, b) {
  ctx.fillStyle = COLORS.bullet;
  ctx.shadowColor = COLORS.bullet;
  ctx.shadowBlur = 8;
  ctx.fillRect(b.x - 2, b.y - 9, 4, 12);
  ctx.shadowBlur = 0;
}

function drawBolt(ctx, b) {
  ctx.fillStyle = COLORS.bolt;
  ctx.shadowColor = COLORS.bolt;
  ctx.shadowBlur = 9;
  ctx.beginPath();
  ctx.arc(b.x, b.y, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
}

export function drawMeteorShape(ctx, x, y, r, angle, seed) {
  const rng = mulberry32(seed);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = COLORS.meteorRock;
  ctx.strokeStyle = COLORS.meteorDark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  const points = 9;
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2;
    const rr = r * (0.78 + rng() * 0.34);
    if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Craters.
  ctx.fillStyle = COLORS.meteorDark;
  for (let i = 0; i < 3; i++) {
    const a = rng() * Math.PI * 2;
    const d = rng() * r * 0.5;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * d, Math.sin(a) * d, r * (0.14 + rng() * 0.12), 0, Math.PI * 2);
    ctx.fill();
  }
  // Hot leading edge.
  ctx.strokeStyle = COLORS.meteorGlow;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.92, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  ctx.restore();
}

function drawMeteor(ctx, m) {
  drawMeteorShape(ctx, m.x, m.y, m.r, m.angle, m.seed);
  if (m.hp === 1 && m.r > 22) { // cracked overlay on a damaged big meteor
    ctx.strokeStyle = 'rgba(30,18,12,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(m.x - m.r * 0.4, m.y - m.r * 0.3);
    ctx.lineTo(m.x, m.y + m.r * 0.1);
    ctx.lineTo(m.x + m.r * 0.35, m.y + m.r * 0.45);
    ctx.stroke();
  }
}

export function drawDroneShape(ctx, x, y, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = COLORS.droneBody;
  ctx.beginPath();
  ctx.ellipse(0, 0, 19, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a3ec9';
  ctx.beginPath();
  ctx.ellipse(0, 5, 13, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  const pulse = 0.7 + 0.3 * Math.sin(time * 6 + x * 0.05);
  ctx.fillStyle = COLORS.droneEye;
  ctx.globalAlpha = pulse;
  ctx.beginPath();
  ctx.arc(0, -2, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#e9c8ff';
  ctx.fillRect(-16, 8, 5, 4);
  ctx.fillRect(11, 8, 5, 4);
  ctx.restore();
}

function drawDrone(ctx, d, time) {
  drawDroneShape(ctx, d.x, d.y, time);
}

export function drawShardShape(ctx, x, y, phase) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(phase) * 0.35);
  ctx.fillStyle = COLORS.shard;
  ctx.shadowColor = COLORS.shard;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.lineTo(7, 0);
  ctx.lineTo(0, 11);
  ctx.lineTo(-7, 0);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.shardCore;
  ctx.beginPath();
  ctx.moveTo(0, -5);
  ctx.lineTo(3.4, 0);
  ctx.lineTo(0, 5);
  ctx.lineTo(-3.4, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawShard(ctx, s, time) {
  drawShardShape(ctx, s.x, s.y, s.phase + time * 0.6);
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world) {
  ctx.fillStyle = 'rgba(4, 8, 24, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, 52);
  ctx.fillStyle = 'rgba(87, 182, 255, 0.5)';
  ctx.fillRect(0, 52, VIEW_W, 2);

  // Lives, top-left corner, as little ships.
  for (let i = 0; i < Math.max(0, world.lives); i++) {
    drawShipShape(ctx, 30 + i * 30, 27, 0.62, 0);
  }
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LIVES', 16, 48);

  // Score across the top centre.
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '700 28px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(world.score).padStart(6, '0'), VIEW_W / 2, 37);

  // Wave and shards, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`WAVE ${world.wave}`, VIEW_W - 18, 35);
  drawShardShape(ctx, VIEW_W - 96, 44, 0.6);
  ctx.fillStyle = COLORS.gold;
  ctx.font = '600 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`x ${world.shardsHeld}`, VIEW_W - 18, 49);
  ctx.textAlign = 'left';
}

function panel(ctx, w, h) {
  ctx.fillStyle = 'rgba(3, 6, 18, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(10, 16, 44, 0.92)';
  ctx.strokeStyle = COLORS.accent;
  ctx.lineWidth = 2;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
  return { x, y };
}

function drawTitle(ctx, world) {
  panel(ctx, 620, 400);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.gold;
  ctx.font = '800 58px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('STARFALL', VIEW_W / 2, 268);
  ctx.fillStyle = COLORS.hudText;
  ctx.fillText('DEFENDER', VIEW_W / 2, 330);
  drawShipShape(ctx, VIEW_W / 2, 386, 1.5, Math.sin(world.time * 1.6) * 0.08);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '400 19px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Blast the meteor storm. Dodge the drones. Gather the star shards.', VIEW_W / 2, 448);
  ctx.fillStyle = COLORS.accent;
  ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Press Enter or click to launch', VIEW_W / 2, 492);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '400 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Arrows / WASD / mouse to fly - Space to fire - P pauses', VIEW_W / 2, 522);
  ctx.textAlign = 'left';
}

function drawPaused(ctx) {
  panel(ctx, 360, 170);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '800 40px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2 + 4);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '400 17px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Press P to resume', VIEW_W / 2, VIEW_H / 2 + 38);
  ctx.textAlign = 'left';
}

function drawGameOver(ctx, world) {
  panel(ctx, 560, 360);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.danger;
  ctx.font = '800 52px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('GAME OVER', VIEW_W / 2, 268);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '400 19px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('The starfall broke through the line.', VIEW_W / 2, 306);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '700 30px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`FINAL SCORE  ${world.finalScore}`, VIEW_W / 2, 362);
  ctx.fillStyle = COLORS.gold;
  ctx.font = '600 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`Reached wave ${world.wave} - ${world.shardsHeld} star shards gathered`, VIEW_W / 2, 398);
  ctx.fillStyle = COLORS.accent;
  ctx.font = '700 21px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Press Enter or click to fly again', VIEW_W / 2, 452);
  ctx.textAlign = 'left';
}

function drawWaveBanner(ctx, world) {
  ctx.save();
  ctx.globalAlpha = Math.min(1, world.banner);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '800 44px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`WAVE ${world.wave}`, VIEW_W / 2, 150);
  ctx.restore();
  ctx.textAlign = 'left';
}

export { MAX_LIVES };
