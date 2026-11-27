/* All woodland creatures and scenery details are drawn locally: no font or CDN requests. */
(function (root) {
  'use strict';
  const { clamp } = Forest;
  class Renderer {
    constructor(canvas) {
      this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.width = 0; this.height = 0;
      this.camera = { x: 0, y: 0 }; this.particles = []; this.images = {}; this.frames = [];
      this.ready = Promise.all(['forest', 'vika-sheet'].map(name => new Promise((resolve, reject) => {
        const img = new Image(); img.onload = () => { this.images[name] = img; resolve(); };
        img.onerror = () => reject(new Error('Не удалось загрузить ' + name)); img.src = 'assets/' + name + '.png';
      }))).then(() => this.prepareFrames());
      this.resize();
    }
    prepareFrames() {
      // Measured alpha bounds, stored explicitly so double-click/file:// also works.
      this.frames = [
        {x:98,y:14,w:220,h:422}, {x:507,y:20,w:284,h:414},
        {x:956,y:20,w:298,h:414}, {x:1393,y:10,w:310,h:376},
        {x:76,y:489,w:290,h:388}, {x:523,y:453,w:264,h:424},
        {x:958,y:457,w:294,h:420}, {x:1417,y:453,w:260,h:424}
      ];
    }
    resize() {
      this.width = window.innerWidth; this.height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.width * dpr); this.canvas.height = Math.round(this.height * dpr);
      this.dpr = dpr;
      const portrait = this.height > this.width;
      this.scale = portrait ? clamp(this.width / 470, 0.62, 1.45) : clamp(this.height / 820, 0.62, 1.6);
      this.viewW = this.width / this.scale; this.viewH = this.height / this.scale;
      this.groundScreen = portrait ? this.height * 0.63 : this.height * 0.77;
      this.baseCameraY = 620 - this.groundScreen / this.scale;
      this.camera.y = this.baseCameraY;
    }
    burst(x, y, count = 18, color = '#f9dc86') {
      for (let i = 0; i < count; i++) this.particles.push({ x, y, vx: (Math.random() - 0.5) * 230, vy: -80 - Math.random() * 210, life: 0.8 + Math.random() * 0.6, max: 1.4, color, size: 2 + Math.random() * 5 });
    }
    ellipse(x, y, rx, ry, fill, stroke) {
      const c = this.ctx; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = fill; c.fill();
      if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1.6; c.stroke(); }
    }
    star(x, y, r, color = '#ffe397', rot = 0) {
      const c = this.ctx; c.beginPath();
      for (let n = 0; n < 10; n++) { const a = n * Math.PI / 5 - Math.PI / 2 + rot, s = n % 2 ? r * 0.46 : r; c.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s); }
      c.closePath(); c.fillStyle = color; c.fill(); c.strokeStyle = '#b8853e'; c.lineWidth = 1; c.stroke();
    }
    vika(x, feet, anim, time, facing = 1, height = 98) {
      if (!this.frames.length) return;
      let frame = { idle: 0, jump: 3, land: 4, hurt: 5, joy: 6, victory: 7 }[anim];
      if (anim === 'run') frame = 1 + (Math.floor(time * 9) % 2);
      const f = this.frames[frame || 0];
      const h = height * (anim === 'land' ? 0.87 : anim === 'jump' ? 0.92 : 1);
      const w = h * f.w / f.h;
      const bob = anim === 'idle' ? Math.sin(time * 2.8) * 1.3 : anim === 'joy' || anim === 'victory' ? -Math.abs(Math.sin(time * 6)) * 8 : 0;
      const c = this.ctx; c.save(); c.translate(x, feet + bob); c.scale(facing, 1);
      c.drawImage(this.images['vika-sheet'], f.x, f.y, f.w, f.h, -w / 2, -h, w, h); c.restore();
    }
    animal(kind, x, y, size = 1, happy = false) {
      const c = this.ctx; c.save(); c.translate(x, y); c.scale(size, size);
      const color = { squirrel: '#c77a41', rabbit: '#dfd9d6', hedgehog: '#bb956c', fox: '#e69a4e', deer: '#c98c5a', raccoon: '#a8b4ad', bear: '#b78b63' }[kind];
      const outline = '#614e45';
      if (kind === 'squirrel') { this.ellipse(-23, -24, 16, 24, color, outline); this.ellipse(-27, -30, 8, 14, '#eeb273'); }
      if (kind === 'fox') { this.ellipse(-25, -13, 23, 10, color, outline); this.ellipse(-40, -13, 9, 8, '#fff0d3'); }
      if (kind === 'hedgehog') {
        for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(-24 + i * 5, -12); c.lineTo(-26 + i * 5, -38 - (i % 3) * 3); c.lineTo(-12 + i * 5, -14); c.fillStyle = '#795b52'; c.fill(); }
      }
      this.ellipse(0, -15, 20, 19, color, outline); this.ellipse(3, -12, 12, 13, '#f8e5c8');
      for (const side of [-1, 1]) {
        if (kind === 'rabbit') { this.ellipse(side * 10, -58, 7, 22, color, outline); this.ellipse(side * 10, -58, 3, 15, '#deaeb1'); }
        else if (kind === 'fox' || kind === 'squirrel' || kind === 'deer') {
          c.beginPath(); c.moveTo(side * 7, -36); c.lineTo(side * 19, -58); c.lineTo(side * 25, -31); c.fillStyle = color; c.fill(); c.strokeStyle = outline; c.stroke();
        } else this.ellipse(side * 15, -42, 8, 9, color, outline);
      }
      this.ellipse(0, -32, 22, 19, color, outline);
      if (kind === 'raccoon') this.ellipse(0, -34, 20, 8, '#596b67');
      this.ellipse(0, -23, 12, 8, '#fff0d9');
      for (const side of [-1, 1]) {
        this.ellipse(side * 8, -35, 3.3, happy ? 2 : 4, '#302c2c'); this.ellipse(side * 8 + 0.7, -36.5, 1, 1, '#fff');
        this.ellipse(side * 13, -25, 4, 2.5, '#ebad97'); this.ellipse(side * 10, 0, 8, 4, color, outline);
      }
      this.ellipse(0, -26, 2.5, 2, '#63463e');
      c.beginPath(); c.arc(0, -23, 4, 0.1, Math.PI - 0.1); c.strokeStyle = '#63463e'; c.lineWidth = 1.4; c.stroke();
      if (kind === 'deer') for (let i = 0; i < 4; i++) this.ellipse(-10 + i * 6, -14, 1.8, 2.4, '#fff0d9');
      c.restore();
    }
    web(x, y, radius, opacity = 0.65) {
      const c = this.ctx; c.save(); c.translate(x, y); c.strokeStyle = 'rgba(240,255,246,' + opacity + ')'; c.lineWidth = 1.6;
      for (let n = 0; n < 8; n++) { const a = n * Math.PI / 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * radius, Math.sin(a) * radius); c.stroke(); }
      for (let r = 0.22; r <= 1; r += 0.22) { c.beginPath(); for (let n = 0; n <= 8; n++) { const a = n * Math.PI / 4; c.lineTo(Math.cos(a) * radius * r, Math.sin(a) * radius * r); } c.stroke(); }
      c.restore();
    }
    spider(s, time, boss = false) {
      const c = this.ctx, x = s.x + s.w / 2, y = s.y + s.h / 2, rx = s.w * 0.42, ry = s.h * 0.46;
      c.save(); c.translate(x, y); if (s.cooldown > 0) c.globalAlpha = 0.65;
      c.strokeStyle = '#5b5275'; c.lineWidth = boss ? 9 : 4; c.lineCap = 'round';
      for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
        const wave = Math.sin(time * 9 + i * 2) * 3;
        c.beginPath(); c.moveTo(side * rx * 0.5, -ry * 0.5 + i * ry * 0.4);
        c.lineTo(side * (rx + 12 + i * 2), -ry + i * ry * 0.5 + wave);
        c.lineTo(side * (rx + 18), ry + 4 + wave); c.stroke();
      }
      const grad = c.createLinearGradient(0, -ry, 0, ry); grad.addColorStop(0, boss ? '#bca9d9' : '#b9a6ca'); grad.addColorStop(1, '#76658e');
      this.ellipse(0, 0, rx, ry, grad, '#645371'); this.ellipse(-rx * 0.45, -ry * 0.45, rx * 0.19, ry * 0.13, '#d8cae2');
      for (const side of [-1, 1]) {
        this.ellipse(side * rx * 0.28, -ry * 0.05, rx * 0.2, ry * 0.37, '#fff9e9');
        this.ellipse(side * rx * 0.28 - 1, 0, rx * 0.09, ry * 0.19, '#3f3d56');
        this.ellipse(side * rx * 0.28 - 2, -ry * 0.12, rx * 0.04, ry * 0.07, '#fff');
      }
      c.beginPath(); c.arc(0, ry * 0.3, rx * 0.15, 0.15, Math.PI - 0.15); c.strokeStyle = '#4d405f'; c.lineWidth = 2; c.stroke();
      if (boss) {
        c.beginPath(); c.moveTo(-28, -ry - 1); c.lineTo(-34, -ry - 34); c.lineTo(-13, -ry - 23); c.lineTo(0, -ry - 44); c.lineTo(14, -ry - 23); c.lineTo(34, -ry - 34); c.lineTo(28, -ry - 1); c.closePath(); c.fillStyle = '#f0cb65'; c.fill(); c.strokeStyle = '#a97735'; c.stroke();
        this.ellipse(0, -ry - 15, 5, 7, '#bc739c');
        if (s.phase === 'rest') { this.star(0, -ry - 65, 12, '#fff0ab', time); this.label('Прыгай на голову!', 0, -ry - 94, '#fff8de', 16); }
      } else if (s.maxHp > 1) {
        for (let i = 0; i < s.maxHp; i++) this.ellipse((i - 1) * 12, -ry - 15, 4, 4, i < s.hp ? '#ffd995' : '#756b7d');
      }
      c.restore();
    }
    label(text, x, y, color = '#fcf4da', size = 18) {
      const c = this.ctx; c.font = '700 ' + size + 'px "Trebuchet MS", sans-serif'; c.textAlign = 'center';
      c.lineWidth = 4; c.strokeStyle = 'rgba(27,68,53,.7)'; c.strokeText(text, x, y); c.fillStyle = color; c.fillText(text, x, y);
    }
    background(time, bright = false) {
      const c = this.ctx, w = this.width, h = this.height, img = this.images.forest;
      c.fillStyle = '#2d675e'; c.fillRect(0, 0, w, h);
      if (img) {
        const bh = Math.max(h * 1.04, w * 0.48), bw = bh * img.width / img.height;
        const off = -(this.camera.x * this.scale * 0.16) % (bw * 2);
        for (let i = -1; i < Math.ceil(w / bw) + 2; i++) {
          const xx = off + i * bw;
          c.save(); c.translate(xx, 0); if (i % 2) { c.translate(bw, 0); c.scale(-1, 1); } c.drawImage(img, 0, 0, bw + 1, bh); c.restore();
        }
      }
      const shade = c.createLinearGradient(0, 0, 0, h); shade.addColorStop(0, 'rgba(13,48,43,.2)'); shade.addColorStop(.45, 'rgba(17,62,54,0)'); shade.addColorStop(1, 'rgba(13,47,40,.55)'); c.fillStyle = shade; c.fillRect(0, 0, w, h);
      // Silhouettes in a separate, slower-moving layer.
      for (let i = -1; i < w / 240 + 2; i++) {
        const x = i * 240 - (this.camera.x * 0.29 * this.scale) % 240;
        c.fillStyle = 'rgba(22,77,65,.18)'; c.beginPath(); c.moveTo(x, h); c.bezierCurveTo(x + 20, h * .6, x - 12, h * .28, x + 12, 0); c.lineTo(x + 44, 0); c.bezierCurveTo(x + 27, h * .4, x + 55, h * .7, x + 90, h); c.fill();
      }
      for (let i = 0; i < 32; i++) {
        const x = ((i * 137.83 - this.camera.x * 0.09 + Math.sin(time * .4 + i) * 30) % w + w) % w;
        const y = (i * 91.4 + Math.sin(time * .7 + i) * 16) % (h * .82);
        c.globalAlpha = .3 + .35 * Math.sin(time * 2 + i); this.ellipse(x, y, 1.8, 1.8, '#fff4b6');
      }
      c.globalAlpha = 1;
      if (bright) { c.fillStyle = 'rgba(255,226,145,.12)'; c.fillRect(0, 0, w, h); }
    }
    terrain(p, time) {
      const c = this.ctx;
      if (p.kind === 'bridge') {
        c.strokeStyle = '#9b8154'; c.lineWidth = 3;
        c.beginPath(); c.moveTo(p.x, p.y - 40); c.quadraticCurveTo(p.x + p.w / 2, p.y - 15, p.x + p.w, p.y - 40); c.stroke();
        for (let x = p.x; x < p.x + p.w; x += 22) { c.fillStyle = '#b59b68'; c.fillRect(x, p.y, 19, 16); c.fillStyle = '#dbc28b'; c.fillRect(x, p.y, 19, 4); c.fillStyle = '#7f704d'; c.fillRect(x + 7, p.y - 37, 4, 37); }
        return;
      }
      const drawnHeight = p.kind === 'ground' ? Math.max(p.h, this.camera.y + this.viewH - p.y + 50) : p.h;
      const g = c.createLinearGradient(0, p.y, 0, p.y + Math.min(drawnHeight, 280)); g.addColorStop(0, '#6a6b46'); g.addColorStop(.15, '#5d6741'); g.addColorStop(1, '#243e32');
      c.fillStyle = g; c.beginPath(); c.roundRect(p.x, p.y, p.w, drawnHeight, p.kind === 'ground' ? [10, 10, 0, 0] : 12); c.fill();
      c.strokeStyle = '#87975d'; c.lineWidth = 3;
      if (p.kind === 'log') {
        c.fillStyle = '#997950'; c.fillRect(p.x, p.y + 6, p.w, p.h - 6); this.ellipse(p.x + p.w - 8, p.y + 30, 9, 25, '#b89c6c', '#6a6043');
        c.strokeStyle = '#6a6043'; for (let yy = 580; yy < 610; yy += 8) { c.beginPath(); c.moveTo(p.x + 8, yy); c.lineTo(p.x + p.w - 20, yy - 3); c.stroke(); }
      }
      const lo = Math.max(p.x, Math.floor(this.camera.x / 15) * 15 - 40), hi = Math.min(p.x + p.w, this.camera.x + this.viewW + 40);
      if (p.kind === 'ground') {
        // Moss, pebbles and roots continue below the phone controls instead of a blank band.
        for (let x = Math.floor(lo / 90) * 90; x < hi; x += 90) {
          if (x < p.x) continue;
          this.ellipse(x + 22, p.y + 28 + Math.abs(Math.sin(x)) * 25, 21, 3, 'rgba(170,181,113,.14)');
          this.ellipse(x + 57, p.y + 75 + Math.abs(Math.cos(x)) * 15, 6, 2.8, 'rgba(179,181,137,.14)');
          c.strokeStyle = 'rgba(145,160,100,.1)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 11, p.y + 110); c.quadraticCurveTo(x + 30, p.y + 160, x + 9, p.y + 240); c.stroke();
        }
      }
      for (let x = lo; x < hi; x += 14) {
        const v = Math.sin(x * 8.71); this.ellipse(x + 6, p.y + 2, 10, 4 + v * 2, v > 0 ? '#a7bc70' : '#779957');
        if (Math.sin(x * .7) > .83) {
          c.strokeStyle = '#74944d'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, p.y); c.lineTo(x - 3, p.y - 17); c.stroke();
          for (let n = 0; n < 5; n++) this.ellipse(x - 3 + Math.cos(n * 1.257) * 3, p.y - 18 + Math.sin(n * 1.257) * 3, 2.5, 2.5, x % 3 > 1 ? '#e2c5e6' : '#f4d394');
          this.ellipse(x - 3, p.y - 18, 2, 2, '#f8df8f');
        }
      }
      if (p.kind === 'platform') for (let i = 0; i < 3; i++) {
        const x = p.x + 25 + i * 65; c.strokeStyle = '#627d4b'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, p.y + 24); c.quadraticCurveTo(x - 8, p.y + 65, x + 12, p.y + 76); c.stroke();
        this.ellipse(x + 3, p.y + 48, 8, 3, '#8f9f62');
      }
    }
    mushroom(x, y, size, time) {
      const c = this.ctx; c.save(); c.translate(x, y); c.scale(size, size);
      c.fillStyle = '#c6d9ac'; c.fillRect(-3, -17, 6, 18);
      c.shadowColor = '#8bf6dc'; c.shadowBlur = 14; this.ellipse(0, -20, 16, 9, '#81d5bc', '#498c7e'); c.shadowBlur = 0;
      for (const d of [-8, 1, 8]) this.ellipse(d, -22 + d % 3, 2, 1.6, '#e5ffde'); c.restore();
    }
    draw(game, dt, menu = false) {
      const c = this.ctx, p = game.player, time = game.time;
      const celebrating = game.mode !== 'playing';
      const target = clamp(p.x - this.viewW * (celebrating ? .5 : .36), 0, game.level.width - this.viewW);
      if (!menu) this.camera.x += (target - this.camera.x) * Math.min(1, dt * 6);
      else this.camera.x = 0;
      const safeTop = Math.min(122, this.height * .27);
      const groundY = celebrating ? 620 - this.height * .85 / this.scale : this.baseCameraY;
      const targetY = menu ? this.baseCameraY : Math.min(groundY, p.y - 40 - safeTop / this.scale);
      this.camera.y += (targetY - this.camera.y) * Math.min(1, dt * 9);
      c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.clearRect(0, 0, this.width, this.height);
      this.background(time, game.mode !== 'playing');
      c.save(); c.scale(this.scale, this.scale); c.translate(-this.camera.x, -this.camera.y);
      const min = this.camera.x - 200, max = this.camera.x + this.viewW + 200;
      c.fillStyle = '#6faea0'; c.fillRect(min, 653, max - min, 250);
      for (let i = 0; i < 12; i++) { c.strokeStyle = 'rgba(216,255,230,.3)'; c.lineWidth = 2; c.beginPath(); c.moveTo(min + i * 125 + Math.sin(time + i) * 15, 667 + i % 3 * 11); c.lineTo(min + i * 125 + 35, 667 + i % 3 * 11); c.stroke(); }
      // Large nearby trunks create a third parallax plane, leaving the path readable.
      for (let x = Math.floor(min / 1050) * 1050; x < max; x += 1050) {
        c.fillStyle = '#2e5544'; c.beginPath(); c.moveTo(x - 30, 620); c.bezierCurveTo(x + 40, 450, x + 3, 150, x + 20, -100); c.lineTo(x + 85, -100); c.bezierCurveTo(x + 50, 220, x + 70, 500, x + 150, 620); c.fill();
        c.strokeStyle = '#477052'; c.lineWidth = 5; c.beginPath(); c.moveTo(x + 47, 10); c.bezierCurveTo(x + 24, 400, x + 65, 550, x + 80, 605); c.stroke();
        if (game.mode === 'playing') this.web(x + 140, 275, 72, .33);
        this.mushroom(x + 110, 620, 1.1, time); this.mushroom(x + 140, 620, .65, time);
      }
      for (const tile of game.level.platforms) if (tile.x + tile.w > min && tile.x < max) this.terrain(tile, time);
      if (!menu) {
        for (const cp of game.level.checkpoints) if (cp.x > min && cp.x < max) {
          c.fillStyle = '#b9ab72'; c.fillRect(cp.x, cp.y - 88, 5, 88);
          c.beginPath(); c.moveTo(cp.x + 5, cp.y - 86); c.quadraticCurveTo(cp.x + 35, cp.y - 95 + Math.sin(time * 3) * 4, cp.x + 53, cp.y - 75); c.lineTo(cp.x + 45, cp.y - 50); c.lineTo(cp.x + 5, cp.y - 58); c.fillStyle = cp.active ? '#f3d28e' : '#b1d6b4'; c.fill(); this.star(cp.x + 25, cp.y - 73, 8, cp.active ? '#fff8ce' : '#e5f2dc');
        }
        for (const s of game.level.stars) if (!s.collected && s.x > min && s.x < max) {
          c.shadowColor = '#ffe69b'; c.shadowBlur = 13; this.star(s.x, s.y + Math.sin(time * 3 + s.x) * 5, 13, '#ffe39a', Math.sin(time) * .08); c.shadowBlur = 0;
        }
        for (const a of game.level.animals) {
          if (a.x < min || a.x > max) continue;
          const rescuing = game.rescue && game.rescue.animal === a;
          if (!a.saved) {
            const rt = rescuing ? game.rescue.time : 0;
            if (rt < .8) {
              c.globalAlpha = rescuing ? Math.max(0, 1 - rt / .8) : 1;
              this.ellipse(a.x, a.y - 35, 35, 44, 'rgba(230,243,229,.65)', '#dbf5ec'); c.globalAlpha = 1;
            }
            this.animal(a.kind, a.x + (rt > 1.5 ? (rt - 1.5) * 100 : 0), a.y - (rt > .65 ? Math.abs(Math.sin(rt * 7)) * 16 : 0), .8, !!rescuing);
            if (rt < .8) { c.globalAlpha = rescuing ? Math.max(0, 1 - rt / .8) : 1; this.web(a.x, a.y - 35, 43, .9); c.globalAlpha = 1; }
            if (rescuing && rt > .5) {
              const text = ['Спасибо, Вика!', 'Ура! Я свободен!', 'Ты настоящая героиня!'][a.id % 3];
              this.label(text, a.x, a.y - 110, '#fff4d0', 19);
            } else if (!rescuing) this.label('Помоги мне!', a.x, a.y - 97, '#fff4d0', 15);
          } else if (time - a.freedAt < 1.4) {
            const t = time - a.freedAt; c.globalAlpha = Math.max(0, 1 - t / 1.4); this.animal(a.kind, a.x + 115 + t * 130, a.y - Math.abs(Math.sin(t * 12)) * 8, .8, true); c.globalAlpha = 1;
          }
        }
        for (const s of game.level.spiders) if (s.hp > 0 && s.x > min && s.x < max) this.spider(s, time);
        const b = game.level.boss;
        if (b.hp > 0 && b.x > min && b.x < max) this.spider(b, time, true);
        for (const shot of game.projectiles) this.web(shot.x + 11, shot.y + 11, 15, .95);
        if (game.mode !== 'playing') {
          for (let i = 0; i < game.level.animals.length; i++) {
            const a = game.level.animals[i], compact = this.viewW < 850;
            const angle = i / 10 * Math.PI * 2;
            const dest = compact ? 26816 + Math.cos(angle) * 175 : 26800 + (i - 4.5) * 64;
            const start = dest + (i % 2 ? 650 : -650), t = clamp(game.endingTime / 2.8, 0, 1);
            this.animal(a.kind, start + (dest - start) * t, 620 + (compact ? Math.sin(angle) * 30 : 0) - Math.abs(Math.sin(time * 6 + i)) * 15, .86, true);
          }
        }
        c.globalAlpha = p.inv > 0 && Math.floor(time * 12) % 2 ? .4 : 1;
        this.ellipse(p.x + 16, p.y + p.h + 2, 20, 4, 'rgba(12,43,33,.23)');
        this.vika(p.x + 16, p.y + p.h + 2, game.mode === 'playing' ? p.anim : 'victory', time, p.facing);
        c.globalAlpha = 1;
      }
      for (const part of this.particles) {
        part.life -= dt; part.x += part.vx * dt; part.y += part.vy * dt; part.vy += 300 * dt;
        c.globalAlpha = Math.max(0, part.life / part.max); this.star(part.x, part.y, part.size, part.color, time * 2);
      }
      this.particles = this.particles.filter(part => part.life > 0); c.globalAlpha = 1; c.restore();
      if (menu && this.frames.length) {
        const mobile = this.height > this.width, hh = mobile ? Math.min(210, this.height * .26) : Math.min(405, this.height * .54);
        const xx = mobile ? this.width * .77 : this.width * .73, yy = mobile ? this.height * .86 : this.height * .87;
        this.ellipse(xx, yy, hh * .24, hh * .035, 'rgba(12,43,33,.24)'); this.vika(xx, yy, 'idle', time, 1, hh);
        this.animal('squirrel', xx - hh * .42, yy, hh / 210, true); this.animal('rabbit', xx + hh * .34, yy + 5, hh / 220, true);
      }
      if (game.mode !== 'playing') {
        for (let i = 0; i < 65; i++) {
          const xx = (i * 97 + Math.sin(time + i) * 18) % this.width, yy = (i * 61 + time * (20 + i % 30)) % this.height;
          c.save(); c.translate(xx, yy); c.rotate(time + i); c.fillStyle = ['#f4d78a', '#d7b8e5', '#b0dba2', '#f2b49e'][i % 4]; c.fillRect(-2, -4, 4, 8); c.restore();
        }
      }
    }
  }
  root.ForestRenderer = Renderer;
})(globalThis);
