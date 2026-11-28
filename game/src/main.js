// Lullock — the session: one slow rotating puzzle that dims and quiets
// and ends on a short breathing cue. No score, no timer, no fail state.

import { newPuzzle, turnRing, checkSettled, dimProgress, updatePuzzle } from './puzzle.js';
import { Lullaby } from './audio.js';
import { render, makeStars } from './render.js';
import { attachInput } from './input.js';
import { newBreath, maybeStartBreath, updateBreath } from './breath.js';
import { shotState } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const query = new URLSearchParams(location.search);
const shot = shotState(query);

let puzzle = shot ? shot.puzzle : newPuzzle(Date.now() % 2147483647);
let breath = shot ? shot.breath : newBreath();
let phase = shot ? shot.phase : 'play';
let dim = shot ? shot.dim : 0;
const stars = makeStars(7, 90);
const lullaby = new Lullaby();

let settledCount = puzzle.rings.filter((r) => r.settled).length;

function geometry() {
  const w = canvas.width;
  const h = canvas.height;
  return { cx: w / 2, cy: h * 0.52, dialR: Math.min(w, h) * 0.36 };
}

function announce(text) {
  status.textContent = text;
}

const input = attachInput(canvas, {
  puzzle: () => puzzle,
  center: () => geometry(),
  wake: () => lullaby.start(),
  onTurn: (index, delta, dt) => {
    turnRing(puzzle, index, delta, dt);
    const settled = checkSettled(puzzle, index);
    if (settled) {
      settledCount = puzzle.rings.filter((r) => r.settled).length;
      lullaby.chime(puzzle.rings[index].def.note);
      if (settledCount === 3) announce('All three rings are home. Rest now — breathe with the circle.');
      else announce(`Ring ${settledCount} of 3 settled. The night grows a little dimmer.`);
    }
  },
  onSelect: (index) => announce(`Ring ${index + 1} selected. Use the arrow keys to turn it slowly.`),
  onReset: () => reset(),
});

function reset() {
  puzzle = newPuzzle(Date.now() % 2147483647);
  breath = newBreath();
  phase = 'play';
  dim = 0;
  settledCount = 0;
  announce('A new night begins. Drag a ring, slowly.');
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', resize);
resize();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  input.update(dt);
  updatePuzzle(puzzle, dt);

  // The night deepens smoothly as the rings come home; the hum quiets
  // with it. Both move gradually, never in a jump.
  const targetDim = dimProgress(puzzle);
  dim += (targetDim - dim) * Math.min(1, dt * 0.8);
  lullaby.setDim(dim);

  if (phase === 'play' && puzzle.done) {
    if (maybeStartBreath(breath, puzzle.doneAt, now)) {
      phase = 'breath';
      announce('Breathe in… and out. Three slow breaths.');
    }
  }
  if (phase === 'breath') {
    const next = updateBreath(breath, now);
    if (next === 'done') {
      phase = 'done';
      lullaby.fadeOut();
      announce('Goodnight. Press R to begin again, or simply close your eyes.');
    }
  }

  render(ctx, innerWidth, innerHeight, {
    puzzle,
    stars,
    dim,
    time: now / 1000,
    phase,
    breath,
  });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
