// RingPuzzle: the one slow rotating puzzle at the heart of Lullock.
// Three concentric rings turn around a sleepy moon. Each ring carries
// fireflies; drag a ring (or nudge it with the arrow keys) until every
// firefly sits on the faint constellation thread. Near the mark, the
// ring glides home on its own and settles with a chime. There is no
// wrong move: a ring can always be turned again, and nothing is timed.

import { RINGS, SETTLE_EASE, SETTLE_WINDOW } from './config.js';

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export class RingPuzzle {
  constructor() {
    // Rings start scattered, far from their threads, so the first turn
    // is a real one — but never more than a gentle half-turn away.
    this.rings = RINGS.map((def, i) => ({
      ...def,
      angle: def.target + Math.PI * (0.55 + 0.18 * i),
      settled: false,
      settling: false,
    }));
    this.settledCount = 0;
    this.onSettle = null; // called with the ring index when one settles
  }

  get activeRing() {
    return this.rings.find((r) => !r.settled) ?? null;
  }

  get allSettled() {
    return this.settledCount >= this.rings.length;
  }

  // The ring whose circle the pointer is nearest to (within a band).
  ringAt(x, y, cx, cy, scale) {
    const dist = Math.hypot(x - cx, y - cy) / scale;
    let best = null;
    let bestGap = 0.075;
    for (const ring of this.rings) {
      if (ring.settled) continue;
      const gap = Math.abs(dist - ring.radius);
      if (gap < bestGap) {
        bestGap = gap;
        best = ring;
      }
    }
    return best ?? this.activeRing;
  }

  // Turn a ring by a small delta, in radians. Drags are scaled down
  // so the piece always turns at a gentle pace, however fast the hand.
  turn(ring, delta) {
    if (!ring || ring.settled) return;
    ring.angle += delta * 0.45;
    ring.settling = false;
  }

  // Nudge the active ring with the keyboard: one slow step per press.
  nudge(delta) {
    const ring = this.activeRing;
    if (!ring) return;
    ring.angle += delta;
    ring.settling = false;
  }

  // Each frame: rings near their thread glide home and settle.
  update(dt) {
    for (let i = 0; i < this.rings.length; i++) {
      const ring = this.rings[i];
      if (ring.settled) continue;
      const diff = angleDiff(ring.target, ring.angle);
      if (Math.abs(diff) < SETTLE_WINDOW) {
        ring.settling = true;
        ring.angle += diff * Math.min(1, SETTLE_EASE * dt);
        if (Math.abs(angleDiff(ring.target, ring.angle)) < 0.004) {
          ring.angle = ring.target;
          ring.settled = true;
          ring.settling = false;
          this.settledCount += 1;
          if (this.onSettle) this.onSettle(i);
        }
      }
    }
  }

  // Firefly positions on a ring, evenly spaced around its circle.
  fireflies(ring) {
    const out = [];
    for (let k = 0; k < ring.fireflies; k++) {
      const a = ring.angle + (k * Math.PI * 2) / ring.fireflies;
      out.push(a);
    }
    return out;
  }

  // How far this ring still is from its thread, 0 when settled.
  distance(ring) {
    return Math.abs(angleDiff(ring.target, ring.angle));
  }
}
