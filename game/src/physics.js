// Ember Clash — movement and stage physics.
// Walking, jumping, gravity, the arena walls, and keeping the two fighters
// from standing inside each other. Combat never moves a fighter directly;
// it sets velocity and lets this module integrate it.

import { ARENA_LEFT, ARENA_RIGHT, GRAVITY, GROUND_Y, JUMP_SPEED, WALK_SPEED } from './config.js';

export function applyFighterMovement(f, moveInput, jumpPressed) {
  if (f.knockedDown > 0 || f.launched > 0) return;
  if (f.hitstun > 0 || f.blockstun > 0 || f.attack) return;
  if (f.blocking || f.crouching) {
    f.vx = 0;
    return;
  }
  const speed = WALK_SPEED * (f.def.speed / 3.4);
  f.vx = moveInput * speed;
  if (moveInput !== 0) f.walkCycle += Math.abs(moveInput);
}

export function tryJump(f) {
  if (!f.grounded) return false;
  if (f.attack || f.hitstun > 0 || f.blockstun > 0 || f.knockedDown > 0) return false;
  if (f.blocking || f.crouching) return false;
  f.vy = -JUMP_SPEED;
  f.grounded = false;
  return true;
}

export function integrateFighter(f) {
  f.x += f.vx;
  f.y += f.vy;
  if (!f.grounded) {
    f.vy += GRAVITY;
    if (f.y >= GROUND_Y) {
      f.y = GROUND_Y;
      f.vy = 0;
      f.grounded = true;
      f.launched = 0;
    }
  }
  const half = f.width / 2;
  if (f.x - half < ARENA_LEFT) f.x = ARENA_LEFT + half;
  if (f.x + half > ARENA_RIGHT) f.x = ARENA_RIGHT - half;
  // Friction on the ground so knockback decays instead of sliding forever.
  if (f.grounded) f.vx *= 0.82;
  if (Math.abs(f.vx) < 0.05) f.vx = 0;
}

export function separateFighters(a, b) {
  const minGap = (a.width + b.width) / 2 + 4;
  const dx = b.x - a.x;
  if (Math.abs(dx) >= minGap) return;
  const push = (minGap - Math.abs(dx)) / 2;
  const dir = dx >= 0 ? 1 : -1;
  a.x -= dir * push;
  b.x += dir * push;
  const halfA = a.width / 2;
  const halfB = b.width / 2;
  a.x = Math.max(ARENA_LEFT + halfA, Math.min(ARENA_RIGHT - halfA, a.x));
  b.x = Math.max(ARENA_LEFT + halfB, Math.min(ARENA_RIGHT - halfB, b.x));
}

export function faceEachOther(a, b) {
  a.facing = b.x >= a.x ? 1 : -1;
  b.facing = a.x >= b.x ? 1 : -1;
}

export function gapBetween(a, b) {
  return Math.abs(b.x - a.x) - (a.width + b.width) / 2;
}
