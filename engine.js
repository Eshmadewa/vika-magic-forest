/* Deterministic simulation; also loaded directly by Node's acceptance tests. */
(function (root) {
  'use strict';
  const GROUND = 620, GRAVITY = 1500, SPEED = 165, JUMP = 680;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const overlaps = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const names = ['Белочка', 'Зайчонок', 'Ёжик', 'Лисёнок', 'Оленёнок', 'Зайчонок', 'Енотик', 'Белочка', 'Ёжик', 'Медвежонок'];
  const kinds = ['squirrel', 'rabbit', 'hedgehog', 'fox', 'deer', 'rabbit', 'raccoon', 'squirrel', 'hedgehog', 'bear'];
  const groves = ['Солнечная опушка', 'Грибная тропинка', 'Ручей желаний', 'Поляна светлячков', 'Старый дуб', 'Моховые мостики', 'Цветочная долина', 'Серебряные берёзы', 'Звёздная роща', 'Сердце леса'];
  function makeLevel() {
    const level = { width: 27800, arena: 26000, platforms: [], spiders: [], stars: [], animals: [], checkpoints: [] };
    for (let i = 0; i < 10; i++) {
      const x = i * 2500;
      level.platforms.push({ x, y: GROUND, w: 1900, h: 300, kind: 'ground' }, { x: x + 2000, y: GROUND, w: 500, h: 300, kind: 'ground' });
      if (i % 2 === 0) level.platforms.push({ x: x + 1895, y: GROUND, w: 160, h: 22, kind: 'bridge' });
      level.platforms.push({ x: x + 650, y: 530, w: 160, h: 28, kind: 'platform' }, { x: x + 850, y: 440, w: 260, h: 30, kind: 'platform' }, { x: x + 1150, y: 530, w: 150, h: 28, kind: 'platform' }, { x: x + 1500, y: 565, w: 85, h: 55, kind: 'log', solid: true });
      const raised = i !== 0;
      level.animals.push({ id: i, x: x + (raised ? 980 : 900), y: raised ? 440 : GROUND, kind: kinds[i], name: names[i], saved: false, freedAt: -1 });
      for (let n = 0; n < 9; n++) {
        const sx = x + 490 + n * 175;
        const sy = n < 4 ? 500 - Math.sin(n / 3 * Math.PI) * 130 : n > 6 ? 510 : 540;
        level.stars.push({ x: sx, y: sy, collected: false });
      }
      for (let n = 0; n < (i < 2 ? 1 : 2); n++) {
        const big = i >= 2 && n === 1;
        const sx = x + (n ? 2260 : 1350);
        level.spiders.push({ x: sx, y: GROUND - (big ? 48 : 32), w: big ? 70 : 46, h: big ? 48 : 32, hp: big ? 3 : 1, maxHp: big ? 3 : 1, min: sx - 90, max: sx + 85, dir: -1, speed: big ? 30 : 40, cooldown: 0 });
      }
      if (i % 2 === 0) level.checkpoints.push({ x: x + 220, y: GROUND, active: i === 0 });
    }
    level.platforms.push({ x: 25000, y: GROUND, w: 2800, h: 300, kind: 'ground' });
    level.checkpoints.push({ x: 25700, y: GROUND, active: false });
    level.boss = { x: 26700, y: 530, w: 150, h: 90, hp: 5, maxHp: 5, active: false, phase: 'move', timer: 3, dir: -1, cooldown: 0, shotTimer: 1 };
    return level;
  }
  class Game {
    constructor() {
      this.level = makeLevel(); this.time = 0; this.mode = 'playing'; this.stars = 0; this.rescued = 0;
      this.player = { x: 140, y: 558, w: 32, h: 62, vx: 0, vy: 0, hp: 3, inv: 0, stun: 0, grounded: true, facing: 1, anim: 'idle', land: 0, coyote: 0.12 };
      this.checkpoint = { x: 220, y: GROUND }; this.rescue = null; this.events = []; this.projectiles = [];
      this.jumpHeld = false; this.jumpBuffer = 0; this.endingTime = 0; this.noticeTime = 0;
    }
    emit(type, data = {}) { this.events.push({ type, ...data }); }
    hurt(sourceX) {
      const p = this.player;
      if (p.inv > 0 || this.rescue || this.mode !== 'playing') return;
      p.hp--; p.inv = 2.2; p.stun = .3; p.vx = p.x < sourceX ? -210 : 210; p.vy = -240; p.anim = 'hurt';
      this.emit('hurt');
      if (p.hp <= 0) this.respawn();
    }
    respawn() {
      Object.assign(this.player, { x: this.checkpoint.x, y: GROUND - 62, vx: 0, vy: 0, hp: 3, inv: 3, stun: 0, grounded: true });
      this.projectiles.length = 0;
      const b = this.level.boss;
      if (b.active && b.hp > 0) { b.hp = 5; b.x = 26700; b.phase = 'move'; b.timer = 3; }
      this.emit('respawn');
    }
    step(input = {}, dt = 1 / 120) {
      dt = clamp(dt, 0, 1 / 30);
      this.time += dt;
      const p = this.player;
      if (this.mode === 'ending') {
        this.endingTime += dt; p.anim = 'victory';
        p.x += (26800 - p.x) * Math.min(1, dt * 2); p.y += (558 - p.y) * Math.min(1, dt * 5);
        if (this.endingTime >= 5) { this.mode = 'won'; this.emit('won'); }
        return;
      }
      if (this.mode !== 'playing') return;
      p.inv = Math.max(0, p.inv - dt); p.stun = Math.max(0, p.stun - dt); p.land = Math.max(0, p.land - dt); this.noticeTime -= dt;
      if (this.rescue) {
        this.rescue.time += dt; p.anim = 'joy'; p.vx = 0; p.vy = 0;
        if (this.rescue.time >= 2.6) {
          this.rescue.animal.saved = true; this.rescue.animal.freedAt = this.time;
          this.rescued++; this.emit('saved', { animal: this.rescue.animal }); this.rescue = null;
          this.jumpBuffer = 0; this.jumpHeld = !!input.jump; p.inv = Math.max(p.inv, 1);
        }
        return;
      }
      const wantsJump = !!input.jump;
      if (wantsJump && !this.jumpHeld) this.jumpBuffer = 0.14;
      this.jumpHeld = wantsJump; this.jumpBuffer -= dt;
      p.coyote = p.grounded ? 0.12 : Math.max(0, p.coyote - dt);
      if (this.jumpBuffer > 0 && p.coyote > 0) {
        p.vy = -JUMP; p.grounded = false; p.coyote = 0; this.jumpBuffer = 0; this.emit('jump');
      }
      const axis = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      const hurtKnockback = p.stun > 0;
      if (!hurtKnockback) p.vx += (axis * SPEED - p.vx) * Math.min(1, dt * 18);
      if (axis) p.facing = axis;
      p.x += p.vx * dt;
      for (const s of this.level.platforms) if (s.solid && overlaps(p, s)) p.x = p.vx > 0 ? s.x - p.w : s.x + s.w;
      const oldBottom = p.y + p.h, oldTop = p.y;
      p.vy = Math.min(900, p.vy + GRAVITY * dt); p.y += p.vy * dt;
      const wasGrounded = p.grounded; p.grounded = false;
      for (const s of this.level.platforms) {
        if (p.x + p.w <= s.x || p.x >= s.x + s.w) continue;
        if (p.vy >= 0 && oldBottom <= s.y + 1 && p.y + p.h >= s.y) {
          p.y = s.y - p.h; p.vy = 0; p.grounded = true;
        } else if (s.solid && p.vy < 0 && oldTop >= s.y + s.h && p.y < s.y + s.h) { p.y = s.y + s.h; p.vy = 0; }
      }
      if (!wasGrounded && p.grounded) p.land = 0.15;
      p.x = clamp(p.x, 15, this.level.width - 60);
      if (p.y > 960) { this.respawn(); return; }
      for (const cp of this.level.checkpoints) {
        if (Math.abs(p.x - cp.x) < 55 && p.grounded && !cp.active) {
          cp.active = true; this.checkpoint = { x: cp.x, y: cp.y }; p.hp = 3; this.emit('checkpoint');
        }
      }
      for (const s of this.level.stars) if (!s.collected && Math.hypot(p.x + 16 - s.x, p.y + 30 - s.y) < 42) {
        s.collected = true; this.stars++; this.emit('star', { x: s.x, y: s.y });
      }
      for (const a of this.level.animals) if (!a.saved && Math.abs(p.x + 16 - a.x) < 65 && Math.abs(p.y + p.h - a.y) < 45 && p.grounded) {
        this.rescue = { animal: a, time: 0 }; p.vx = 0; p.vy = 0; this.emit('rescue', { animal: a }); return;
      }
      for (const s of this.level.spiders) {
        if (s.hp <= 0 || Math.abs(s.x - p.x) > 1400) continue;
        s.cooldown = Math.max(0, s.cooldown - dt);
        s.x += s.dir * s.speed * dt;
        if (s.x < s.min || s.x > s.max) { s.x = clamp(s.x, s.min, s.max); s.dir *= -1; }
        if (overlaps(p, s)) {
          if (p.vy > 0 && oldBottom <= s.y + 18) this.stomp(s);
          else this.hurt(s.x + s.w / 2);
        }
      }
      const b = this.level.boss;
      if (p.x > this.level.arena && !b.active && b.hp > 0) {
        if (this.rescued < 10) {
          p.x = this.level.arena - 1; p.vx = 0;
          if (this.noticeTime <= 0) { this.emit('locked', { missing: this.level.animals.find(a => !a.saved) }); this.noticeTime = 4; }
        } else { b.active = true; this.emit('boss'); }
      }
      if (b.active && b.hp > 0) {
        p.x = clamp(p.x, this.level.arena + 8, this.level.width - 70);
        b.cooldown = Math.max(0, b.cooldown - dt); b.timer -= dt;
        if (b.timer <= 0) {
          b.phase = b.phase === 'move' ? 'rest' : 'move'; b.timer = b.phase === 'move' ? 3.2 : 3.3;
          if (b.phase === 'rest') this.emit('bossRest');
        }
        if (b.phase === 'move') {
          b.x += b.dir * 105 * dt;
          if (b.x < 26300 || b.x > 27300) b.dir *= -1;
          b.shotTimer -= dt;
          if (b.shotTimer <= 0) {
            const dir = p.x < b.x ? -1 : 1;
            this.projectiles.push({ x: b.x + b.w / 2, y: 581, w: 22, h: 22, vx: dir * 155, life: 5 }); b.shotTimer = 1.6;
            this.emit('web');
          }
        }
        if (overlaps(p, b)) {
          if (p.vy > 0 && oldBottom <= b.y + 20) {
            if (b.phase === 'rest') this.stomp(b);
            else { p.y = b.y - p.h; p.vy = -520; this.emit('shield'); }
          } else this.hurt(b.x + b.w / 2);
        }
      }
      for (const shot of this.projectiles) { shot.x += shot.vx * dt; shot.life -= dt; if (overlaps(p, shot)) { this.hurt(shot.x); shot.life = 0; } }
      this.projectiles = this.projectiles.filter(s => s.life > 0);
      p.anim = p.stun > 0 ? 'hurt' : !p.grounded ? 'jump' : p.land > 0 ? 'land' : Math.abs(p.vx) > 15 ? 'run' : 'idle';
    }
    stomp(enemy) {
      const p = this.player;
      p.y = enemy.y - p.h; p.vy = -530; p.grounded = false;
      if (enemy.cooldown > 0) return;
      enemy.hp--; enemy.cooldown = 0.45; this.emit('stomp', { x: enemy.x + enemy.w / 2, y: enemy.y });
      if (enemy === this.level.boss && enemy.hp === 0) {
        enemy.active = false; this.projectiles.length = 0; this.mode = 'ending'; this.emit('victory');
      }
    }
    get grove() { return groves[Math.min(9, Math.floor(this.player.x / 2500))]; }
  }
  const api = { Game, makeLevel, overlaps, clamp, GROUND, GRAVITY, SPEED, JUMP, groves };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Forest = api;
})(typeof globalThis === 'undefined' ? this : globalThis);
