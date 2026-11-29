// Ember Clash — fighter state.
// A fighter is a plain object: position, velocity, health, meter, the attack it
// is currently in, and its pose flags. Nothing here draws or reads input; the
// combat module changes these fields and the renderer reads them.

import { FIGHTER_DEFS, GROUND_Y, MAX_HEALTH, MAX_METER } from './config.js';

export function createFighter(defId, side, x) {
  const def = FIGHTER_DEFS[defId];
  return {
    defId,
    def,
    side, // 1 faces right, -1 faces left
    x,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    width: def.width,
    height: def.height,
    health: MAX_HEALTH,
    meter: 0,
    roundsWon: 0,
    // Pose / state flags the renderer and combat read.
    facing: side,
    grounded: true,
    blocking: false,
    crouching: false,
    dashing: 0,
    attack: null, // { moveId, frame, hasHit, launched }
    attackCooldown: 0,
    hitstun: 0,
    blockstun: 0,
    knockedDown: 0,
    launched: 0,
    invulnerable: 0,
    walkCycle: 0,
    flash: 0, // frames of white hit flash
    name: def.name,
  };
}

export function resetFighterForRound(f, x) {
  f.x = x;
  f.y = GROUND_Y;
  f.vx = 0;
  f.vy = 0;
  f.health = MAX_HEALTH;
  f.meter = 0;
  f.attack = null;
  f.attackCooldown = 0;
  f.hitstun = 0;
  f.blockstun = 0;
  f.knockedDown = 0;
  f.launched = 0;
  f.invulnerable = 0;
  f.blocking = false;
  f.crouching = false;
  f.flash = 0;
}

export function gainMeter(f, amount) {
  f.meter = Math.max(0, Math.min(MAX_METER, f.meter + amount));
}

export function fighterCenterX(f) {
  return f.x;
}

export function fighterTopY(f) {
  return f.y - f.height;
}

// True while the fighter cannot act: mid-attack, stunned, down or launched.
export function isFighterBusy(f) {
  return Boolean(f.attack) || f.hitstun > 0 || f.blockstun > 0 || f.knockedDown > 0 || f.launched > 0;
}
