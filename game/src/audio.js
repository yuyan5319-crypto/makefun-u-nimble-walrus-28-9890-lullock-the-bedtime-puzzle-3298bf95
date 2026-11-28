// Lullock — sound: a low, soft hum that quiets as the night deepens,
// and one warm note when a ring settles. Everything is synthesised with
// the Web Audio API; no audio file is loaded, and nothing ever plays loud.
// Sound starts only after the player's first gesture, as browsers require.

import { HUM_VOLUME_OPEN, HUM_VOLUME_DIM } from './config.js';

export class Lullaby {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.humOscA = null;
    this.humOscB = null;
    this.started = false;
  }

  // Begin the hum on the player's first gesture. Safe to call repeatedly.
  start() {
    if (this.started) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0;
      this.master.connect(this.ctx.destination);

      // Two low sines, a fifth apart and slightly detuned, through a low
      // pass so the hum stays round and sleepy, never buzzy.
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      filter.connect(this.master);

      this.humOscA = this.ctx.createOscillator();
      this.humOscA.type = 'sine';
      this.humOscA.frequency.value = 110;
      this.humOscA.connect(filter);
      this.humOscB = this.ctx.createOscillator();
      this.humOscB.type = 'sine';
      this.humOscB.frequency.value = 164.81;
      this.humOscB.connect(filter);
      this.humOscA.start();
      this.humOscB.start();

      // Fade the hum in slowly: no sudden sound when the session begins.
      this.master.gain.linearRampToValueAtTime(HUM_VOLUME_OPEN, this.ctx.currentTime + 3);
      this.started = true;
    } catch {
      // No audio on this machine: the game plays just as well in silence.
      this.ctx = null;
    }
  }

  // The hum quiets gradually as the night deepens: `dim` runs 0 to 1.
  setDim(dim) {
    if (!this.ctx || !this.master) return;
    const target = HUM_VOLUME_OPEN + (HUM_VOLUME_DIM - HUM_VOLUME_OPEN) * dim;
    this.master.gain.setTargetAtTime(target, this.ctx.currentTime, 1.2);
  }

  // One warm note when a ring settles: a sine that blooms and fades over
  // three slow seconds, never louder than a whisper.
  chime(freq) {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.12, t + 0.4);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 3);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + 3.1);
  }

  // When the breathing cue ends, the hum fades out altogether.
  fadeOut() {
    if (!this.ctx || !this.master) return;
    this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 2.5);
  }
}
