// Ember Clash — canvas rendering.
// Everything on screen is drawn, never loaded: the dusk arena, the two
// fighters as vector figures with distinct silhouettes, health bars, timer,
// round pips, meters, hit sparks, projectiles and the menu screens.

import { GROUND_Y, MOVES, STAGE, VIEW_H, VIEW_W } from './config.js';

export function drawGame(ctx, world) {
  ctx.save();
  if (world.fx.shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * world.fx.shake, (Math.random() - 0.5) * world.fx.shake);
  }
  drawStage(ctx, world);
  drawProjectiles(ctx, world.fx);
  drawFighter(ctx, world.p1, world.time);
  drawFighter(ctx, world.p2, world.time);
  drawSparks(ctx, world.fx);
  drawFloatTexts(ctx, world.fx);
  ctx.restore();
  drawHud(ctx, world);
  if (world.phase === 'title') drawTitle(ctx, world);
  if (world.phase === 'select') drawSelect(ctx, world);
  if (world.phase === 'roundEnd') drawRoundBanner(ctx, world);
  if (world.phase === 'matchEnd') drawMatchEnd(ctx, world);
  if (world.phase === 'paused') drawPaused(ctx, world);
}

function drawStage(ctx, world) {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, STAGE.skyTop);
  sky.addColorStop(0.55, STAGE.skyMid);
  sky.addColorStop(1, STAGE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 4);
  // Low sun and drifting lanterns.
  ctx.fillStyle = STAGE.sun;
  ctx.beginPath();
  ctx.arc(640, 300, 64, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,209,102,0.25)';
  ctx.beginPath();
  ctx.arc(640, 300, 96, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    const lx = 140 + i * 250 + Math.sin(world.time * 0.4 + i * 2) * 12;
    const ly = 150 + (i % 2) * 60 + Math.sin(world.time * 0.7 + i) * 8;
    ctx.fillStyle = i % 2 ? '#ffb347' : '#ff5a3c';
    ctx.fillRect(lx - 12, ly - 16, 24, 32);
    ctx.fillStyle = 'rgba(255,180,80,0.35)';
    ctx.fillRect(lx - 18, ly - 22, 36, 44);
  }
  // Distant rooftops and banners.
  ctx.fillStyle = '#241534';
  for (let i = 0; i < 7; i++) {
    const rx = 30 + i * 180;
    ctx.fillRect(rx, 470 - (i % 3) * 26, 150, 142 + (i % 3) * 26);
    ctx.beginPath();
    ctx.moveTo(rx - 8, 470 - (i % 3) * 26);
    ctx.lineTo(rx + 75, 430 - (i % 3) * 26);
    ctx.lineTo(rx + 158, 470 - (i % 3) * 26);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = STAGE.bannerA;
  ctx.fillRect(120, 300, 26, 150);
  ctx.fillStyle = STAGE.bannerB;
  ctx.fillRect(1134, 300, 26, 150);
  // Stone platform.
  ctx.fillStyle = STAGE.platformTop;
  ctx.fillRect(0, GROUND_Y, VIEW_W, 16);
  ctx.fillStyle = STAGE.platform;
  ctx.fillRect(0, GROUND_Y + 16, VIEW_W, VIEW_H - GROUND_Y - 16);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  for (let x = 40; x < VIEW_W; x += 160) ctx.fillRect(x, GROUND_Y + 16, 3, 92);
  // Ground shadow under each fighter.
  for (const f of [world.p1, world.p2]) {
    const air = Math.max(0, (GROUND_Y - f.y) / 220);
    ctx.fillStyle = `rgba(0,0,0,${0.35 - air * 0.2})`;
    ctx.beginPath();
    ctx.ellipse(f.x, GROUND_Y + 8, f.width * 0.75 * (1 - air * 0.3), 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFighter(ctx, f, time) {
  const d = f.def;
  const crouch = f.crouching || f.knockedDown > 0;
  const h = crouch ? f.height * 0.62 : f.height;
  const top = f.y - h;
  const cx = f.x;
  const dir = f.facing;
  const flash = f.flash > 0;
  ctx.save();
  if (f.knockedDown > 0) {
    ctx.translate(cx, f.y - 14);
    ctx.rotate(dir * 1.35);
    ctx.translate(-cx, -(f.y - 14));
  }
  const body = flash ? '#ffffff' : d.body;
  const dark = flash ? '#dddddd' : d.dark;
  const trim = flash ? '#ffffff' : d.trim;
  // Legs: Ember stands wide, Gale stands long and narrow.
  const step = Math.sin(f.walkCycle * 0.35) * (f.vx !== 0 ? 10 : 0);
  ctx.strokeStyle = dark;
  ctx.lineWidth = f.defId === 'ember' ? 15 : 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 6, f.y - h * 0.42);
  ctx.lineTo(cx - 14 - step, f.y);
  ctx.moveTo(cx + 6, f.y - h * 0.42);
  ctx.lineTo(cx + 14 + step, f.y);
  ctx.stroke();
  // Torso.
  ctx.fillStyle = body;
  const torsoW = f.defId === 'ember' ? 62 : 44;
  roundRect(ctx, cx - torsoW / 2, top + 34, torsoW, h * 0.42, 12);
  ctx.fill();
  // Belt and trim.
  ctx.fillStyle = trim;
  ctx.fillRect(cx - torsoW / 2, top + 34 + h * 0.34, torsoW, 7);
  // Head with a distinct silhouette: Ember's horned helm, Gale's tall crest.
  ctx.fillStyle = flash ? '#ffffff' : d.skin;
  ctx.beginPath();
  ctx.arc(cx, top + 20, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = body;
  if (f.defId === 'ember') {
    ctx.beginPath();
    ctx.moveTo(cx - 17, top + 12);
    ctx.lineTo(cx - 26, top - 8);
    ctx.lineTo(cx - 8, top + 4);
    ctx.moveTo(cx + 17, top + 12);
    ctx.lineTo(cx + 26, top - 8);
    ctx.lineTo(cx + 8, top + 4);
    ctx.fill();
    ctx.fillRect(cx - 17, top + 2, 34, 7);
  } else {
    ctx.beginPath();
    ctx.moveTo(cx - 4, top + 4);
    ctx.lineTo(cx, top - 22);
    ctx.lineTo(cx + 4, top + 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(cx - 15, top + 6, 30, 5);
  }
  // Eyes look toward the foe.
  ctx.fillStyle = '#14101f';
  ctx.fillRect(cx + dir * 5 - 2, top + 16, 4, 4);
  drawArms(ctx, f, cx, top, h, dir, body, dark, trim, flash);
  ctx.restore();
  // Blocking guard shimmer.
  if (f.blocking && f.grounded) {
    ctx.strokeStyle = 'rgba(127,232,255,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx + dir * (f.width / 2 + 6), f.y - h * 0.55, 34, -Math.PI / 2.4, Math.PI / 2.4);
    ctx.stroke();
  }
}

function drawArms(ctx, f, cx, top, h, dir, body, dark, trim, flash) {
  const shoulderY = top + 48;
  const reach = attackExtension(f);
  ctx.strokeStyle = flash ? '#ffffff' : body;
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  // Rear arm stays tucked.
  ctx.beginPath();
  ctx.moveTo(cx - dir * 8, shoulderY);
  ctx.lineTo(cx - dir * 22, shoulderY + 26);
  ctx.stroke();
  // Lead arm: extended while an attack is active, raised for an uppercut.
  const move = f.attack ? MOVES[f.attack.moveId] : null;
  let handX = cx + dir * 24;
  let handY = shoulderY + 12;
  if (move && f.attack.frame >= move.startup - 2) {
    if (f.attack.moveId === 'uppercut') {
      handX = cx + dir * 16;
      handY = shoulderY - 52;
    } else if (f.attack.moveId === 'sweep') {
      handX = cx + dir * 66;
      handY = shoulderY + 44;
    } else {
      handX = cx + dir * (24 + reach);
      handY = shoulderY + 8;
    }
  } else if (f.blocking) {
    handX = cx + dir * 26;
    handY = shoulderY - 6;
  }
  ctx.beginPath();
  ctx.moveTo(cx + dir * 8, shoulderY);
  ctx.lineTo(handX, handY);
  ctx.stroke();
  // Fist.
  ctx.fillStyle = flash ? '#ffffff' : trim;
  ctx.beginPath();
  ctx.arc(handX, handY, 10, 0, Math.PI * 2);
  ctx.fill();
  // Heavy kick: the lead leg stretches out instead of the arm.
  if (move && f.attack.moveId === 'heavy' && f.attack.frame >= move.startup - 2) {
    ctx.strokeStyle = flash ? '#ffffff' : dark;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(cx, top + h * 0.58);
    ctx.lineTo(cx + dir * 92, top + h * 0.72);
    ctx.stroke();
  }
  // Sweep: both legs low and wide.
  if (move && f.attack.moveId === 'sweep' && f.attack.frame >= move.startup - 2) {
    ctx.strokeStyle = flash ? '#ffffff' : dark;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(cx, top + h * 0.58);
    ctx.lineTo(cx + dir * 78, top + h * 0.94);
    ctx.stroke();
  }
}

function attackExtension(f) {
  if (!f.attack) return 0;
  const move = MOVES[f.attack.moveId];
  const frame = f.attack.frame;
  if (frame < move.startup - 2 || frame > move.startup + move.active + 4) return 0;
  return move.reach * 0.55;
}

function drawProjectiles(ctx, fx) {
  for (const p of fx.projectiles) {
    for (let i = 0; i < p.trail.length; i++) {
      const t = p.trail[i];
      ctx.fillStyle = p.color;
      ctx.globalAlpha = (i / p.trail.length) * 0.5;
      ctx.beginPath();
      ctx.arc(t.x, t.y, 8 + i, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    const glow = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 26);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(0.4, p.color);
    glow.addColorStop(1, 'rgba(255,122,42,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 26, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSparks(ctx, fx) {
  for (const s of fx.sparks) {
    ctx.fillStyle = s.kind === 'block' ? '#7fe8ff' : '#ffd166';
    ctx.globalAlpha = Math.max(0, s.life / 18);
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.life * 0.4);
    ctx.fillRect(-7, -2, 14, 4);
    ctx.fillRect(-2, -7, 4, 14);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function drawFloatTexts(ctx, fx) {
  ctx.textAlign = 'center';
  for (const t of fx.floatTexts) {
    ctx.globalAlpha = Math.max(0, Math.min(1, t.life / 20));
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillStyle = t.color;
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 4;
    ctx.strokeText(t.text, t.x, t.y);
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world) {
  // Health bars, names, round pips, timer, meters.
  drawHealthBar(ctx, 60, 26, 480, 26, world.p1, true);
  drawHealthBar(ctx, 740, 26, 480, 26, world.p2, false);
  ctx.textAlign = 'center';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = 5;
  const label = world.phase === 'fight' || world.phase === 'roundEnd' || world.phase === 'matchEnd'
    ? String(Math.max(0, Math.ceil(world.timer)))
    : '—';
  ctx.strokeText(label, 640, 52);
  ctx.fillText(label, 640, 52);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`ROUND ${world.round}`, 640, 76);
  drawMeter(ctx, 60, 82, 480, 12, world.p1);
  drawMeter(ctx, 740, 82, 480, 12, world.p2);
  // Controls reminder + pause + mute, small at the bottom.
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.textAlign = 'left';
  ctx.fillText('P1  A/D move · W jump · S block · F jab · G kick · H upper · J blast', 60, 700);
  ctx.textAlign = 'right';
  ctx.fillText('P2  ←/→ move · ↑ jump · ↓ block · , jab · . kick · / upper · \' blast', 1220, 700);
  ctx.textAlign = 'center';
  ctx.fillStyle = world.sound.muted ? '#ff8a7a' : 'rgba(255,255,255,0.75)';
  ctx.fillText(world.sound.muted ? 'M: sound OFF' : 'M: sound on · P: pause', 640, 700);
  // On-screen punch pads: clicking a lower corner throws that fighter's jab.
  if (world.phase === 'fight') {
    ctx.fillStyle = 'rgba(232,73,29,0.5)';
    roundRect(ctx, 8, 560, 122, 44, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(29,127,232,0.5)';
    roundRect(ctx, 1150, 560, 122, 44, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('P1 JAB', 69, 587);
    ctx.fillText('P2 JAB', 1211, 587);
  }
}

function drawHealthBar(ctx, x, y, w, h, f, leftToRight) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 3, y - 3, w + 6, h + 6, 6);
  ctx.fill();
  ctx.fillStyle = '#3a0d0d';
  ctx.fillRect(x, y, w, h);
  const frac = Math.max(0, f.health / 100);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, '#ffcf3f');
  grad.addColorStop(1, '#ff5a3c');
  ctx.fillStyle = grad;
  if (leftToRight) ctx.fillRect(x, y, w * frac, h);
  else ctx.fillRect(x + w * (1 - frac), y, w * frac, h);
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = leftToRight ? 'left' : 'right';
  ctx.fillText(f.name, leftToRight ? x : x + w, y + h + 20);
  // Round pips sit on the same line as the name, just past it.
  for (let i = 0; i < 2; i++) {
    const px = leftToRight ? x + 96 + i * 22 : x + w - 96 - i * 22;
    ctx.beginPath();
    ctx.arc(px, y + h + 13, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < f.roundsWon ? '#ffd166' : 'rgba(255,255,255,0.25)';
    ctx.fill();
  }
}

function drawMeter(ctx, x, y, w, h, f) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(x, y, w, h);
  const frac = f.meter / 100;
  ctx.fillStyle = f.meter >= 50 ? '#7fe8ff' : '#4a7fb5';
  ctx.fillRect(x, y, w * frac, h);
  if (f.meter >= 50) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BLAST READY', x + w / 2, y + h - 2);
  }
}

function overlay(ctx) {
  ctx.fillStyle = 'rgba(10,6,24,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function drawTitle(ctx, world) {
  overlay(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.lineWidth = 8;
  ctx.strokeText('EMBER CLASH', 640, 210);
  ctx.fillText('EMBER CLASH', 640, 210);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('A two-player fighting game · best of 3 rounds', 640, 262);
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3ff';
  ctx.fillText('Ember the brawler meets Gale the fencer under the lanterns.', 640, 296);
  ctx.fillText('Jab, kick, sweep, uppercut and a meter-burning blast —', 640, 324);
  ctx.fillText('each with its own reach and recovery. Block to survive.', 640, 352);
  drawButton(ctx, world, 'btn-2p', 440, 410, 400, 62, 'TWO PLAYERS  —  press 1', '#e8491d');
  drawButton(ctx, world, 'btn-cpu', 440, 486, 400, 62, 'VS CPU  —  press 2', '#1d7fe8');
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Click a button or press Enter. Mouse works on every menu.', 640, 590);
}

function drawSelect(ctx, world) {
  overlay(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(world.cpuMode ? 'VS CPU — GALE IS YOUR RIVAL' : 'CHOOSE YOUR SIDE', 640, 120);
  drawFighterCard(ctx, world, 'ember', 300, 190, 320, 300);
  drawFighterCard(ctx, world, 'gale', 660, 190, 320, 300);
  ctx.fillStyle = '#ffffff';
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText('Ember (P1) always fights from the left. Gale (P2) from the right.', 640, 540);
  ctx.fillText('Press Enter or click FIGHT to begin Round 1.', 640, 572);
  drawButton(ctx, world, 'btn-fight', 490, 600, 300, 56, 'FIGHT!', '#e8491d');
}

function drawFighterCard(ctx, world, defId, x, y, w, h) {
  const def = world.defs[defId];
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = def.body;
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 14);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = def.trim;
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(def.name, x + w / 2, y + 52);
  ctx.fillStyle = '#ffffff';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText(def.title, x + w / 2, y + 82);
  // Mini silhouette.
  ctx.fillStyle = def.body;
  roundRect(ctx, x + w / 2 - 22, y + 120, 44, 84, 10);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + w / 2, y + 108, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#cfe3ff';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(def.blurb, x + w / 2, y + 240);
  ctx.fillText(`Speed ${def.speed} · Power ×${def.power}`, x + w / 2, y + 268);
}

function drawRoundBanner(ctx, world) {
  ctx.textAlign = 'center';
  const msg = world.roundWinner === 'draw' ? 'DRAW — FIGHT AGAIN' : `${world.roundWinnerName} TAKES ROUND ${world.round}`;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.strokeStyle = 'rgba(0,0,0,0.75)';
  ctx.lineWidth = 9;
  ctx.strokeText(msg, 640, 300);
  ctx.fillText(msg, 640, 300);
  ctx.fillStyle = '#ffffff';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText('Next round begins in a moment…', 640, 350);
}

function drawMatchEnd(ctx, world) {
  overlay(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.lineWidth = 8;
  const winner = world.matchWinnerName || 'NOBODY';
  ctx.strokeText(`${winner} WINS!`, 640, 280);
  ctx.fillText(`${winner} WINS!`, 640, 280);
  ctx.fillStyle = '#ffffff';
  ctx.font = '26px system-ui, sans-serif';
  ctx.fillText(`${world.p1.roundsWon} — ${world.p2.roundsWon}  ·  ${world.roundsPlayed} rounds fought`, 640, 340);
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3ff';
  ctx.fillText('A complete two-player fight: health bars, rounds, and a winner.', 640, 380);
  drawButton(ctx, world, 'btn-rematch', 490, 430, 300, 62, 'REMATCH  —  press R', '#e8491d');
  drawButton(ctx, world, 'btn-menu', 490, 506, 300, 56, 'MAIN MENU', '#1d7fe8');
}

function drawPaused(ctx, world) {
  overlay(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.fillText('PAUSED', 640, 330);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Press P or click RESUME to keep fighting.', 640, 380);
  drawButton(ctx, world, 'btn-resume', 490, 420, 300, 56, 'RESUME', '#e8491d');
}

export function drawButton(ctx, world, id, x, y, w, h, label, color) {
  const hover = world.input.mouse.x >= x && world.input.mouse.x <= x + w &&
    world.input.mouse.y >= y && world.input.mouse.y <= y + h;
  ctx.fillStyle = hover ? '#ffffff' : color;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.fillStyle = hover ? color : '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 8);
  world.input.registerButton(id, x, y, w, h, () => world.onButton(id));
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
