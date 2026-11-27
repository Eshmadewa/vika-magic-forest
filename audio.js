(function (root) {
  'use strict';
  class ForestAudio {
    constructor() { this.ctx = null; this.enabled = true; this.paused = true; this.theme = 'forest'; this.noteIndex = 0; this.nextNote = 0; }
    async unlock() {
      try {
        if (!this.ctx) {
          const Audio = window.AudioContext || window.webkitAudioContext; if (!Audio) return;
          this.ctx = new Audio(); this.master = this.ctx.createGain(); this.master.gain.value = this.enabled ? .33 : 0; this.master.connect(this.ctx.destination);
          this.timer = setInterval(() => this.schedule(), 100);
        }
        if (this.ctx.state === 'suspended') await this.ctx.resume();
        this.nextNote = Math.max(this.nextNote, this.ctx.currentTime + .04);
      } catch (_) { /* A browser without Web Audio can still play the whole game. */ }
    }
    toggle() {
      this.enabled = !this.enabled;
      if (this.master) this.master.gain.setTargetAtTime(this.enabled ? .33 : 0, this.ctx.currentTime, .04);
      this.unlock(); return this.enabled;
    }
    setTheme(name) { if (name !== this.theme) { this.theme = name; this.noteIndex = 0; if (this.ctx) this.nextNote = this.ctx.currentTime + .05; } }
    tone(midi, when, duration, volume = .14, type = 'sine') {
      if (!this.ctx) return;
      const o = this.ctx.createOscillator(), gain = this.ctx.createGain();
      o.type = type; o.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
      gain.gain.setValueAtTime(0, when); gain.gain.linearRampToValueAtTime(volume, when + .012); gain.gain.exponentialRampToValueAtTime(.0001, when + duration);
      o.connect(gain); gain.connect(this.master); o.start(when); o.stop(when + duration + .02);
    }
    schedule() {
      if (!this.ctx || this.paused || !this.enabled || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime; if (this.nextNote < now) this.nextNote = now + .03;
      const forest = [72, 76, 79, 83, 79, 76, 74, 79, 72, 76, 81, 79, 76, 74, 71, 67, 69, 72, 76, 79, 76, 72, 74, 76, 67, 71, 74, 79, 76, 74, 72, 67];
      const boss = [57, 64, 69, 72, 71, 69, 64, 60, 55, 62, 67, 71, 69, 67, 62, 59];
      const victory = [72, 76, 79, 84, 83, 79, 81, 84, 79, 76, 77, 81, 79, 76, 74, 72];
      const seq = this.theme === 'boss' ? boss : this.theme === 'victory' ? victory : forest;
      const beat = this.theme === 'boss' ? .24 : this.theme === 'victory' ? .3 : .38;
      while (this.nextNote < now + .35) {
        const n = this.noteIndex++, note = seq[n % seq.length];
        this.tone(note, this.nextNote, beat * 2.6, .11, 'sine'); this.tone(note + 12, this.nextNote, beat * 1.7, .025, 'triangle');
        if (n % 4 === 0) { const bass = this.theme === 'boss' ? [45, 43][Math.floor(n / 8) % 2] : [48, 45, 53, 43][Math.floor(n / 8) % 4]; this.tone(bass, this.nextNote, beat * 5, .095, 'triangle'); this.tone(bass + 7, this.nextNote + beat, beat * 3, .035); }
        this.nextNote += beat;
      }
    }
    effect(name) {
      if (!this.ctx || !this.enabled) return;
      const sequences = { jump: [67, 74], star: [84, 91], stomp: [60, 72, 79], rescue: [72, 76, 79, 84, 88], saved: [79, 84, 91], checkpoint: [67, 72, 76, 79], hurt: [60, 55], victory: [72, 76, 79, 84, 79, 84, 88, 91], web: [53, 50] };
      const seq = sequences[name]; if (!seq) return;
      seq.forEach((n, i) => this.tone(n, this.ctx.currentTime + .01 + i * .075, .25, name === 'hurt' ? .11 : .18, name === 'hurt' ? 'triangle' : 'sine'));
    }
  }
  root.ForestAudio = ForestAudio;
})(globalThis);
