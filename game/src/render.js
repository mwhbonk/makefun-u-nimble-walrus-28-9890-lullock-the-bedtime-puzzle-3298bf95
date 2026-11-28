// render: everything Lullock looks like, drawn on one canvas.
// A low-contrast indigo night: seeded stars, a sleepy moon with
// closed eyes, three thin rings with fireflies, and one faint golden
// thread per ring to line up with. The dusk value (0 bright opening,
// 1 near-dark end) dims the whole scene smoothly: the sky deepens,
// the stars fade, the moon softens — never a sudden jump in light.

import { PALETTE, STAR_COUNT, STAR_SEED } from './config.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function mix(c1, c2, t) {
  return [
    Math.round(c1[0] + (c2[0] - c1[0]) * t),
    Math.round(c1[1] + (c2[1] - c1[1]) * t),
    Math.round(c1[2] + (c2[2] - c1[2]) * t),
  ];
}

const NIGHT_TOP = [5, 7, 20];
const NIGHT_BOTTOM = [10, 10, 28];

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    const rand = mulberry32(STAR_SEED);
    this.stars = Array.from({ length: STAR_COUNT }, () => ({
      x: rand(),
      y: rand() * 0.85,
      r: 0.5 + rand() * 1.3,
      twinkle: rand() * Math.PI * 2,
    }));
  }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.floor(window.innerWidth * dpr);
    this.canvas.height = Math.floor(window.innerHeight * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.cx = this.w / 2;
    this.cy = this.h / 2 - this.h * 0.03;
    this.scale = Math.min(this.w, this.h) * 0.5;
  }

  draw(state, time) {
    const { ctx, w, h } = this;
    const dusk = state.dusk;
    const top = mix(PALETTE.skyTop, NIGHT_TOP, dusk);
    const bottom = mix(PALETTE.skyBottom, NIGHT_BOTTOM, dusk);
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, `rgb(${top[0]},${top[1]},${top[2]})`);
    sky.addColorStop(1, `rgb(${bottom[0]},${bottom[1]},${bottom[2]})`);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    this.drawStars(dusk, time);
    if (state.phase === 'breath') {
      this.drawBreath(state, time);
    } else {
      this.drawMoon(state, dusk);
      this.drawRings(state, dusk, time);
      this.drawTitle(state, dusk);
    }
  }

  drawStars(dusk, time) {
    const { ctx, w, h } = this;
    const alpha = 0.85 * (1 - 0.55 * dusk);
    for (const s of this.stars) {
      const tw = 0.75 + 0.25 * Math.sin(time * 0.4 + s.twinkle);
      ctx.globalAlpha = alpha * tw;
      ctx.fillStyle = '#dfe6ff';
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawMoon(state, dusk) {
    const { ctx, cx, cy, scale } = this;
    const r = scale * 0.13 * (1 - 0.08 * dusk);
    ctx.save();
    ctx.globalAlpha = 1 - 0.35 * dusk;
    ctx.fillStyle = PALETTE.moonGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.moon;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    // Closed, sleepy eyes and a small calm mouth.
    ctx.strokeStyle = 'rgba(60, 48, 70, 0.75)';
    ctx.lineWidth = Math.max(1.5, r * 0.045);
    ctx.lineCap = 'round';
    for (const dx of [-r * 0.36, r * 0.36]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy - r * 0.12, r * 0.16, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(cx, cy + r * 0.28, r * 0.18, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.restore();
  }

  drawRings(state, dusk, time) {
    const { ctx, cx, cy, scale } = this;
    const puzzle = state.puzzle;
    for (const ring of puzzle.rings) {
      const R = ring.radius * scale;
      const dim = 1 - 0.45 * dusk;
      // The faint golden thread: the mark to line the fireflies up with.
      ctx.save();
      ctx.globalAlpha = (ring.settled ? 0.85 : 0.5) * dim;
      ctx.strokeStyle = PALETTE.thread;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([2, 9]);
      ctx.beginPath();
      ctx.arc(cx, cy, R, ring.target - 0.5, ring.target + 0.5);
      ctx.stroke();
      ctx.setLineDash([]);
      // The ring itself.
      ctx.globalAlpha = (ring.settled ? 0.55 : 0.8) * dim;
      ctx.strokeStyle = PALETTE.ringLine;
      ctx.lineWidth = ring.settling ? 3 : 2;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();
      // Fireflies riding the ring.
      for (const a of puzzle.fireflies(ring)) {
        const fx = cx + Math.cos(a) * R;
        const fy = cy + Math.sin(a) * R;
        const pulse = 0.8 + 0.2 * Math.sin(time * 1.6 + a * 3);
        const glow = ctx.createRadialGradient(fx, fy, 0, fx, fy, 14);
        const col = ring.settled ? '191, 227, 192' : '255, 233, 168';
        glow.addColorStop(0, `rgba(${col}, ${0.85 * pulse * dim})`);
        glow.addColorStop(1, `rgba(${col}, 0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(fx, fy, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = ring.settled
          ? PALETTE.fireflySettled
          : PALETTE.firefly;
        ctx.beginPath();
        ctx.arc(fx, fy, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  drawTitle(state, dusk) {
    const { ctx, w, h, cx } = this;
    const dim = 1 - 0.5 * dusk;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.globalAlpha = 0.9 * dim;
    ctx.font = '34px Georgia, serif';
    ctx.fillText('Lullock', cx, h * 0.09);
    ctx.globalAlpha = 0.6 * dim;
    ctx.font = 'italic 16px Georgia, serif';
    const settled = state.puzzle.settledCount;
    const line =
      settled === 0
        ? 'a slow puzzle for switching off'
        : settled === 1
          ? 'one ring rests — the night deepens'
          : settled === 2
            ? 'two rings rest — almost night now'
            : 'all three rings rest';
    ctx.fillText(line, cx, h * 0.09 + 26);
    ctx.restore();
    void w;
  }

  drawBreath(state, dusk) {
    const { ctx, cx, cy, scale } = this;
    const cue = state.breath;
    const { rising, p } = cue.current();
    // The breath circle: grows as you breathe in, shrinks as you breathe out.
    const ease = rising ? p * p * (3 - 2 * p) : 1 - p * p * (3 - 2 * p);
    const r = scale * (0.16 + 0.14 * ease);
    ctx.save();
    ctx.globalAlpha = 0.9 - 0.3 * dusk;
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 1.6);
    glow.addColorStop(0, 'rgba(242, 232, 201, 0.20)');
    glow.addColorStop(1, 'rgba(242, 232, 201, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(222, 228, 246, 0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(242, 232, 201, 0.9)';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.32, 0, Math.PI * 2);
    ctx.fill();
    // Words, and which breath of four this is.
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = '30px Georgia, serif';
    ctx.fillText(cue.words, cx, cy + scale * 0.42);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = 'italic 15px Georgia, serif';
    const sub = cue.done
      ? 'the Lullock is closed'
      : `breath ${cue.breathNumber} of ${4} — slow, in and out`;
    ctx.fillText(sub, cx, cy + scale * 0.42 + 26);
    ctx.restore();
  }
}
