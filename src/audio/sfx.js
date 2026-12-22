// Efectos de sonido sintetizados de 8 bits
export const SFX = {
  jump(eng) {
    eng.tone({ freq: 260, to: 620, dur: 0.14, type: 'square', vol: 0.3 });
    eng.noise({ dur: 0.04, vol: 0.06, freq: 2400 });
  },
  step(eng) {
    eng.noise({ dur: 0.025, vol: 0.05, freq: 700 });
  },
  land(eng) {
    eng.tone({ freq: 120, to: 65, dur: 0.06, type: 'triangle', vol: 0.22 });
  },
  star(eng) {
    eng.tone({ freq: 880, dur: 0.08, type: 'square', vol: 0.24 });
    eng.tone({ freq: 1318, dur: 0.12, type: 'square', vol: 0.2, delay: 0.06 });
    eng.tone({ freq: 1760, dur: 0.16, type: 'triangle', vol: 0.16, delay: 0.12 });
  },
  shoot(eng) {
    eng.tone({ freq: 740, to: 1480, dur: 0.1, type: 'pulse25', vol: 0.22 });
    eng.noise({ dur: 0.04, vol: 0.08, freq: 4200, type: 'highpass' });
  },
  hit(eng) {
    eng.tone({ freq: 420, to: 140, dur: 0.1, type: 'sawtooth', vol: 0.26 });
    eng.noise({ dur: 0.07, vol: 0.18, freq: 1400 });
  },
  hurt(eng) {
    eng.tone({ freq: 340, to: 90, dur: 0.28, type: 'sawtooth', vol: 0.34 });
    eng.noise({ dur: 0.14, vol: 0.22, freq: 900 });
  },
  enemyDefeat(eng) {
    eng.tone({ freq: 520, to: 180, dur: 0.16, type: 'square', vol: 0.24 });
    eng.noise({ dur: 0.12, vol: 0.16, freq: 1600 });
    eng.tone({ freq: 740, dur: 0.09, type: 'triangle', vol: 0.14, delay: 0.08 });
  },
  checkpoint(eng) {
    const notes = [523, 659, 784, 1046];
    notes.forEach((f, i) => eng.tone({ freq: f, dur: 0.14, type: 'square', vol: 0.22, delay: i * 0.07 }));
  },
  portal(eng) {
    eng.tone({ freq: 220, to: 880, dur: 0.45, type: 'triangle', vol: 0.28 });
    eng.tone({ freq: 440, to: 1320, dur: 0.4, type: 'pulse25', vol: 0.14, delay: 0.08 });
  },
  bossStart(eng) {
    eng.tone({ freq: 110, to: 82, dur: 0.5, type: 'sawtooth', vol: 0.3 });
    eng.tone({ freq: 165, to: 123, dur: 0.5, type: 'square', vol: 0.18, delay: 0.1 });
    eng.noise({ dur: 0.4, vol: 0.14, freq: 600 });
  },
  bossDefeat(eng) {
    for (let i = 0; i < 6; i++) {
      eng.noise({ dur: 0.14, vol: 0.22, freq: 700 + i * 240, delay: i * 0.1 });
      eng.tone({ freq: 220 - i * 20, to: 60, dur: 0.18, type: 'sawtooth', vol: 0.2, delay: i * 0.1 });
    }
    const fanfare = [523, 659, 784, 1046, 1318];
    fanfare.forEach((f, i) => eng.tone({ freq: f, dur: 0.24, type: 'square', vol: 0.22, delay: 0.7 + i * 0.1 }));
  },
  levelComplete(eng) {
    const notes = [523, 659, 784, 1046, 784, 1046];
    notes.forEach((f, i) => eng.tone({ freq: f, dur: 0.18, type: 'pulse25', vol: 0.24, delay: i * 0.11 }));
  },
  win(eng) {
    const notes = [523, 659, 784, 1046, 880, 1046, 1318, 1568];
    notes.forEach((f, i) => {
      eng.tone({ freq: f, dur: 0.35, type: 'square', vol: 0.22, delay: i * 0.18 });
      eng.tone({ freq: f / 2, dur: 0.35, type: 'triangle', vol: 0.25, delay: i * 0.18 });
    });
  },
  death(eng) {
    const notes = [392, 349, 311, 261];
    notes.forEach((f, i) => eng.tone({ freq: f, dur: 0.22, type: 'square', vol: 0.24, delay: i * 0.16 }));
  },
  select(eng) {
    eng.tone({ freq: 660, dur: 0.06, type: 'square', vol: 0.18 });
    eng.tone({ freq: 990, dur: 0.07, type: 'square', vol: 0.14, delay: 0.04 });
  },
  pause(eng) {
    eng.tone({ freq: 440, dur: 0.08, type: 'square', vol: 0.18 });
    eng.tone({ freq: 330, dur: 0.1, type: 'square', vol: 0.18, delay: 0.07 });
  },
  shield(eng) {
    eng.tone({ freq: 300, to: 180, dur: 0.09, type: 'triangle', vol: 0.22 });
    eng.noise({ dur: 0.05, vol: 0.1, freq: 3200, type: 'highpass' });
  },
  bossAttack(eng) {
    eng.tone({ freq: 180, to: 90, dur: 0.22, type: 'sawtooth', vol: 0.22 });
    eng.noise({ dur: 0.12, vol: 0.12, freq: 1100 });
  },
  explode(eng) {
    eng.noise({ dur: 0.22, vol: 0.25, freq: 900 });
    eng.tone({ freq: 150, to: 45, dur: 0.22, type: 'triangle', vol: 0.22 });
  },
};

export function play(engine, name) {
  const fn = SFX[name];
  if (fn) fn(engine);
}
