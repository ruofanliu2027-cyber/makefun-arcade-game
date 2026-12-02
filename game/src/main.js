// Starfall Defender - entry point. Wires the canvas, input and audio to
// the world simulation and runs the frame loop. Handles the screen flow:
// title -> playing <-> paused -> game over -> title/restart, plus the
// staged ?shot= scenes used for screenshots.

import { createWorld, startRun, updateWorld } from './world.js';
import { drawWorld } from './render.js';
import { attachInput, wasPressed, pointer, clearPresses } from './input.js';
import { readShotRequest, stageShot } from './shots.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('screen');
const ctx = canvas.getContext('2d');

attachInput(canvas);

const shot = readShotRequest();
const world = createWorld(shot ? shot.seed : 20261201);
if (shot) stageShot(world, shot.name, shot.seed);

let last = performance.now();
let shotFrozen = Boolean(shot);

function frame(now) {
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.05) dt = 0.05; // a stalled tab must not teleport the world

  if (!shotFrozen) {
    handleScreenKeys();
    updateWorld(world, dt);
  }
  drawWorld(ctx, world);
  requestAnimationFrame(frame);
}

function handleScreenKeys() {
  if (wasPressed('m') || wasPressed('M')) sfx.toggleMute();

  if (world.mode === 'title') {
    if (wasPressed('Enter') || wasPressed('pointer')) {
      sfx.unlock();
      startRun(world);
    }
    return;
  }
  if (world.mode === 'over') {
    if (wasPressed('Enter') || wasPressed('pointer')) {
      sfx.unlock();
      startRun(world);
    }
    return;
  }
  if (wasPressed('p') || wasPressed('P') || wasPressed('Escape')) {
    world.mode = world.mode === 'paused' ? 'playing' : 'paused';
    clearPresses();
  }
}

requestAnimationFrame(frame);
