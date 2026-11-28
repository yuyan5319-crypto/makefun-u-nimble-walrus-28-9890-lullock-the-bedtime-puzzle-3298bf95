// Lullock — the closing breathing cue. Once every ring is home the dial
// rests, the hum fades, and three slow breaths close the session: four
// seconds in, four seconds out, a soft circle swelling and settling with
// each one. Then the night says goodnight.

import { BREATH_COUNT, BREATH_SECONDS, BREATH_DELAY_SECONDS } from './config.js';

export function newBreath() {
  return {
    active: false,
    startedAt: 0,
    breathIndex: 0,
    phase01: 0,
    label: 'breathe in…',
    finished: false,
  };
}

// Begin the cue once the dial has rested for a short, quiet pause.
export function maybeStartBreath(breath, puzzleDoneAt, now) {
  if (breath.active || breath.finished) return false;
  if (puzzleDoneAt > 0 && now - puzzleDoneAt >= BREATH_DELAY_SECONDS * 1000) {
    breath.active = true;
    breath.startedAt = now;
    breath.breathIndex = 0;
    breath.label = 'breathe in…';
    return true;
  }
  return false;
}

// Advance the cue. Returns 'breath' while it runs, 'done' when the last
// breath has ended. Each breath is one slow in-and-out: the first half
// swells the circle ("breathe in…"), the second half lets it settle
// ("…and out").
export function updateBreath(breath, now) {
  if (!breath.active) return breath.finished ? 'done' : 'play';
  const elapsed = (now - breath.startedAt) / 1000;
  const total = BREATH_COUNT * BREATH_SECONDS;
  if (elapsed >= total) {
    breath.active = false;
    breath.finished = true;
    return 'done';
  }
  const within = elapsed % BREATH_SECONDS;
  breath.breathIndex = Math.floor(elapsed / BREATH_SECONDS);
  breath.phase01 = within / BREATH_SECONDS;
  breath.label = within < BREATH_SECONDS / 2 ? 'breathe in…' : '…and out';
  return 'breath';
}
