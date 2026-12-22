// Sintetizador chiptune de 8 bits con Web Audio API (sin archivos externos)
const NOTE_RE = /^([A-G])([#b]?)(-?\d)$/;
const SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function noteToFreq(note) {
  if (typeof note === 'number') return note;
  const m = NOTE_RE.exec(note);
  if (!m) return 0;
  let semi = SEMITONES[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  const octave = parseInt(m[3], 10);
  const midi = (octave + 1) * 12 + semi;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export class ChiptuneEngine {
  constructor(settings) {
    this.ctx = null;
    this.master = null;
    this.musicBus = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.reverb = null;
    this.noiseBuffer = null;
    this.dutyWave = null;
    this.track = null;
    this.step = 0;
    this.nextNoteTime = 0;
    this.timer = null;
    this.playing = false;
    this.settings = settings;
  }

  unlock() {
    if (typeof window === 'undefined') return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!this.ctx) {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.85;
      this.master.connect(this.ctx.destination);
      this.musicBus = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.connect(this.master);
      this.sfxGain.connect(this.master);
      this._buildReverb();
      this.applySettings();
      this._buildNoise();
      this._buildDutyWave();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  // Reverb suave generado proceduralmente para la sensación de inmensidad
  _buildReverb() {
    const len = Math.floor(this.ctx.sampleRate * 2.2);
    const buf = this.ctx.createBuffer(2, len, this.ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const fade = Math.pow(1 - i / len, 2.8);
        data[i] = (Math.random() * 2 - 1) * fade * 0.45;
      }
    }
    this.reverb = this.ctx.createConvolver();
    this.reverb.buffer = buf;
    const wet = this.ctx.createGain();
    wet.gain.value = 0.24;
    this.musicBus.connect(this.musicGain);
    this.musicBus.connect(this.reverb);
    this.reverb.connect(wet);
    wet.connect(this.musicGain);
  }

  _buildNoise() {
    const len = this.ctx.sampleRate * 0.6;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buf;
  }

  _buildDutyWave() {
    // Onda de pulso 25% para el timbre clásico de NES
    const real = new Float32Array(32);
    const imag = new Float32Array(32);
    for (let n = 1; n < 32; n++) {
      imag[n] = (2 / (n * Math.PI)) * Math.sin((n * Math.PI) * 0.25);
      real[n] = 0;
    }
    this.dutyWave = this.ctx.createPeriodicWave(real, imag, { disableNormalization: false });
  }

  applySettings() {
    if (!this.ctx) return;
    const s = this.settings;
    const t = this.ctx.currentTime;
    this.musicGain.gain.setTargetAtTime(s.musicMuted ? 0 : s.musicVolume * 0.6, t, 0.02);
    this.sfxGain.gain.setTargetAtTime(s.sfxMuted ? 0 : s.sfxVolume * 0.55, t, 0.02);
  }

  tone({ freq, dur = 0.12, type = 'square', vol = 0.3, to = null, delay = 0, channel = 'sfx', attack = 0.005 }) {
    if (!this.ctx || freq <= 0) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    if (type === 'pulse25' && this.dutyWave) osc.setPeriodicWave(this.dutyWave);
    else osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(channel === 'music' ? this.musicBus : this.sfxGain);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noise({ dur = 0.08, vol = 0.25, freq = 1200, delay = 0, channel = 'sfx', type = 'lowpass' }) {
    if (!this.ctx || !this.noiseBuffer) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, t);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(channel === 'music' ? this.musicGain : this.sfxGain);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  // Secuenciador con lookahead para ritmo estable
  playTrack(track) {
    this.unlock();
    if (!this.ctx || !track) return;
    if (this.track === track && this.playing) return;
    this.track = track;
    this.step = 0;
    this.playing = true;
    this.nextNoteTime = this.ctx.currentTime + 0.05;
    if (!this.timer) this.timer = setInterval(() => this._schedule(), 25);
  }

  stopMusic() {
    this.playing = false;
    this.track = null;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  setPaused(paused) {
    if (!this.ctx) return;
    if (paused) {
      this.musicGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03);
    } else {
      this.applySettings();
      if (this.track) this.nextNoteTime = this.ctx.currentTime + 0.04;
    }
  }

  _schedule() {
    if (!this.playing || !this.track || !this.ctx) return;
    const stepDur = 60 / this.track.bpm / 4; // semicorcheas
    while (this.nextNoteTime < this.ctx.currentTime + 0.14) {
      this._playStep(this.step, this.nextNoteTime, stepDur);
      this.step = (this.step + 1) % this.track.length;
      this.nextNoteTime += stepDur;
    }
  }

  // Timbre ambiental: campanillas delicadas, pads etéreos y drones cálidos.
  // Sin percusiones ni sonidos estridentes; los efectos siguen usando SFX intactos.
  _playStep(step, when, stepDur) {
    const tr = this.track;
    const delay = Math.max(0, when - this.ctx.currentTime);
    const lead = tr.lead?.[step];
    if (lead && lead !== '-') {
      const freq = noteToFreq(lead);
      if (freq) {
        // Campanilla celestial con cola suave y eco
        this.tone({ freq, dur: stepDur * (tr.leadDur || 6), type: 'sine', vol: 0.17, delay, channel: 'music', attack: 0.014 });
        this.tone({ freq: freq * 2, dur: stepDur * 2.6, type: 'sine', vol: 0.04, delay, channel: 'music', attack: 0.01 });
        this.tone({ freq, dur: stepDur * 2.8, type: 'triangle', vol: 0.028, delay: delay + stepDur * 1.8, channel: 'music', attack: 0.03 });
      }
    }
    const harm = tr.harmony?.[step];
    if (harm && harm !== '-') {
      const freq = noteToFreq(harm);
      if (freq) {
        this.tone({ freq, dur: stepDur * 7.5, type: 'sine', vol: 0.06, delay, channel: 'music', attack: 0.22 });
        this.tone({ freq: freq * 1.003, dur: stepDur * 7.5, type: 'triangle', vol: 0.018, delay, channel: 'music', attack: 0.3 });
      }
    }
    const bass = tr.bass?.[step];
    if (bass && bass !== '-') {
      const freq = noteToFreq(bass);
      if (freq) {
        this.tone({ freq, dur: stepDur * 10, type: 'sine', vol: 0.12, delay, channel: 'music', attack: 0.2 });
        this.tone({ freq: freq * 2, dur: stepDur * 6, type: 'triangle', vol: 0.018, delay, channel: 'music', attack: 0.28 });
      }
    }
  }
}
