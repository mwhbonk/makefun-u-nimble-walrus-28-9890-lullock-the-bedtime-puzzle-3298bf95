// BreathingCue: the short closing of a Lullock session.
// Four slow breaths — in for four seconds, out for six — shown as one
// circle that grows as you breathe in and shrinks as you breathe out,
// with the words underneath. Then the room rests on "Sleep well."
// Nothing to win, nothing to press: just breathe, and let it end.

import {
  BREATHS,
  BREATH_IN_SECONDS,
  BREATH_OUT_SECONDS,
} from './config.js';

export class BreathingCue {
  constructor(onBreath) {
    this.onBreath = onBreath ?? null; // called (rising) at each breath's start
    this.elapsed = 0;
    this.started = false;
    this.done = false;
    this.lastPhase = -1;
  }

  get totalSeconds() {
    return BREATHS * (BREATH_IN_SECONDS + BREATH_OUT_SECONDS);
  }

  start() {
    this.started = true;
    this.elapsed = 0;
  }

  update(dt) {
    if (!this.started || this.done) return;
    this.elapsed += dt;
    const cycle = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;
    const phase = Math.floor(this.elapsed / cycle);
    if (phase !== this.lastPhase && phase < BREATHS) {
      this.lastPhase = phase;
      if (this.onBreath) this.onBreath(true);
    }
    if (this.elapsed >= this.totalSeconds) this.done = true;
  }

  // 0..1 within the current breath: which way, and how far through.
  current() {
    const cycle = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;
    const t = this.elapsed % cycle;
    if (t < BREATH_IN_SECONDS) {
      return { rising: true, p: t / BREATH_IN_SECONDS };
    }
    return { rising: false, p: (t - BREATH_IN_SECONDS) / BREATH_OUT_SECONDS };
  }

  get breathNumber() {
    const cycle = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;
    return Math.min(BREATHS, Math.floor(this.elapsed / cycle) + 1);
  }

  get words() {
    if (this.done) return 'Sleep well.';
    const { rising } = this.current();
    return rising ? 'breathe in…' : 'breathe out…';
  }
}
