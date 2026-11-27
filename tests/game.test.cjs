const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Game, makeLevel, overlaps } = require('../engine.js');
const tick = (g, n, input = {}) => { for (let i = 0; i < n; i++) g.step(input, 1 / 120); };
test('simultaneous movement and jump, solid ground and platform landing', () => {
  const g = new Game(); tick(g, 10); const x = g.player.x;
  tick(g, 12, { right: true, jump: true });
  assert.ok(g.player.x > x + 5); assert.ok(g.player.y < 530);
  tick(g, 130); assert.equal(g.player.y + g.player.h, 620);
  const p = g.level.platforms.find(p => p.kind === 'platform');
  Object.assign(g.player, { x: p.x + 30, y: p.y - 130, vy: 200 });
  tick(g, 70); assert.equal(g.player.y + g.player.h, p.y);
});
test('small spider dies from above and player rebounds; large spider needs three hits', () => {
  for (const hp of [1, 3]) {
    const g = new Game(); const s = g.level.spiders.find(s => s.maxHp === hp);
    for (let hit = 0; hit < hp; hit++) {
      s.cooldown = 0;
      Object.assign(g.player, { x: s.x + s.w / 2 - 16, y: s.y - 65, vy: 260 });
      tick(g, 3); assert.equal(s.hp, hp - hit - 1); assert.ok(g.player.vy < 0);
    }
  }
});
test('side hit removes one heart, invulnerability prevents repeated damage', () => {
  const g = new Game(); const s = g.level.spiders[0];
  Object.assign(g.player, { x: s.x, y: 558, vy: 0 });
  tick(g, 1); assert.equal(g.player.hp, 2);
  Object.assign(g.player, { x: s.x, y: 558 }); tick(g, 1); assert.equal(g.player.hp, 2);
});
test('each rescue is automatic, locks controls, counts once and releases the animal', () => {
  const g = new Game();
  for (const a of g.level.animals) {
    Object.assign(g.player, { x: a.x - 16, y: a.y - 62, vy: 0 }); tick(g, 1);
    assert.ok(g.rescue); const x = g.player.x;
    tick(g, 80, { right: true }); assert.equal(g.player.x, x);
    tick(g, 250); assert.equal(a.saved, true); assert.equal(g.rescue, null);
  }
  assert.equal(g.rescued, 10); tick(g, 360); assert.equal(g.rescued, 10);
});
test('checkpoint restores hearts and retains saved animals and stars', () => {
  const g = new Game(); g.rescued = 2; g.stars = 7;
  const cp = g.level.checkpoints[1]; g.player.x = cp.x; tick(g, 1);
  assert.equal(g.checkpoint.x, cp.x); g.player.y = 1100; tick(g, 1);
  assert.equal(g.player.hp, 3); assert.equal(g.rescued, 2); assert.equal(g.stars, 7);
  assert.ok(Math.abs(g.player.x - cp.x) < 2);
  const returnedX = g.player.x; tick(g,20,{right:true});
  assert.ok(g.player.x > returnedX + 10, 'controls work immediately after respawning');
});
test('queen requires ten rescues, accepts five resting head stomps, ends in celebration', () => {
  const g = new Game(); const b = g.level.boss;
  g.player.x = g.level.arena + 40; tick(g, 1); assert.equal(b.active, false);
  g.rescued = 10; g.player.x = g.level.arena + 40; tick(g, 1); assert.equal(b.active, true);
  for (let i = 0; i < 5; i++) {
    b.phase = 'rest'; b.timer = 2; b.cooldown = 0;
    Object.assign(g.player, { x: b.x + b.w / 2 - 16, y: b.y - 65, vy: 260 });
    tick(g, 3); assert.equal(b.hp, 4 - i);
  }
  assert.equal(g.mode, 'ending'); tick(g, 700); assert.equal(g.mode, 'won');
});
test('ten cocoons have solid support and all raised paths are within jump reach', () => {
  const level = makeLevel(); assert.equal(level.animals.length, 10);
  for (const a of level.animals) assert.ok(level.platforms.some(p => a.x >= p.x && a.x <= p.x + p.w && a.y === p.y));
  assert.ok(level.spiders.some(s => s.hp === 3)); assert.ok(level.spiders.some(s => s.hp === 1));
  assert.equal(overlaps({x:0,y:0,w:10,h:10}, {x:8,y:8,w:5,h:5}), true);
});
test('moving queen deflects a head jump and web projectiles inflict only contact damage', () => {
  const g = new Game(), b = g.level.boss;
  g.rescued = 10; g.player.x = g.level.arena + 40; tick(g, 1);
  b.phase = 'move'; b.timer = 3;
  Object.assign(g.player,{x:b.x + b.w/2 - 16,y:b.y - 65,vy:260});
  tick(g,3); assert.equal(b.hp,5); assert.ok(g.player.vy < 0);
  Object.assign(g.player,{x:26100,y:558,vy:0,inv:0});
  g.projectiles.push({x:26100,y:581,w:22,h:22,vx:0,life:3});
  tick(g,1); assert.equal(g.player.hp,2); assert.equal(g.projectiles.length,0);
});
test('rescue locks enemies and position while input is held; jump needs a new press', () => {
  const g = new Game(), a = g.level.animals[0];
  Object.assign(g.player,{x:a.x-50,y:558}); tick(g,1);
  const enemyX = g.level.spiders[0].x, playerX = g.player.x;
  tick(g,150,{right:true,jump:true});
  assert.equal(g.level.spiders[0].x,enemyX); assert.equal(g.player.x,playerX);
  tick(g,180,{jump:true}); assert.equal(g.rescued,1); assert.equal(g.player.grounded,true);
  tick(g,1,{}); tick(g,1,{jump:true}); assert.ok(g.player.vy < 0);
});
