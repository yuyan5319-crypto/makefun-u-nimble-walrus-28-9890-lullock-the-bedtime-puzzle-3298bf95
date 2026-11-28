// Lullock — input: drag a ring with the pointer, or turn the selected
// ring with the arrow keys. Dragging is deliberately unhurried: the dial
// caps how fast a ring may turn, so even a quick flick stays gentle.

import { turnRing, nudgeRing, wrapAngle } from './puzzle.js';
import { KEY_SPEED } from './config.js';

// Which ring lies under a point, by distance from the dial's centre.
// Returns the ring index, or -1 when the point is between rings.
export function ringAt(puzzle, cx, cy, dialR, x, y) {
  const dx = x - cx;
  const dy = y - cy;
  const dist = Math.sqrt(dx * dx + dy * dy) / dialR;
  let best = -1;
  let bestGap = Infinity;
  for (let i = 0; i < puzzle.rings.length; i++) {
    const gap = Math.abs(dist - puzzle.rings[i].def.radius);
    if (gap < bestGap) {
      bestGap = gap;
      best = i;
    }
  }
  return bestGap < 0.12 ? best : -1;
}

export function attachInput(canvas, hooks) {
  let dragging = -1;
  let lastAngle = 0;
  let lastTime = 0;
  let selected = 0;
  const keys = new Set();

  const angleOf = (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    return { x, y, angle: Math.atan2(y - hooks.center().cy, x - hooks.center().cx) };
  };

  canvas.addEventListener('pointerdown', (e) => {
    hooks.wake();
    const { x, y, angle } = angleOf(e);
    const c = hooks.center();
    const hit = ringAt(hooks.puzzle(), c.cx, c.cy, c.dialR, x, y);
    if (hit >= 0) {
      dragging = hit;
      selected = hit;
      lastAngle = angle;
      lastTime = performance.now();
      canvas.setPointerCapture(e.pointerId);
      canvas.classList.add('dragging');
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (dragging < 0) return;
    const { angle } = angleOf(e);
    const now = performance.now();
    const dt = Math.max(0.001, (now - lastTime) / 1000);
    const delta = wrapAngle(angle - lastAngle);
    hooks.onTurn(dragging, delta, dt);
    lastAngle = angle;
    lastTime = now;
  });

  const endDrag = () => {
    dragging = -1;
    canvas.classList.remove('dragging');
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (e) => {
    if (e.key === 'r' || e.key === 'R') {
      hooks.onReset();
      return;
    }
    if (e.key === '1' || e.key === '2' || e.key === '3') {
      selected = Number(e.key) - 1;
      hooks.onSelect(selected);
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      hooks.wake();
      keys.add(e.key);
    }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key));
  window.addEventListener('blur', () => keys.clear());

  // Held arrow keys turn the selected ring, slowly and steadily.
  function update(dt) {
    if (keys.has('ArrowLeft')) nudgeRing(hooks.puzzle(), selected, -1, dt);
    if (keys.has('ArrowRight')) nudgeRing(hooks.puzzle(), selected, 1, dt);
  }

  return { update, get selected() { return selected; } };
}
