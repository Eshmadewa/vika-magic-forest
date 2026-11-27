const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Game } = require('../engine.js');

// Only the same three inputs as a player. No teleporting, healing or editing enemies.
function walkTo(g, x, feet = 620) {
  for (let n = 0; n < 12000; n++) {
    const p = g.player, dx = x - (p.x + 16), bottom = p.y + p.h;
    if (Math.abs(dx) < 6 && Math.abs(bottom - feet) < 2 && p.grounded && !g.rescue) return;
    const ahead = dx >= 0 ? p.x + 32 : p.x;
    const near = g.level.spiders.some(s => s.hp > 0 && s.x - ahead > -15 && s.x - ahead < 110);
    const log = g.level.platforms.some(s => s.kind === 'log' && s.x - ahead > -12 && s.x - ahead < 90);
    const gap = !g.level.platforms.some(s => ['ground','bridge'].includes(s.kind) && ahead + 25 >= s.x && ahead + 25 <= s.x + s.w);
    const jump = p.grounded && ((feet < bottom - 30 && Math.abs(dx) < 165) || (feet === 620 && (near || log || gap)));
    g.step({ right: dx > 4, left: dx < -4, jump }, 1 / 120);
  }
  throw new Error('Route stalled: ' + JSON.stringify({target:{x,feet}, player:g.player, saved:g.rescued, time:g.time}));
}
test('entire forest: reach every cocoon from the start with real movement and jumps', () => {
  const g = new Game();
  for (let i = 0; i < 10; i++) {
    const a = g.level.animals[i], base = i * 2500;
    if (i > 0) { walkTo(g, base + 730, 530); walkTo(g, base + 975, 440); }
    else walkTo(g, a.x - 42);
    for (let j = 0; j < 400 && !a.saved; j++) g.step({}, 1 / 120);
    assert.equal(a.saved, true, 'animal ' + (i + 1));
    walkTo(g, base + 2450);
  }
  walkTo(g, 26100);
  assert.equal(g.rescued, 10); assert.equal(g.level.boss.active, true);
  console.log('Full forest route: ' + Math.round(g.time) + ' simulated seconds, ' + g.stars + ' stars, all 10 rescued.');
  const bossStart = g.time;
  for (let n = 0; n < 40000 && g.mode !== 'won'; n++) {
    const p = g.player, b = g.level.boss;
    const target = p.grounded && b.phase === 'move' ? b.x - 130 : b.x + b.w / 2;
    const dx = target - (p.x + 16);
    const web = g.projectiles.some(s => Math.abs(s.x - p.x) < 110);
    g.step({right:dx > 5,left:dx < -5,jump:p.grounded && ((b.phase === 'rest' && Math.abs(dx) < 160) || web)},1/120);
  }
  assert.equal(g.level.boss.hp, 0, 'queen can be defeated using only ordinary inputs');
  assert.equal(g.mode, 'won', 'final celebration finishes');
  console.log('Queen and ending: ' + Math.round(g.time - bossStart) + ' simulated seconds.');
});
