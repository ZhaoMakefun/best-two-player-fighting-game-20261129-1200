// Ember Clash — combat resolution.
// Attacks, hitboxes, blocking, knockdown, launchers, projectiles, hitstop and
// the sparks and floating numbers the renderer draws. A hit lands only while
// the attack is in its active frames and the defender is inside its reach.

import { GROUND_Y, MOVES, SPECIAL_COST } from './config.js';
import { gainMeter } from './fighters.js';

export function startAttack(f, moveId) {
  if (f.attack || f.attackCooldown > 0) return false;
  if (f.hitstun > 0 || f.blockstun > 0 || f.knockedDown > 0 || f.launched > 0) return false;
  if (!f.grounded && moveId !== 'uppercut') return false;
  const move = MOVES[moveId];
  if (!move) return false;
  if (moveId === 'fireball') {
    if (f.meter < SPECIAL_COST) return false;
    f.meter -= SPECIAL_COST;
  }
  f.attack = { moveId, frame: 0, hasHit: false, fired: false };
  f.vx = 0;
  return true;
}

export function updateAttack(f, foe, fx) {
  if (!f.attack) return;
  const move = MOVES[f.attack.moveId];
  f.attack.frame++;
  const frame = f.attack.frame;
  const total = move.startup + move.active + move.recovery;
  if (frame > total) {
    f.attack = null;
    f.attackCooldown = 2;
    return;
  }
  if (move.projectile && !f.attack.fired && frame >= move.startup) {
    f.attack.fired = true;
    fx.spawnProjectile(f);
    return;
  }
  if (move.projectile || f.attack.hasHit) return;
  if (frame < move.startup || frame >= move.startup + move.active) return;
  // Active frames: the defender must be in reach and at a height this move hits.
  const reach = move.reach * (f.def.power > 1 ? 1.05 : 1);
  const dx = (foe.x - f.x) * f.facing;
  if (dx < -10 || dx > reach + foe.width / 2) return;
  if (move.height === 'low' && !foe.crouching && foe.grounded && foe.y === GROUND_Y && !foe.blocking) {
    // A sweep still clips a standing foe's ankles; it only whiffs a jumper.
  }
  if (!foe.grounded && move.height === 'low') return;
  if (foe.invulnerable > 0) return;
  f.attack.hasHit = true;
  landHit(f, foe, move, fx);
}

export function landHit(attacker, defender, move, fx) {
  const power = attacker.def.power;
  const raw = Math.round(move.damage * power);
  const blocked = defender.blocking && defender.grounded && move.height !== 'low' &&
    ((defender.facing === 1 && attacker.x < defender.x) || (defender.facing === -1 && attacker.x > defender.x));
  if (blocked) {
    defender.health = Math.max(1, defender.health - 1);
    defender.blockstun = 10;
    defender.vx = attacker.facing * 2.5;
    gainMeter(defender, 4);
    gainMeter(attacker, move.meter / 2);
    fx.spawnSpark(defender.x - attacker.facing * (defender.width / 2), defender.y - defender.height * 0.6, 'block');
    fx.addFloatText(defender.x, defender.y - defender.height - 14, 'BLOCK', '#7fe8ff');
    fx.hitstop = Math.max(fx.hitstop, 3);
    fx.playSound('block');
    return;
  }
  defender.health = Math.max(0, defender.health - raw);
  defender.hitstun = move.knockdown ? 34 : 12 + Math.floor(raw / 2);
  defender.vx = attacker.facing * move.knockback;
  defender.flash = 6;
  if (move.knockdown) {
    defender.knockedDown = 40;
    defender.vy = -6;
    defender.grounded = false;
  }
  if (move.launcher) {
    defender.launched = 26;
    defender.vy = -11;
    defender.grounded = false;
  }
  gainMeter(attacker, move.meter);
  gainMeter(defender, 5);
  fx.spawnSpark(defender.x - attacker.facing * (defender.width / 2), defender.y - defender.height * 0.62, 'hit');
  fx.addFloatText(defender.x, defender.y - defender.height - 14, `-${raw}`, '#ffd166');
  fx.hitstop = Math.max(fx.hitstop, move.hitstop);
  fx.shake = Math.max(fx.shake, move.damage >= 11 ? 7 : 4);
  fx.playSound(move.damage >= 11 ? 'heavy' : 'hit');
  if (defender.health <= 0) fx.playSound('ko');
}

export function updateProjectiles(fx, a, b) {
  for (const p of fx.projectiles) {
    p.x += p.vx;
    p.life--;
    p.trail.push({ x: p.x, y: p.y });
    if (p.trail.length > 8) p.trail.shift();
    const foe = p.owner === a ? b : a;
    const dx = Math.abs(foe.x - p.x);
    const dy = Math.abs((foe.y - foe.height / 2) - p.y);
    if (dx < foe.width / 2 + 14 && dy < foe.height / 2 + 10 && foe.invulnerable <= 0) {
      p.life = 0;
      const move = MOVES.fireball;
      landHit(p.owner, foe, move, fx);
    }
  }
  fx.projectiles = fx.projectiles.filter((p) => p.life > 0 && p.x > 40 && p.x < 1240);
}

export function createFx() {
  return {
    sparks: [],
    floatTexts: [],
    projectiles: [],
    hitstop: 0,
    shake: 0,
    sound: null,
    spawnProjectile(f) {
      this.projectiles.push({
        owner: f, x: f.x + f.facing * (f.width / 2 + 18), y: f.y - f.height * 0.62,
        vx: f.facing * 9.5, life: 110, trail: [], color: f.defId === 'ember' ? '#ff7a2a' : '#5ec8ff',
      });
      this.playSound('fireball');
    },
    spawnSpark(x, y, kind) {
      for (let i = 0; i < (kind === 'hit' ? 14 : 9); i++) {
        const angle = (i / 14) * Math.PI * 2 + Math.random() * 0.5;
        const speed = 2 + Math.random() * 5;
        this.sparks.push({
          x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 1,
          life: 12 + Math.floor(Math.random() * 10), kind,
        });
      }
    },
    addFloatText(x, y, text, color) {
      this.floatTexts.push({ x, y, text, color, life: 42 });
    },
    playSound(name) {
      if (this.sound) this.sound(name);
    },
    update() {
      for (const s of this.sparks) {
        s.x += s.vx; s.y += s.vy; s.vy += 0.25; s.life--;
      }
      this.sparks = this.sparks.filter((s) => s.life > 0);
      for (const t of this.floatTexts) {
        t.y -= 1.1; t.life--;
      }
      this.floatTexts = this.floatTexts.filter((t) => t.life > 0);
      if (this.shake > 0) this.shake *= 0.82;
      if (this.shake < 0.4) this.shake = 0;
    },
  };
}
