// Lullock — drawing: the whole scene is painted on one canvas, in soft
// low-contrast dusk colours. The sky, the moon and the dial dim smoothly
// as `dim` (0 to 1) grows; nothing ever jumps in brightness.

import {
  SKY_TOP_OPEN, SKY_BOTTOM_OPEN, SKY_TOP_DIM, SKY_BOTTOM_DIM,
  MOON, MOON_GLOW, STAR, STAR_DIM, GUIDE, RING_LINE, TEXT, TEXT_FAINT,
} from './config.js';
import { wrapAngle } from './puzzle.js';

// Blend two hex colours by t (0 = a, 1 = b).
export function mix(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const out = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${out[0]},${out[1]},${out[2]})`;
}

// The fixed stars behind the dial, placed once per session from a seed.
export function makeStars(seed, count) {
  let s = (seed * 7919 + 13) >>> 0 || 7;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({ x: rand(), y: rand(), r: 0.6 + rand() * 1.4, tw: rand() * Math.PI * 2 });
  }
  return stars;
}

function drawSky(ctx, w, h, dim, time) {
  const top = mix(SKY_TOP_OPEN, SKY_TOP_DIM, dim);
  const bottom = mix(SKY_BOTTOM_OPEN, SKY_BOTTOM_DIM, dim);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  return { top, bottom };
}

function drawStars(ctx, w, h, stars, dim, time) {
  for (const s of stars) {
    const twinkle = 0.55 + 0.45 * Math.sin(time * 0.4 + s.tw);
    ctx.globalAlpha = (0.75 - dim * 0.55) * twinkle;
    ctx.fillStyle = '#e8e2c8';
    ctx.beginPath();
    ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawMoon(ctx, cx, cy, dialR, dim, time) {
  const glow = ctx.createRadialGradient(cx, cy, dialR * 0.2, cx, cy, dialR * 1.5);
  glow.addColorStop(0, mix(MOON_GLOW, '#20264a', dim));
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.5 - dim * 0.3;
  ctx.fillStyle = glow;
  ctx.fillRect(cx - dialR * 1.6, cy - dialR * 1.6, dialR * 3.2, dialR * 3.2);
  ctx.globalAlpha = 1;

  // The moon itself: a soft disc with two sleepy craters.
  ctx.fillStyle = mix(MOON, '#6b6a7d', dim * 0.85);
  ctx.beginPath();
  ctx.arc(cx, cy, dialR * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = mix('#d9cba6', '#55546a', dim * 0.85);
  ctx.beginPath();
  ctx.arc(cx - dialR * 0.1, cy - dialR * 0.06, dialR * 0.055, 0, Math.PI * 2);
  ctx.arc(cx + dialR * 0.12, cy + dialR * 0.1, dialR * 0.04, 0, Math.PI * 2);
  ctx.fill();
  // Closed, sleeping eyes and a small smile on the moon.
  ctx.strokeStyle = mix('#8a7a55', '#3c3b52', dim * 0.85);
  ctx.lineWidth = Math.max(1.5, dialR * 0.012);
  ctx.lineCap = 'round';
  for (const ex of [-0.11, 0.11]) {
    ctx.beginPath();
    ctx.arc(cx + ex * dialR, cy - dialR * 0.02, dialR * 0.045, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(cx, cy + dialR * 0.08, dialR * 0.06, Math.PI * 0.2, Math.PI * 0.8);
  ctx.stroke();
}

// One ring: its faint circle, its guide marks, and its star petals.
function drawRing(ctx, cx, cy, dialR, ring, dim) {
  const r = ring.def.radius * dialR;
  const glow = ring.settleGlow;
  ctx.strokeStyle = mix(RING_LINE, '#2c3157', dim);
  ctx.lineWidth = Math.max(1, dialR * 0.006);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  // Guide marks: the faint outline each petal must meet.
  for (let i = 0; i < ring.def.petals; i++) {
    const a = (i / ring.def.petals) * Math.PI * 2 - Math.PI / 2;
    const gx = cx + Math.cos(a) * r;
    const gy = cy + Math.sin(a) * r;
    ctx.strokeStyle = mix(GUIDE, '#33385e', dim);
    ctx.lineWidth = Math.max(1, dialR * 0.005);
    ctx.beginPath();
    ctx.arc(gx, gy, dialR * 0.028, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Star petals, turned with the ring.
  for (let i = 0; i < ring.def.petals; i++) {
    const a = (i / ring.def.petals) * Math.PI * 2 - Math.PI / 2 + ring.angle;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    const settled = ring.settled;
    const petalR = dialR * (settled ? 0.034 : 0.026) + glow * dialR * 0.012;
    ctx.fillStyle = settled
      ? mix(STAR, '#a08a58', dim * 0.6)
      : mix(STAR, STAR_DIM, dim * 0.7);
    ctx.globalAlpha = settled ? 1 : 0.9 - dim * 0.25;
    drawStar(ctx, px, py, petalR);
    ctx.globalAlpha = 1;
  }
}

// A small four-point star.
function drawStar(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.38;
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawWords(ctx, w, h, cx, dialR, dim, phase) {
  ctx.textAlign = 'center';
  ctx.fillStyle = mix(TEXT, '#6f6c85', dim * 0.8);
  ctx.font = `300 ${Math.round(h * 0.045)}px Georgia, 'Times New Roman', serif`;
  ctx.fillText('Lullock', cx, h * 0.09);
  ctx.fillStyle = mix(TEXT_FAINT, '#55526b', dim * 0.8);
  ctx.font = `300 ${Math.round(h * 0.02)}px Georgia, 'Times New Roman', serif`;
  if (phase === 'play') {
    ctx.fillText('drag a ring, slowly — line each star up with its faint ring', cx, h * 0.94);
  } else if (phase === 'breath') {
    // No caption down here: the breathing circle itself carries the cue,
    // and a second copy of the words would only clutter the quiet.
    ctx.fillText('three slow breaths, then goodnight', cx, h * 0.94);
  } else if (phase === 'done') {
    ctx.fillText('goodnight — press R to begin again, or simply close your eyes', cx, h * 0.94);
  }
}

// The breathing cue: one large soft circle that swells as you breathe in
// and settles as you breathe out, over eight slow seconds a breath.
export function drawBreath(ctx, cx, cy, dialR, phase01, label) {
  const eased = 0.5 - 0.5 * Math.cos(phase01 * Math.PI * 2);
  const r = dialR * (0.42 + 0.26 * eased);
  const glow = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 1.4);
  glow.addColorStop(0, 'rgba(232, 200, 122, 0.28)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - r * 1.5, cy - r * 1.5, r * 3, r * 3);
  ctx.strokeStyle = 'rgba(232, 214, 160, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ddd3b4';
  ctx.textAlign = 'center';
  ctx.font = `300 ${Math.round(dialR * 0.11)}px Georgia, 'Times New Roman', serif`;
  ctx.fillText(label, cx, cy + dialR * 0.04);
}

// Paint one frame. `phase` is 'play', 'breath' or 'done'; `breath` carries
// the breathing cue's progress (0..1 within a breath) and its label.
export function render(ctx, w, h, state) {
  const { puzzle, stars, dim, time, phase, breath } = state;
  const cx = w / 2;
  const cy = h * 0.52;
  const dialR = Math.min(w, h) * 0.36;

  drawSky(ctx, w, h, dim, time);
  drawStars(ctx, w, h, stars, dim, time);
  drawMoon(ctx, cx, cy, dialR, dim, time);
  for (const ring of puzzle.rings) drawRing(ctx, cx, cy, dialR, ring, dim);
  if (phase !== 'play') {
    drawBreath(ctx, cx, cy, dialR, breath.phase01, breath.label);
  }
  drawWords(ctx, w, h, cx, dialR, dim, phase);
  return { cx, cy, dialR };
}
