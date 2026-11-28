// Lullock — screenshot states. The dossier's screenshots are real renders
// of this code in a browser, taken by opening the page with ?shot=…:
//   ?shot=start   the dial fresh, night still bright
//   ?shot=dimmed  two rings home, the third nearly there, night deepened
//   ?shot=breath  the closing breathing cue, night at its dimmest
// Without ?shot the game simply starts fresh, as a player would find it.

import { newPuzzle } from './puzzle.js';
import { newBreath } from './breath.js';

export function shotState(query) {
  const shot = query.get('shot');
  const seed = Number(query.get('seed') || 7);
  if (!shot) return null;

  const puzzle = newPuzzle(seed);
  const breath = newBreath();
  if (shot === 'start') {
    return { puzzle, breath, phase: 'play', dim: 0.05 };
  }
  if (shot === 'dimmed') {
    // Two rings home, the third turned most of the way: the night has
    // deepened but the session is not yet over.
    puzzle.rings[0].angle = 0;
    puzzle.rings[0].settled = true;
    puzzle.rings[1].angle = 0;
    puzzle.rings[1].settled = true;
    puzzle.rings[2].angle = 0.35;
    return { puzzle, breath, phase: 'play', dim: 0.72 };
  }
  if (shot === 'breath') {
    for (const ring of puzzle.rings) {
      ring.angle = 0;
      ring.settled = true;
    }
    puzzle.done = true;
    breath.active = true;
    breath.startedAt = performance.now() - 9000;
    breath.breathIndex = 1;
    breath.phase01 = 0.25;
    breath.label = 'breathe in…';
    return { puzzle, breath, phase: 'breath', dim: 0.95 };
  }
  return null;
}
