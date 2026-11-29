/* =====================================================================
   Saut de ligne — son
   Musique composée à la volée (WebAudio) : chaque niveau a son tempo, sa
   tonalité et sa grille d'accords ; la mélodie est tirée d'une graine pour
   être toujours la même. La musique est calée sur la position dans le
   niveau : elle peut repartir de n'importe quel drapeau.
   ===================================================================== */
(function (root) {
  'use strict';

  const SCALES = {
    major: [0, 2, 4, 5, 7, 9, 11],
    minor: [0, 2, 3, 5, 7, 8, 10],
  };
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // Prépare une chanson : mélodie de 4 mesures répétée, avec variations par section
  function compose(song, bpm) {
    const scale = SCALES[song.scale] || SCALES.minor;
    const r = rng(song.seed * 7919 + 13);
    const deg = (d, oct = 0) => song.root + scale[((d % 7) + 7) % 7] + 12 * (Math.floor(d / 7) + oct);
    // motif rythmique de la mélodie (16 doubles-croches) : 1 = note
    const rhythms = [
      [1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 0],
      [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1],
      [1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0],
    ];
    const rh = rhythms[Math.floor(r() * rhythms.length)];
    const melody = []; // 4 mesures × 16 pas : degré relatif ou null
    for (let bar = 0; bar < 4; bar++) {
      const chord = song.prog[bar % song.prog.length];
      let cur = chord + 7; // autour de l'accord, une octave plus haut
      for (let st = 0; st < 16; st++) {
        if (!rh[st]) { melody.push(null); continue; }
        if (st % 4 === 0) cur = chord + 7 + [0, 2, 4][Math.floor(r() * 3)]; // temps fort : note de l'accord
        else cur += [-1, 1, 1, 2, -2][Math.floor(r() * 5)];
        melody.push(cur);
      }
    }
    // la 3e mesure reprend la 1re (refrain)
    for (let st = 0; st < 16; st++) melody[32 + st] = melody[st] === null ? null : melody[st];
    return { bpm, step: 60 / bpm / 4, deg, melody, prog: song.prog };
  }

  const A = {
    ctx: null, master: null, music: null, sfx: null, delay: null, noise: null,
    muted: false, timer: null, cur: null, t0: 0, nextStep: 0, beatCb: null,

    init() {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const c = this.ctx = new AC();
      this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : 0.8;
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 4;
      this.master.connect(comp).connect(c.destination);
      this.music = c.createGain(); this.music.gain.value = 0.55; this.music.connect(this.master);
      this.sfx = c.createGain(); this.sfx.gain.value = 0.7; this.sfx.connect(this.master);
      // écho pour la mélodie
      this.delay = c.createDelay(1); const fb = c.createGain(); const dl = c.createGain();
      fb.gain.value = 0.3; dl.gain.value = 0.25;
      this.delay.connect(fb).connect(this.delay); this.delay.connect(dl).connect(this.music);
      // bruit blanc partagé
      const len = c.sampleRate;
      this.noise = c.createBuffer(1, len, c.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    },

    setMuted(m) {
      this.muted = m;
      if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.8, this.ctx.currentTime, 0.02);
    },

    // ---------------- instruments ----------------
    env(g, t, a, peak, dec) {
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
    },
    osc(type, f, t, dur, peak, out, a = 0.005) {
      const c = this.ctx, o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t);
      this.env(g, t, a, peak, dur);
      o.connect(g).connect(out); o.start(t); o.stop(t + a + dur + 0.05);
      return o;
    },
    noiseHit(t, dur, peak, type, freq, out, q = 1) {
      const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = this.noise; f.type = type; f.frequency.value = freq; f.Q.value = q;
      this.env(g, t, 0.002, peak, dur);
      s.connect(f).connect(g).connect(out);
      s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
    },
    kick(t) {
      const c = this.ctx, o = c.createOscillator(), g = c.createGain();
      o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
      this.env(g, t, 0.002, 0.9, 0.26);
      o.connect(g).connect(this.music); o.start(t); o.stop(t + 0.35);
    },
    snare(t) {
      this.noiseHit(t, 0.16, 0.35, 'bandpass', 1900, this.music, 0.8);
      this.osc('triangle', 190, t, 0.08, 0.25, this.music);
    },
    hat(t, open) { this.noiseHit(t, open ? 0.12 : 0.035, open ? 0.12 : 0.09, 'highpass', 7500, this.music); },
    bass(t, f, dur) {
      const c = this.ctx, o = c.createOscillator(), fl = c.createBiquadFilter(), g = c.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t);
      fl.type = 'lowpass'; fl.Q.value = 6;
      fl.frequency.setValueAtTime(1400, t); fl.frequency.exponentialRampToValueAtTime(220, t + dur);
      this.env(g, t, 0.005, 0.32, dur);
      o.connect(fl).connect(g).connect(this.music); o.start(t); o.stop(t + dur + 0.05);
    },
    lead(t, f, dur) {
      const c = this.ctx, g = c.createGain();
      this.env(g, t, 0.006, 0.11, dur);
      g.connect(this.music); g.connect(this.delay);
      for (const det of [-6, 6]) {
        const o = c.createOscillator(); o.type = 'square';
        o.frequency.setValueAtTime(f, t); o.detune.value = det;
        o.connect(g); o.start(t); o.stop(t + dur + 0.05);
      }
    },
    pad(t, notes, dur) {
      const c = this.ctx, fl = c.createBiquadFilter(), g = c.createGain();
      fl.type = 'lowpass'; fl.frequency.value = 900;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.06, t + 0.25);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      fl.connect(g).connect(this.music);
      for (const n of notes) {
        const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(n); o.detune.value = (Math.random() - 0.5) * 14;
        o.connect(fl); o.start(t); o.stop(t + dur + 0.05);
      }
    },

    // ---------------- séquenceur ----------------
    playStep(n, t) {
      const S = this.cur, bar = Math.floor(n / 16), st = n % 16;
      // structure en 16 mesures : intro (4), couplet (4), refrain (6), pause (2)
      const sec = bar % 16;
      const intro = sec < 4, chorus = sec >= 8 && sec < 14, brk = sec >= 14;
      const chord = S.prog[bar % S.prog.length];
      const triad = [S.deg(chord), S.deg(chord + 2), S.deg(chord + 4)];
      if (st % 4 === 0 && !brk) this.kick(t);
      if (!intro && !brk && (st === 4 || st === 12)) this.snare(t);
      if (chorus && st === 14 && bar % 2) this.snare(t);
      if (!brk && st % 2 === 0 && !intro) this.hat(t, st % 4 === 2 && chorus);
      if (intro && st % 4 === 2) this.hat(t, false);
      // basse sur les contretemps (effet « pompe »)
      if (!brk && st % 4 === 2) this.bass(t, mtof(S.deg(chord, -2)), S.step * 1.8);
      if (chorus && st % 4 === 3) this.bass(t, mtof(S.deg(chord, -1)), S.step * 0.9);
      if (st === 0) this.pad(t, triad, S.step * 16);
      // mélodie
      if (!intro) {
        const m = S.melody[(bar % 4) * 16 + st];
        if (m !== null && (chorus || st % 2 === 0)) this.lead(t, mtof(S.deg(m) + (chorus ? 12 : 0)), S.step * (chorus ? 1.2 : 1.6));
      }
      if (st % 4 === 0 && this.beatCb) {
        const delay = Math.max(0, (t - this.ctx.currentTime) * 1000);
        const strong = st === 0;
        setTimeout(() => this.beatCb && this.beatCb(strong), delay);
      }
    },

    startMusic(song, bpm, offset = 0) {
      this.init();
      if (!this.ctx) return;
      this.stopMusic(true);
      this.cur = compose(song, bpm);
      this.delay.delayTime.value = this.cur.step * 3; // écho en rythme
      const now = this.ctx.currentTime + 0.06;
      this.t0 = now - offset;
      this.nextStep = Math.max(0, Math.ceil((now - this.t0) / this.cur.step - 1e-6));
      this.music.gain.cancelScheduledValues(this.ctx.currentTime);
      this.music.gain.setValueAtTime(0.55, this.ctx.currentTime);
      const tick = () => {
        const until = this.ctx.currentTime + 0.12;
        while (this.t0 + this.nextStep * this.cur.step < until) {
          this.playStep(this.nextStep, this.t0 + this.nextStep * this.cur.step);
          this.nextStep++;
        }
      };
      tick();
      this.timer = setInterval(tick, 25);
    },

    stopMusic(instant) {
      if (this.timer) { clearInterval(this.timer); this.timer = null; }
      if (!this.ctx) return;
      const g = this.music.gain, t = this.ctx.currentTime;
      g.cancelScheduledValues(t);
      g.setValueAtTime(g.value, t);
      g.linearRampToValueAtTime(0, t + (instant ? 0.02 : 0.35));
      // nouvelle sortie : les notes déjà programmées s'éteignent avec l'ancienne
      const old = this.music;
      this.music = this.ctx.createGain(); this.music.gain.value = 0.55; this.music.connect(this.master);
      this.delay.disconnect();
      const fb = this.ctx.createGain(), dl = this.ctx.createGain();
      fb.gain.value = 0.3; dl.gain.value = 0.25;
      this.delay = this.ctx.createDelay(1); this.delay.delayTime.value = 0.75 * (this.cur ? this.cur.step * 3 : 0.3);
      this.delay.connect(fb).connect(this.delay); this.delay.connect(dl).connect(this.music);
      setTimeout(() => old.disconnect(), 600);
    },

    // ---------------- bruitages ----------------
    play(name) {
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime, out = this.sfx;
      switch (name) {
        case 'death': // papier froissé
          for (let i = 0; i < 7; i++) this.noiseHit(t + i * 0.022 + Math.random() * 0.01, 0.05, 0.5, 'bandpass', 900 + Math.random() * 2500, out, 1.5);
          this.osc('sawtooth', 120, t, 0.25, 0.25, out).frequency.exponentialRampToValueAtTime(40, t + 0.25);
          break;
        case 'coin':
          this.osc('triangle', 1318, t, 0.12, 0.3, out);
          this.osc('triangle', 1976, t + 0.07, 0.22, 0.3, out);
          break;
        case 'portal': {
          const o = this.osc('sine', 300, t, 0.3, 0.25, out, 0.02);
          o.frequency.exponentialRampToValueAtTime(900, t + 0.3);
          break;
        }
        case 'pad': {
          const o = this.osc('square', 220, t, 0.15, 0.12, out);
          o.frequency.exponentialRampToValueAtTime(660, t + 0.15);
          break;
        }
        case 'ring': this.osc('sine', 880, t, 0.1, 0.2, out); break;
        case 'check': this.osc('triangle', 660, t, 0.1, 0.25, out); this.osc('triangle', 990, t + 0.06, 0.15, 0.25, out); break;
        case 'click': this.osc('triangle', 520, t, 0.05, 0.15, out); break;
        case 'win':
          [0, 4, 7, 12, 16].forEach((n, i) => this.osc('square', mtof(72 + n), t + i * 0.09, 0.35, 0.12, out));
          break;
      }
    },
  };

  root.Sound = A;
})(window);
