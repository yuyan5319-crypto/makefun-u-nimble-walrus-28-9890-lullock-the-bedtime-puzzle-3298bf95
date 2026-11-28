// Lullock — shared constants: palette, rings and the pace of the night.
// Everything here is a calm, low-contrast dusk; nothing in the session
// ever moves fast, flashes or startles.

// The night sky, from the brighter opening to the dim end.
export const SKY_TOP_OPEN = '#2a3160';
export const SKY_BOTTOM_OPEN = '#141832';
export const SKY_TOP_DIM = '#0b0e22';
export const SKY_BOTTOM_DIM = '#060712';

export const MOON = '#f2e7c8';
export const MOON_GLOW = '#e8d9a8';
export const STAR = '#e8c87a';
export const STAR_DIM = '#8a7f63';
export const GUIDE = '#5d6390';
export const RING_LINE = '#4a5078';
export const TEXT = '#d9d4c2';
export const TEXT_FAINT = '#8f8aa0';

// One ring of the dial: its radius (fraction of the dial radius), how many
// star petals it carries, and the note it hums when it settles.
export const RINGS = [
  { radius: 0.52, petals: 5, note: 392.0 },
  { radius: 0.74, petals: 7, note: 329.63 },
  { radius: 0.94, petals: 9, note: 261.63 },
];

// How close a ring must be to home before it settles (radians).
export const SETTLE_WINDOW = 0.1;
// The slowest a drag may turn a ring (radians per second): the piece turns
// at a gentle pace, never whipped around.
export const MAX_DRAG_SPEED = 0.85;
// Keyboard turning speed, slower still.
export const KEY_SPEED = 0.3;
// How long the breathing cue lasts: three slow breaths, eight seconds each.
export const BREATH_COUNT = 3;
export const BREATH_SECONDS = 8;
// Pause between the last ring settling and the breathing cue beginning.
export const BREATH_DELAY_SECONDS = 1.6;

// The hum starts soft and quiets as the night deepens.
export const HUM_VOLUME_OPEN = 0.16;
export const HUM_VOLUME_DIM = 0.035;
