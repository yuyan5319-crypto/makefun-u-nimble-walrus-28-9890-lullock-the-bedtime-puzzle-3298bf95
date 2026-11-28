// Lullock — the puzzle itself: three rings on a moon dial.
// Each ring turns slowly under the player's hand. When a ring's star petals
// line up with their faint guide marks it settles with a soft click and
// stays put. There is no score, no timer and no fail state: settling is
// the whole game, and the night dims as the rings come home.

import { RINGS, SETTLE_WINDOW } from './config.js';

// Wrap an angle into (-PI, PI].
export function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a <= -Math.PI) a += Math.PI * 2;
  return a;
}

// A fresh dial: every ring starts turned away from home by a random amount,
// far enough that the player has something gentle to do, close enough that
// no ring is a chore. Seeded so screenshots can replay the same dial.
export function newPuzzle(seed) {
  let s = seed >>> 0 || 1;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  return {
    rings: RINGS.map((def) => {
      const offset = (0.9 + rand() * 1.6) * (rand() < 0.5 ? -1 : 1);
      return {
        def,
        angle: offset,
        velocity: 0,
        settled: false,
        settleGlow: 0,
      };
    }),
    done: false,
    doneAt: 0,
  };
}

// Turn a ring by `delta` radians, keeping the pace gentle: a fast flick of
// the hand is eased down to the dial's slow turning speed.
export function turnRing(puzzle, index, delta, dt) {
  const ring = puzzle.rings[index];
  if (!ring || ring.settled) return;
  const maxStep = 0.85 * Math.max(dt, 0.001);
  const step = Math.max(-maxStep, Math.min(maxStep, delta));
  ring.angle = wrapAngle(ring.angle + step);
  ring.velocity = step / Math.max(dt, 0.001);
  checkSettled(puzzle, index);
}

// Nudge a ring from the keyboard: a slow, steady turn.
export function nudgeRing(puzzle, index, direction, dt) {
  turnRing(puzzle, index, direction * 0.3 * dt, dt);
}

// A ring settles when it rests close to home. It eases into place rather
// than snapping: the last little turn is the dial's own.
export function checkSettled(puzzle, index) {
  const ring = puzzle.rings[index];
  if (ring.settled) return false;
  if (Math.abs(wrapAngle(ring.angle)) < SETTLE_WINDOW) {
    ring.angle = 0;
    ring.velocity = 0;
    ring.settled = true;
    ring.settleGlow = 1;
    if (puzzle.rings.every((r) => r.settled)) {
      puzzle.done = true;
      puzzle.doneAt = performance.now();
    }
    return true;
  }
  return false;
}

// How far the night has deepened, 0 at the start and 1 when every ring is
// home. It grows smoothly as rings approach home, so the dimming never
// jumps: a ring halfway home has already dimmed the sky halfway.
export function dimProgress(puzzle) {
  let sum = 0;
  for (const ring of puzzle.rings) {
    const closeness = 1 - Math.min(Math.abs(wrapAngle(ring.angle)) / Math.PI, 1);
    sum += ring.settled ? 1 : closeness * closeness;
  }
  return sum / puzzle.rings.length;
}

// The dial's slow drift: rings the player is not touching ease a hair
// toward rest, so the piece never feels frozen between turns.
export function updatePuzzle(puzzle, dt) {
  for (const ring of puzzle.rings) {
    if (ring.settleGlow > 0) ring.settleGlow = Math.max(0, ring.settleGlow - dt * 0.5);
    if (!ring.settled) ring.velocity *= Math.max(0, 1 - dt * 4);
  }
}
