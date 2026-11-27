(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const renderer = new ForestRenderer($('scene')), audio = new ForestAudio();
  let game = new Forest.Game(), screen = 'menu', last = 0, accumulator = 0, toastUntil = 0, fallbackFull = false;
  const keys = new Set(), pointers = new Map(), controls = ['left', 'right', 'jump'];
  for (let i = 0; i < 10; i++) $('trail-dots').appendChild(document.createElement('span'));
  const show = (id, visible) => $(id).classList.toggle('hidden', !visible);
  function clearInput() { keys.clear(); pointers.clear(); controls.forEach(id => $(id).classList.remove('pressed')); }
  function input() {
    const active = new Set(pointers.values());
    return { left: keys.has('ArrowLeft') || keys.has('KeyA') || active.has('left'), right: keys.has('ArrowRight') || keys.has('KeyD') || active.has('right'), jump: keys.has('Space') || keys.has('ArrowUp') || keys.has('KeyW') || active.has('jump') };
  }
  function toast(message, seconds = 4) { $('toast').textContent = message; show('toast', true); toastUntil = game.time + seconds; }
  function setScreen(next) {
    screen = next; clearInput(); accumulator = 0;
    show('menu', next === 'menu'); show('pause-screen', next === 'paused'); show('win-screen', next === 'won'); show('restart-screen', false);
    const started = next !== 'menu'; $('game').classList.toggle('playing', started);
    show('hud', started); show('trail', started); show('pause', next === 'playing' || next === 'paused');
    show('touch-controls', next === 'playing');
    audio.paused = next === 'paused' || next === 'menu';
    if (next === 'paused') { show('toast', false); $('resume').focus(); }
    if (next === 'won') $('again').focus();
  }
  function start() {
    game = new Forest.Game(); renderer.particles = []; renderer.camera.x = 0; audio.setTheme('forest'); audio.unlock();
    setScreen('playing'); show('boss-hud', false);
    toast('Иди вправо и прыгай! Подойди к зверьку, чтобы освободить его.', 7); $('play').blur();
  }
  function pause() { if (screen === 'playing') setScreen('paused'); else if (screen === 'paused') { audio.unlock(); setScreen('playing'); $('resume').blur(); } }
  $('play').addEventListener('click', start); $('again').addEventListener('click', start);
  $('pause').addEventListener('click', pause); $('resume').addEventListener('click', pause);
  $('restart').addEventListener('click', () => { show('pause-screen', false); show('restart-screen', true); $('cancel-restart').focus(); });
  $('cancel-restart').addEventListener('click', () => { show('restart-screen', false); show('pause-screen', true); $('resume').focus(); });
  $('confirm-restart').addEventListener('click', start);
  $('sound').addEventListener('click', () => {
    const on = audio.toggle(); $('sound').setAttribute('aria-pressed', String(on));
    $('sound').setAttribute('aria-label', on ? 'Выключить звук' : 'Включить звук'); $('sound').title = on ? 'Выключить звук' : 'Включить звук'; $('sound').firstElementChild.textContent = on ? '♫' : '♪̸';
  });
  function fullLabel() {
    const full = !!document.fullscreenElement || !!document.webkitFullscreenElement || fallbackFull;
    $('fullscreen').setAttribute('aria-label', full ? 'Выйти из полного экрана' : 'Полный экран'); $('fullscreen').title = full ? 'Выйти из полного экрана' : 'Полный экран';
    $('fullscreen').querySelector('.full-label').textContent = full ? 'ВЫЙТИ ИЗ ПОЛНОГО ЭКРАНА' : 'ПОЛНЫЙ ЭКРАН';
    $('fullscreen').firstElementChild.textContent = full ? '⊡' : '⛶';
  }
  $('fullscreen').addEventListener('click', async () => {
    audio.unlock();
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.webkitFullscreenElement && document.webkitExitFullscreen) document.webkitExitFullscreen();
      else if (fallbackFull) { fallbackFull = false; $('game').classList.remove('immersive'); }
      else {
        const el = $('game'), request = el.requestFullscreen || el.webkitRequestFullscreen;
        if (request) await request.call(el); else throw new Error('Нет Fullscreen API');
      }
    } catch (_) {
      fallbackFull = !fallbackFull; $('game').classList.toggle('immersive', fallbackFull); window.scrollTo(0, 0);
      if (screen === 'playing') toast('Используем всю доступную область экрана', 3);
    }
    fullLabel(); renderer.resize();
  });
  document.addEventListener('fullscreenchange', () => { fullLabel(); renderer.resize(); });
  document.addEventListener('webkitfullscreenchange', () => { fullLabel(); renderer.resize(); });
  window.addEventListener('resize', () => { renderer.resize(); });
  window.addEventListener('orientationchange', clearInput);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', () => renderer.resize());
  window.addEventListener('blur', () => { clearInput(); if (screen === 'playing') setScreen('paused'); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { clearInput(); if (screen === 'playing') setScreen('paused'); } });
  const controlCodes = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space', 'KeyA', 'KeyD', 'KeyW'];
  window.addEventListener('keydown', e => {
    if (e.code === 'Escape' || e.code === 'KeyP') {
      e.preventDefault(); if (!e.repeat) {
        if (!$('restart-screen').classList.contains('hidden')) $('cancel-restart').click(); else pause();
      } return;
    }
    if (controlCodes.includes(e.code) && screen === 'playing') { e.preventDefault(); keys.add(e.code); audio.unlock(); }
  });
  window.addEventListener('keyup', e => { keys.delete(e.code); if (controlCodes.includes(e.code)) e.preventDefault(); });
  for (const id of controls) {
    const el = $(id);
    el.addEventListener('pointerdown', e => {
      e.preventDefault(); if (screen !== 'playing') return;
      el.setPointerCapture(e.pointerId); pointers.set(e.pointerId, id); el.classList.add('pressed'); audio.unlock();
    });
    const release = e => { pointers.delete(e.pointerId); el.classList.toggle('pressed', [...pointers.values()].includes(id)); };
    el.addEventListener('pointerup', release); el.addEventListener('pointercancel', release); el.addEventListener('lostpointercapture', release);
  }
  document.addEventListener('contextmenu', e => e.preventDefault());
  // Keep keyboard focus within the active child-friendly modal.
  document.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const modal = [...document.querySelectorAll('.modal')].find(el => !el.classList.contains('hidden'));
    if (!modal) return;
    const buttons = [...modal.querySelectorAll('button')], index = buttons.indexOf(document.activeElement);
    if (e.shiftKey && index <= 0) { e.preventDefault(); buttons.at(-1).focus(); }
    else if (!e.shiftKey && (index === buttons.length - 1 || index < 0)) { e.preventDefault(); buttons[0].focus(); }
  });
  function processEvents() {
    for (const e of game.events.splice(0)) {
      audio.effect(e.type);
      if (e.type === 'star' || e.type === 'stomp') renderer.burst(e.x, e.y, e.type === 'star' ? 7 : 16);
      if (e.type === 'rescue') { renderer.burst(e.animal.x, e.animal.y - 35, 35, '#e9e5f5'); toast(e.animal.name + ': «Спасибо, Вика!»', 2.6); }
      if (e.type === 'saved') toast('Ещё один друг свободен! Спасено: ' + game.rescued + ' из 10', 2.8);
      if (e.type === 'checkpoint') toast('Контрольная точка! Все сердечки восстановлены.', 3);
      if (e.type === 'respawn') { renderer.camera.x = Math.max(0, game.player.x - renderer.viewW * .36); toast('Попробуем ещё раз! Зверята и звёздочки сохранены.', 4); }
      if (e.type === 'boss') { audio.setTheme('boss'); toast('Королева пауков! Дождись остановки и прыгай ей на голову.', 5); }
      if (e.type === 'bossRest') toast('Сейчас! Прыгай на голову Королеве!', 2.5);
      if (e.type === 'shield') toast('Сначала дождись, когда Королева остановится', 2.5);
      if (e.type === 'locked') toast('Сначала спасём всех! ' + (e.missing ? e.missing.name + ' ждёт левее, на лесной тропинке.' : ''), 4);
      if (e.type === 'victory') {
        audio.setTheme('victory'); setScreen('ending'); show('toast', false); show('boss-hud', false);
        renderer.burst(game.player.x, game.player.y, 90); audio.effect('victory');
      }
      if (e.type === 'won') { $('win-score').textContent = '★ ' + game.stars + ' звёздочек · 10 из 10 зверят спасены'; setScreen('won'); }
    }
  }
  let lastHud = '';
  function updateHud() {
    const p = game.player, b = game.level.boss;
    const code = [p.hp, game.stars, game.rescued, game.grove, b.hp, b.phase, b.active].join('|');
    if (lastHud === code) return; lastHud = code;
    $('hearts').innerHTML = Array.from({ length: 3 }, (_, i) => '<span' + (i >= p.hp ? ' class="lost"' : '') + '>♥</span>').join(' ');
    $('hearts').setAttribute('aria-label', 'Здоровье: ' + p.hp + ' из 3 сердечек');
    $('stars').textContent = game.stars; $('rescued').innerHTML = game.rescued + ' <i>/ 10</i>';
    $('grove').textContent = b.active ? 'Сердце Волшебного леса' : game.grove;
    [...$('trail-dots').children].forEach((el, i) => el.classList.toggle('saved', game.level.animals[i].saved));
    show('boss-hud', b.active && screen !== 'menu' && screen !== 'won');
    $('boss-health').style.width = b.hp / 5 * 100 + '%';
    $('boss-hint').textContent = b.phase === 'rest' ? 'Прыгай на голову — сейчас можно!' : 'Дождись, когда Королева остановится';
  }
  function frame(now) {
    const dt = Math.min(.05, last ? (now - last) / 1000 : .016); last = now;
    if (screen === 'playing' || screen === 'ending') {
      accumulator += dt;
      while (accumulator >= 1 / 120) { game.step(input(), 1 / 120); accumulator -= 1 / 120; processEvents(); }
    } else if (screen === 'menu' || screen === 'won') game.time += dt;
    renderer.draw(game, screen === 'paused' ? 0 : dt, screen === 'menu'); updateHud();
    $('scene').dataset.state = JSON.stringify({screen,x:+game.player.x.toFixed(2),y:+game.player.y.toFixed(2),hp:game.player.hp,stars:game.stars,rescued:game.rescued,anim:game.player.anim,sound:audio.enabled,audio:audio.ctx?.state || 'locked',theme:audio.theme});
    if (game.time > toastUntil) show('toast', false);
    requestAnimationFrame(frame);
  }
  renderer.ready.then(() => {
    $('play-label').textContent = 'ИГРАТЬ'; $('play').disabled = false;
    $('load-status').textContent = 'Доброе приключение · примерно 5–10 минут';
    requestAnimationFrame(frame);
  }).catch(err => {
    $('play-label').textContent = 'ЛЕС НЕ ЗАГРУЗИЛСЯ'; $('load-status').textContent = 'Проверь папку assets и обнови страницу. ' + err.message;
  });
  // Read-only diagnostics for reproducible browser QA; never exposes controls or personal data.
  window.forestStatus = () => ({ screen, mode: game.mode, x: game.player.x, y: game.player.y, hp: game.player.hp, rescued: game.rescued, stars: game.stars, anim: game.player.anim, rescue: !!game.rescue, bossHp: game.level.boss.hp, camera: { ...renderer.camera }, viewport: { width: renderer.width, height: renderer.height, scale: renderer.scale }, assetsLoaded: renderer.frames.length === 8, sound: { enabled: audio.enabled, state: audio.ctx?.state || 'locked', theme: audio.theme } });
})();
