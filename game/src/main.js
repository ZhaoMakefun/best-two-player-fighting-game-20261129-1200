// Ember Clash — game loop, rounds and match flow.
// Owns the world object, the phase machine (title, select, fight, roundEnd,
// matchEnd, paused), the 60-second round timer, the best-of-3 match, the
// simple CPU opponent, and the fixed-step update the screenshots freeze on.

import { GROUND_Y, ROUNDS_TO_WIN, ROUND_TIME, VIEW_H, VIEW_W, FIGHTER_DEFS } from './config.js';
import { createFighter, resetFighterForRound } from './fighters.js';
import { applyFighterMovement, faceEachOther, integrateFighter, separateFighters, tryJump } from './physics.js';
import { createFx, startAttack, updateAttack, updateProjectiles } from './combat.js';
import { createInput, P1_KEYS as K1, P2_KEYS as K2, readAttackIntent, readMoveIntent } from './input.js';
import { createSoundBank } from './audio.js';
import { drawGame } from './render.js';
import { applyShotPreset } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
}

export function createWorld() {
  const input = createInput();
  const sound = createSoundBank();
  const fx = createFx();
  fx.sound = (name) => sound.play(name);
  const world = {
    phase: 'title',
    cpuMode: false,
    shotMode: false,
    time: 0,
    round: 1,
    roundsPlayed: 0,
    timer: ROUND_TIME,
    timerAcc: 0,
    roundWinner: null,
    roundWinnerName: null,
    matchWinnerName: null,
    roundEndAt: 0,
    p1: createFighter('ember', 1, 420),
    p2: createFighter('gale', -1, 860),
    fx,
    input,
    sound,
    defs: FIGHTER_DEFS,
    onButton(id) {
      if (id === 'btn-2p') this.startMatch(false);
      else if (id === 'btn-cpu') this.startMatch(true);
      else if (id === 'btn-fight') this.beginRound();
      else if (id === 'btn-rematch') this.startMatch(this.cpuMode);
      else if (id === 'btn-menu') this.toTitle();
      else if (id === 'btn-resume') this.phase = 'fight';
    },
    startMatch(cpu) {
      this.cpuMode = cpu;
      this.round = 1;
      this.roundsPlayed = 0;
      this.p1.roundsWon = 0;
      this.p2.roundsWon = 0;
      this.phase = 'select';
      sound.play('select');
    },
    beginRound() {
      resetFighterForRound(this.p1, 420);
      resetFighterForRound(this.p2, 860);
      this.fx.sparks.length = 0;
      this.fx.floatTexts.length = 0;
      this.fx.projectiles.length = 0;
      this.timer = ROUND_TIME;
      this.timerAcc = 0;
      this.roundWinner = null;
      this.phase = 'fight';
      sound.play('bell');
      announce(`Round ${this.round}. Ember versus Gale. Fight!`);
    },
    toTitle() {
      this.phase = 'title';
      this.p1.roundsWon = 0;
      this.p2.roundsWon = 0;
    },
    endRound(winner) {
      // winner: 'p1' | 'p2' | 'draw'
      this.roundsPlayed++;
      if (winner === 'draw') {
        this.roundWinner = 'draw';
        this.roundWinnerName = 'DRAW';
      } else {
        const w = winner === 'p1' ? this.p1 : this.p2;
        w.roundsWon++;
        this.roundWinner = winner;
        this.roundWinnerName = w.name;
      }
      this.phase = 'roundEnd';
      this.roundEndAt = this.time;
      sound.play('bell');
      announce(`${this.roundWinnerName} takes round ${this.round}.`);
    },
    endMatch() {
      const winner = this.p1.roundsWon > this.p2.roundsWon ? this.p1 : this.p2;
      this.matchWinnerName = winner.name;
      this.phase = 'matchEnd';
      sound.play('ko');
      announce(`${winner.name} wins the match ${this.p1.roundsWon} to ${this.p2.roundsWon}.`);
    },
  };
  return world;
}

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

const world = createWorld();
window.__emberClash = { world };
fitCanvas();
world.input.attach(canvas);

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) applyShotPreset(world, shot);

// --- per-frame update ---

function updateFighter(f, foe, keys, isCpu) {
  if (f.knockedDown > 0) {
    f.knockedDown--;
    if (f.knockedDown === 0) {
      f.invulnerable = 45;
      f.y = GROUND_Y;
      f.grounded = true;
    }
    return;
  }
  if (f.hitstun > 0) f.hitstun--;
  if (f.blockstun > 0) f.blockstun--;
  if (f.attackCooldown > 0) f.attackCooldown--;
  if (f.invulnerable > 0) f.invulnerable--;
  if (f.flash > 0) f.flash--;
  if (f.launched > 0) {
    f.launched--;
    if (f.launched === 0 && f.grounded) f.hitstun = Math.max(f.hitstun, 6);
  }
  const intent = isCpu ? cpuIntent(world, f, foe) : readMoveIntent(world.input, keys);
  f.blocking = intent.block && f.grounded && !f.attack && f.hitstun <= 0;
  f.crouching = intent.crouch && f.grounded && !f.attack;
  if (intent.jump) {
    if (tryJump(f)) world.sound.play('jump');
  }
  applyFighterMovement(f, intent.move, intent.jump);
  const attack = isCpu ? intent.attack : readAttackIntent(world.input, keys);
  if (attack) {
    let moveId = attack;
    if (attack === 'jab' && f.crouching) moveId = 'sweep';
    startAttack(f, moveId);
  }
  updateAttack(f, foe, world.fx);
  integrateFighter(f);
}

// A simple CPU: walk into range, strike when close, block sometimes, jump
// over a fireball, and back off after landing a heavy hit.
function cpuIntent(world, f, foe) {
  const dist = Math.abs(foe.x - f.x);
  const dir = foe.x > f.x ? 1 : -1;
  const r = Math.random();
  let move = 0;
  let attack = null;
  let block = false;
  let jump = false;
  const incoming = world.fx.projectiles.find((p) => p.owner === foe);
  if (incoming && Math.abs(incoming.x - f.x) < 220) {
    jump = r < 0.5;
    block = !jump;
  } else if (f.hitstun > 0 || f.blockstun > 0 || f.attack) {
    move = 0;
  } else if (dist > 190) {
    move = dir;
  } else if (dist > 110) {
    move = dir;
    if (r < 0.12) attack = 'heavy';
  } else {
    if (r < 0.3) attack = 'jab';
    else if (r < 0.42) attack = 'heavy';
    else if (r < 0.5) attack = 'uppercut';
    else if (r < 0.56 && f.meter >= 50) attack = 'fireball';
    else if (r < 0.68) block = true;
    else if (r < 0.74) move = -dir;
  }
  return { move, jump, block, crouch: block, attack };
}

function updateFight() {
  world.time += 1 / 60;
  if (world.fx.hitstop > 0) {
    world.fx.hitstop--;
    return;
  }
  world.timerAcc += 1 / 60;
  if (world.timerAcc >= 1) {
    world.timerAcc -= 1;
    world.timer--;
  }
  faceEachOther(world.p1, world.p2);
  updateFighter(world.p1, world.p2, K1, false);
  updateFighter(world.p2, world.p1, K2, world.cpuMode);
  separateFighters(world.p1, world.p2);
  updateProjectiles(world.fx, world.p1, world.p2);
  world.fx.update();
  // Round end: knockout or the clock.
  if (world.p1.health <= 0 || world.p2.health <= 0) {
    const winner = world.p1.health <= 0 && world.p2.health <= 0
      ? 'draw' : world.p1.health <= 0 ? 'p2' : 'p1';
    world.endRound(winner);
    return;
  }
  if (world.timer <= 0) {
    const winner = world.p1.health === world.p2.health
      ? 'draw' : world.p1.health > world.p2.health ? 'p1' : 'p2';
    world.endRound(winner);
  }
}

function update() {
  world.input.dispatchClicks();
  // Buttons are re-registered by every draw, so clear last frame's set now:
  // without this, a click during a fight could still hit a menu button's old
  // rectangle long after its screen is gone.
  world.input.clearButtons();
  if (world.input.wasPressed('KeyM')) world.sound.toggleMute();
  if (world.phase === 'title') {
    world.time += 1 / 60;
    if (world.input.wasPressed('Digit1') || world.input.wasPressed('Enter')) world.startMatch(false);
    else if (world.input.wasPressed('Digit2')) world.startMatch(true);
  } else if (world.phase === 'select') {
    world.time += 1 / 60;
    if (world.input.wasPressed('Enter')) world.beginRound();
  } else if (world.phase === 'fight') {
    if (world.input.wasPressed('KeyP')) {
      world.phase = 'paused';
    } else {
      updateFight();
    }
  } else if (world.phase === 'paused') {
    if (world.input.wasPressed('KeyP')) world.phase = 'fight';
  } else if (world.phase === 'roundEnd') {
    world.time += 1 / 60;
    world.fx.update();
    if (world.time - world.roundEndAt > 2.2) {
      if (world.p1.roundsWon >= ROUNDS_TO_WIN || world.p2.roundsWon >= ROUNDS_TO_WIN) {
        world.endMatch();
      } else {
        world.round++;
        world.beginRound();
      }
    }
  } else if (world.phase === 'matchEnd') {
    world.time += 1 / 60;
    world.fx.update();
    if (world.input.wasPressed('KeyR')) world.startMatch(world.cpuMode);
    else if (world.input.wasPressed('Escape')) world.toTitle();
  }
  // On-screen punch pads: clicking the arena's lower corners throws a jab.
  if (world.phase === 'fight' && world.input.mouse.clicked) {
    if (world.input.mouse.clickX < 130 && world.input.mouse.clickY > 560) startAttack(world.p1, 'jab');
    if (world.input.mouse.clickX > VIEW_W - 130 && world.input.mouse.clickY > 560) startAttack(world.p2, 'jab');
  }
  world.input.endFrame();
}

function frame() {
  if (world.shotMode) {
    // Frozen scene: draw the preset state once per frame, never advance it.
    drawGame(ctx, world);
    requestAnimationFrame(frame);
    return;
  }
  update();
  drawGame(ctx, world);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
