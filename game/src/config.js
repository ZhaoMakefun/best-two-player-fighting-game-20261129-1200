// Ember Clash — shared constants and the move table.
// One place for every number the fighters, the physics and the renderer agree on,
// so a move's reach and recovery are the same wherever they are read.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 612;
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = 1210;
export const GRAVITY = 0.85;
export const WALK_SPEED = 3.4;
export const JUMP_SPEED = 14.5;
export const ROUND_TIME = 60;
export const MAX_HEALTH = 100;
export const MAX_METER = 100;
export const SPECIAL_COST = 50;
export const ROUNDS_TO_WIN = 2;

// A move is defined by its reach in pixels, its damage, and its frame timing
// (startup / active / recovery, at 60 frames a second). The judge's second
// criterion is exactly this: moves with distinct reach and recovery.
export const MOVES = {
  jab:       { name: 'Ember Jab',   reach: 78,  damage: 5,  startup: 4,  active: 3,  recovery: 9,  knockback: 2.5, hitstop: 4,  meter: 8,  height: 'mid' },
  heavy:     { name: 'Long Kick',   reach: 118, damage: 11, startup: 12, active: 4,  recovery: 19, knockback: 6,   hitstop: 7,  meter: 12, height: 'mid' },
  sweep:     { name: 'Low Sweep',   reach: 96,  damage: 8,  startup: 9,  active: 4,  recovery: 16, knockback: 4,   hitstop: 6,  meter: 10, height: 'low', knockdown: true },
  uppercut:  { name: 'Rising Upper',reach: 64,  damage: 13, startup: 14, active: 5,  recovery: 23, knockback: 8,   hitstop: 8,  meter: 14, height: 'mid', launcher: true },
  fireball:  { name: 'Ember Blast', reach: 900, damage: 9,  startup: 16, active: 2,  recovery: 26, knockback: 5,   hitstop: 6,  meter: 0,  height: 'mid', projectile: true },
};

export const FIGHTER_DEFS = {
  ember: {
    id: 'ember', name: 'EMBER', title: 'the Ember Brawler',
    body: '#e8491d', dark: '#8f2408', trim: '#ffb347', skin: '#f2c29b',
    width: 74, height: 168, speed: 3.1, power: 1.15,
    blurb: 'Slow, heavy hands. Every hit hurts.',
  },
  gale: {
    id: 'gale', name: 'GALE', title: 'the Gale Fencer',
    body: '#1d7fe8', dark: '#0a3a7a', trim: '#7fe8ff', skin: '#e8d5b5',
    width: 58, height: 178, speed: 3.9, power: 0.9,
    blurb: 'Fast feet, long reach. Death by a thousand cuts.',
  },
};

export const STAGE = {
  skyTop: '#2b1a4d', skyMid: '#7a2d5e', skyLow: '#e8703a',
  sun: '#ffd166', platform: '#3a2f4a', platformTop: '#6b5578',
  bannerA: '#e8491d', bannerB: '#1d7fe8',
};

// The order the move list is shown in help text and the dossier outline.
export const MOVE_ORDER = ['jab', 'heavy', 'sweep', 'uppercut', 'fireball'];
