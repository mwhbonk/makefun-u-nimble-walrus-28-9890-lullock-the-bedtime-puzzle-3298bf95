// main: one Lullock session, start to sleep.
// Flow: turn the three rings, one by one, at a gentle pace. Each ring
// that settles raises the dusk target by a third; the light then falls
// slowly toward it and the drone quiets with it. When the third ring
// settles, the puzzle fades away and the short breathing cue closes
// the session — four slow breaths, then "Sleep well."
// There is no score, no timer, no fail state and no fast action.
//
// Screenshot helper (the maker's own states, rendered by this same
// code): open index.html?scene=start for the bright opening,
// ?scene=dimmed for the late session, ?scene=breath for the closing cue.

import { BREATHS, DUSK_FALL_RATE, DUSK_PER_RING } from './config.js';
import { LullabyAudio } from './audio.js';
import { RingPuzzle } from './puzzle.js';
import { Renderer } from './render.js';
import { BreathingCue } from './breath.js';

const canvas = document.getElementById('stage');
const hint = document.getElementById('hint');
const soundBtn = document.getElementById('soundBtn');
const renderer = new Renderer(canvas);
const audio = new LullabyAudio();
const puzzle = new RingPuzzle();

const state = {
  phase: 'puzzle', // 'puzzle' | 'breath'
  dusk: 0,
  duskTarget: 0,
  puzzle,
  breath: null,
};

function applySceneParam() {
  const scene = new URLSearchParams(window.location.search).get('scene');
  if (scene === 'dimmed') {
    puzzle.rings[0].angle = puzzle.rings[0].target;
    puzzle.rings[0].settled = true;
    puzzle.rings[1].angle = puzzle.rings[1].target;
    puzzle.rings[1].settled = true;
    puzzle.settledCount = 2;
    state.dusk = 0.62;
    state.duskTarget = 2 * DUSK_PER_RING;
  } else if (scene === 'breath') {
    for (const ring of puzzle.rings) {
      ring.angle = ring.target;
      ring.settled = true;
    }
    puzzle.settledCount = 3;
    state.dusk = 0.95;
    state.duskTarget = 1;
    startBreath();
  }
}

function startBreath() {
  state.phase = 'breath';
  state.breath = new BreathingCue((rising) => audio.breathNote(rising));
  state.breath.start();
  hint.textContent = 'four slow breaths — then sleep';
  audio.setDusk(1);
}

puzzle.onSettle = (i) => {
  audio.chime(i);
  state.duskTarget = Math.min(1, state.duskTarget + DUSK_PER_RING);
  if (i === 0) hint.textContent = 'one ring rests — the night deepens';
  else if (i === 1) hint.textContent = 'two rings rest — almost night now';
  else hint.textContent = 'all three rings rest…';
  if (puzzle.allSettled) {
    // Let the last chime ring out a moment before the breathing cue.
    window.setTimeout(startBreath, 1400);
  }
};

// Pointer: drag a ring to turn it, slowly. The first touch wakes sound.
let dragRing = null;
let lastAngle = 0;

function pointerAngle(e) {
  return Math.atan2(
    e.clientY - renderer.cy,
    e.clientX - renderer.cx,
  );
}

canvas.addEventListener('pointerdown', (e) => {
  audio.ensureStarted();
  dragRing = puzzle.ringAt(
    e.clientX,
    e.clientY,
    renderer.cx,
    renderer.cy,
    renderer.scale,
  );
  lastAngle = pointerAngle(e);
  canvas.setPointerCapture(e.pointerId);
  canvas.classList.add('dragging');
});

canvas.addEventListener('pointermove', (e) => {
  if (!dragRing) return;
  const a = pointerAngle(e);
  let d = a - lastAngle;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  lastAngle = a;
  puzzle.turn(dragRing, d);
});

function endDrag() {
  dragRing = null;
  canvas.classList.remove('dragging');
}
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

// Keyboard: left / right turn the nearest unsettled ring, slowly.
window.addEventListener('keydown', (e) => {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  audio.ensureStarted();
  puzzle.nudge(e.key === 'ArrowLeft' ? -0.06 : 0.06);
  e.preventDefault();
});

soundBtn.addEventListener('click', () => {
  const on = audio.toggle();
  soundBtn.textContent = on ? 'sound: on' : 'sound: off';
});

window.addEventListener('resize', () => renderer.resize());

// The session loop: the dusk falls slowly toward its target, the
// sound quiets with it, and the puzzle and breathing cue tick along.
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (state.phase === 'puzzle') {
    puzzle.update(dt);
  } else if (state.breath) {
    state.breath.update(dt);
  }
  if (state.dusk < state.duskTarget) {
    state.dusk = Math.min(
      state.duskTarget,
      state.dusk + DUSK_FALL_RATE * dt,
    );
    audio.setDusk(state.dusk);
  }
  renderer.draw(state, now / 1000);
  requestAnimationFrame(frame);
}

renderer.resize();
applySceneParam();
requestAnimationFrame(frame);
