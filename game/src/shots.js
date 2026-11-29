// Ember Clash — screenshot presets.
// ?shot=fight | ?shot=special | ?shot=ko | ?shot=select puts the game into a
// fixed, deterministic scene so the screenshots are real renders of the
// game's own code: the same update and draw path the player sees, frozen
// at a chosen moment. A fixed seed keeps the sparks identical every run.

export function applyShotPreset(world, name) {
  world.shotMode = true;
  let seed = 7;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  const realRandom = Math.random;
  Math.random = rand;
  try {
    if (name === 'select') {
      world.phase = 'select';
      world.cpuMode = false;
      return;
    }
    if (name === 'special') {
      world.phase = 'fight';
      world.p1.x = 470;
      world.p2.x = 830;
      world.p1.health = 82;
      world.p2.health = 64;
      world.p1.meter = 100;
      world.p2.meter = 40;
      world.p2.blocking = true;
      world.p2.facing = -1;
      world.timer = 41;
      world.fx.spawnProjectile(world.p1);
      world.fx.projectiles[0].x = 640;
      world.fx.spawnSpark(830, 430, 'block');
      world.fx.addFloatText(760, 330, 'BLOCK', '#7fe8ff');
      return;
    }
    if (name === 'ko') {
      world.phase = 'matchEnd';
      world.matchWinnerName = 'EMBER';
      world.p1.roundsWon = 2;
      world.p2.roundsWon = 1;
      world.roundsPlayed = 3;
      world.p1.health = 31;
      world.p2.health = 0;
      world.p1.x = 520;
      world.p2.x = 760;
      world.p2.knockedDown = 40;
      world.p2.y = 612;
      world.fx.spawnSpark(760, 480, 'hit');
      world.fx.addFloatText(760, 380, '-13', '#ffd166');
      return;
    }
    // Default: 'fight' — a mid-round exchange, heavy kick landing.
    world.phase = 'fight';
    world.p1.x = 540;
    world.p2.x = 700;
    world.p1.health = 76;
    world.p2.health = 58;
    world.p1.meter = 62;
    world.p2.meter = 34;
    world.timer = 47;
    world.p2.attack = { moveId: 'heavy', frame: 13, hasHit: true, fired: false };
    world.p1.hitstun = 8;
    world.fx.spawnSpark(600, 470, 'hit');
    world.fx.addFloatText(600, 390, '-11', '#ffd166');
  } finally {
    Math.random = realRandom;
  }
}
