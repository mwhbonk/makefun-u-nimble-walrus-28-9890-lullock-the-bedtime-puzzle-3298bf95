// LullabyAudio: everything the session sounds like, synthesised live
// with WebAudio — no audio files, no network. A low two-note drone
// hums underneath; each settled ring answers with one soft chime.
// The master gain follows the session's dusk: as the scene dims, the
// sound quiets with it, smoothly, never in a jump.

export class LullabyAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.droneGain = null;
    this.enabled = false;
    this.volume = 1; // 1 at the bright opening, fading toward 0.22 by night
  }

  // Browsers only let sound start after a gesture, so the first drag
  // or key press wakes the drone. Until then the session is silent.
  ensureStarted() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext ?? window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(this.ctx.destination);
    this.enabled = true;

    // Two detuned low sines, a fifth apart, barely there.
    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.value = 0.05;
    this.droneGain.connect(this.master);
    for (const [freq, detune] of [[110, -4], [164.81, 3]]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.detune.value = detune;
      osc.connect(this.droneGain);
      osc.start();
    }
    // Fade the drone in over four slow seconds.
    this.master.gain.linearRampToValueAtTime(
      0.9 * this.volume,
      this.ctx.currentTime + 4,
    );
  }

  // The session's quieting: dusk 0 is full volume, dusk 1 is a whisper.
  setDusk(dusk) {
    this.volume = 1 - 0.78 * dusk;
    if (!this.ctx || !this.master) return;
    this.master.gain.linearRampToValueAtTime(
      0.9 * this.volume,
      this.ctx.currentTime + 1.5,
    );
  }

  // One soft chime when a ring settles: a high sine that decays slowly.
  chime(step) {
    if (!this.ctx || !this.master) return;
    const freq = [523.25, 440, 392][step % 3];
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const t = this.ctx.currentTime;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.22 * this.volume, t + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + 3.4);
  }

  // The breathing cue hums one low note per breath, in and out.
  breathNote(rising) {
    if (!this.ctx || !this.master) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = rising ? 220 : 196;
    const t = this.ctx.currentTime;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.10 * this.volume, t + 1.2);
    gain.gain.linearRampToValueAtTime(0.0001, t + 4.5);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + 4.6);
  }

  toggle() {
    if (!this.ctx) {
      this.ensureStarted();
      return true;
    }
    this.enabled = !this.enabled;
    const target = this.enabled ? 0.9 * this.volume : 0;
    this.master.gain.linearRampToValueAtTime(
      target,
      this.ctx.currentTime + 0.8,
    );
    return this.enabled;
  }
}
