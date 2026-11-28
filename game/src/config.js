// Lullock tuning: one calm session, three slow rings, then breath.
// Nothing here is a score, a timer, or a fail state. Every number is
// chosen so the session feels unhurried: rings turn gently, the light
// falls a little at a time, and the sound fades instead of stopping.

// The three rings of the Lullock, outer to inner. Each ring carries
// fireflies; turn the ring until every firefly sits on the faint
// constellation thread, and the ring settles with a soft chime.
export const RINGS = [
  { name: 'Dusk', radius: 0.40, fireflies: 5, target: 0.62, speed: 0.35 },
  { name: 'Deepening', radius: 0.30, fireflies: 4, target: 2.41, speed: 0.30 },
  { name: 'Drift', radius: 0.20, fireflies: 3, target: 4.15, speed: 0.25 },
];

// How close a ring must be (radians) before it eases itself home.
export const SETTLE_WINDOW = 0.09;
// How fast a ring glides into its settled place (per second).
export const SETTLE_EASE = 1.4;

// The whole session's dimming: dusk 0 is the brighter opening, dusk 1
// is the near-dark end. Each settled ring raises the dusk target by a
// third; the light then falls slowly toward it, never in a jump.
export const DUSK_PER_RING = 1 / 3;
export const DUSK_FALL_RATE = 0.055; // dusk units per second, unhurried

// The closing breathing cue: four slow breaths, in for 4 seconds,
// out for 6, then the room rests on "Sleep well."
export const BREATHS = 4;
export const BREATH_IN_SECONDS = 4;
export const BREATH_OUT_SECONDS = 6;

// Palette: a low-contrast indigo night that stays readable as it darkens.
export const PALETTE = {
  skyTop: [16, 20, 52],
  skyBottom: [38, 32, 74],
  moon: '#f2e8c9',
  moonGlow: 'rgba(242, 232, 201, 0.16)',
  ringLine: 'rgba(196, 205, 235, 0.34)',
  thread: 'rgba(232, 214, 150, 0.55)',
  firefly: '#ffe9a8',
  fireflySettled: '#bfe3c0',
  text: 'rgba(222, 228, 246, 0.85)',
  textDim: 'rgba(222, 228, 246, 0.55)',
};

// Seeded stars, so the night sky is the same every time the app opens.
export const STAR_COUNT = 110;
export const STAR_SEED = 20261129;
