import assert from 'node:assert/strict';

// Entorno mínimo de canvas para poder importar los módulos de arte en Node
function fakeCtx() {
  return {
    imageSmoothingEnabled: false, globalAlpha: 1, fillStyle: '#fff',
    globalCompositeOperation: 'source-over',
    fillRect() {}, drawImage() {}, translate() {}, scale() {},
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
    beginPath() {}, arc() {}, fill() {},
  };
}
globalThis.document = {
  createElement: () => ({ width: 0, height: 0, getContext: () => fakeCtx() }),
};
globalThis.window = {
  addEventListener() {}, matchMedia: () => ({ matches: false }), innerWidth: 390, innerHeight: 844,
};
globalThis.localStorage = (() => {
  const m = new Map();
  return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) };
})();

const { LEVELS, buildLevel, getLevel } = await import('../src/game/levels.js');
const { moveAndCollide, rectsOverlap } = await import('../src/core/physics.js');
const { BOSS_CONFIG, Boss } = await import('../src/game/bosses.js');
const { Player } = await import('../src/game/player.js');
const { MUSIC } = await import('../src/audio/music.js');
const { noteToFreq } = await import('../src/audio/chiptune.js');
const { SaveData } = await import('../src/core/save.js');
const { getHeroFrame } = await import('../src/art/heroSprites.js');
const { getBossFrame } = await import('../src/art/bossSprites.js');

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`  ✓ ${name}`);
}

console.log('El Principito — pruebas del motor y del juego');

test('existen exactamente diez niveles con identidades y jefes distintos', () => {
  assert.equal(LEVELS.length, 10);
  assert.equal(new Set(LEVELS.map(l => l.id)).size, 10);
  assert.equal(new Set(LEVELS.map(l => l.boss)).size, 10);
  assert.equal(new Set(LEVELS.map(l => l.name)).size, 10);
  assert.equal(new Set(LEVELS.map(l => l.quote)).size, 10);
  for (let i = 1; i <= 10; i++) assert.equal(getLevel(i).id, i);
});

test('los diez niveles se generan con suelo, estrellas, checkpoints y arena de jefe', () => {
  for (const def of LEVELS) {
    const lv = buildLevel(def);
    assert.ok(lv.platforms.length > 10, `nivel ${def.id} sin plataformas`);
    assert.ok(lv.stars.length >= def.stars, `nivel ${def.id} sin estrellas`);
    assert.ok(lv.enemies.length > 0, `nivel ${def.id} sin enemigos`);
    assert.equal(lv.checkpoints.length, def.checkpoints);
    assert.ok(lv.bossArena && lv.bossArena.w >= 300);
    assert.ok(lv.hazards.length > 0 || lv.gravityZones.length > 0 || lv.meteorRain, `nivel ${def.id} sin obstáculos`);
    assert.ok(lv.spawn.y < 190);
  }
});

test('los diez niveles tienen perfiles de obstáculos diferentes', () => {
  const sigs = LEVELS.map(l => buildLevel(l));
  const profiles = new Set(sigs.map(l => l.def.profile));
  assert.equal(profiles.size, 10);
  const hazardSets = new Set(sigs.map(l => l.hazards.map(h => h.kind).sort().join(',')));
  assert.ok(hazardSets.size >= 7, 'debe haber variedad real de obstáculos');
});

test('físicas: colisión con suelo y pared', () => {
  const ground = [{ x: 0, y: 100, w: 200, h: 30, kind: 'ground', active: true }];
  const body = { x: 50, y: 85, w: 13, h: 19, vx: 20, vy: 120 };
  const hit = moveAndCollide(body, ground, 0.1);
  assert.equal(hit.onGround, true);
  assert.equal(body.y + body.h, 100);

  const wall = [{ x: 80, y: 0, w: 20, h: 150, kind: 'solid', active: true }];
  const b2 = { x: 60, y: 50, w: 13, h: 19, vx: 100, vy: 0 };
  const hit2 = moveAndCollide(b2, wall, 0.1);
  assert.equal(hit2.hitWall, 1);
  assert.equal(b2.x + b2.w, 80);
});

test('físicas: plataformas de un solo sentido solo aterrizan desde arriba', () => {
  const one = [{ x: 0, y: 100, w: 100, h: 8, kind: 'oneway', active: true }];
  const fromBelow = { x: 20, y: 110, w: 13, h: 19, vx: 0, vy: -80 };
  moveAndCollide(fromBelow, one, 0.05);
  assert.ok(fromBelow.y > 100, 'no debe bloquear al subir desde abajo');
  const fromAbove = { x: 20, y: 70, w: 13, h: 19, vx: 0, vy: 160 };
  const hit = moveAndCollide(fromAbove, one, 0.2);
  assert.equal(hit.onGround, true);
  assert.equal(fromAbove.y + fromAbove.h, 100);
});

test('el Principito salta, se mueve, ataca y recibe daño con invulnerabilidad', () => {
  const p = new Player();
  p.reset(20, 100);
  const world = {
    platforms: [{ x: 0, y: 120, w: 400, h: 40, kind: 'ground', active: true }],
    getGravityScale: () => 1,
    spawnPlayerProjectile: () => { world.shots++; },
    onPlayerHurt: () => { world.hurts++; },
    shots: 0, hurts: 0,
  };
  const input = {
    moveX: 1, jumpHeld: true,
    consumeJump: () => true, consumeAttack: () => true,
  };
  p.update(1 / 60, input, world);
  assert.equal(world.shots, 1);
  assert.ok(p.vy < 0, 'debe impulsarse hacia arriba al saltar');
  assert.equal(p.facing, 1);
  p.spawnGrace = 0;
  assert.equal(p.hurt(1, 100, world), true);
  assert.equal(p.hearts, 4);
  assert.equal(p.hurt(1, 100, world), false, 'invulnerabilidad tras recibir daño');
  assert.equal(world.hurts, 1);
});

test('los diez jefes tienen configuración, patrones y pueden ser derrotados', () => {
  for (let id = 1; id <= 10; id++) {
    const cfg = BOSS_CONFIG[id];
    assert.ok(cfg && cfg.hp >= 10, `jefe ${id} sin vida`);
    assert.ok(cfg.patterns >= 2, `jefe ${id} con menos de dos patrones`);
    const arena = { x: 1000, y: 190, w: 380, groundY: 190, bossX: 1300, bossY: 140 };
    const boss = new Boss(id, arena, {});
    boss.active = true;
    boss.state = 'recover';
    const stubWorld = {
      player: { x: 1050, y: 160, w: 13, h: 19, hurt() {}, dead: false },
      boss, hasDecoys: () => false, shake() {}, sfx() {},
      getGravityScale: () => 1, spawnBossProjectile() {}, spawnBossHazard() {},
      setDarkness() {}, setGravityScale() {}, spawnDecoys() {},
      absorbPlayerProjectiles() {}, rearrangeArenaPlatforms() {}, resetArenaPlatforms() {},
      particles: { burst() {}, dust() {}, sparkle() {} },
      onBossDefeated() { this.defeatedCalled = true; },
      defeatedCalled: false,
    };
    boss.world = stubWorld;
    // Al menos un patrón debe poder ejecutarse sin lanzar excepciones
    for (let pat = 0; pat < cfg.patterns; pat++) {
      boss.state = 'attack';
      boss.pattern = pat;
      boss.timer = 0.6;
      boss.onAttack(0.016, {
        ...stubWorld,
        spawnBossProjectile() {}, spawnBossHazard() {}, setDarkness() {}, setGravityScale() {},
        spawnDecoys() {}, absorbPlayerProjectiles() {}, rearrangeArenaPlatforms() {},
      });
    }
    boss.state = 'recover';
    let hits = 0;
    while (!boss.defeated && hits < 60) {
      boss.takeDamage(1, stubWorld);
      hits++;
    }
    assert.equal(boss.defeated, true, `jefe ${id} no se pudo derrotar`);
    assert.equal(stubWorld.defeatedCalled, true);
  }
});

test('sprites del Principito y de los diez jefes se generan con dimensiones correctas', () => {
  for (const pose of ['idle', 'walk', 'jump', 'fall', 'hurt', 'attack', 'victory', 'defeat']) {
    const s = getHeroFrame(pose, 0, 1);
    assert.equal(s.width, 20);
    assert.equal(s.height, 24);
  }
  for (let id = 1; id <= 10; id++) {
    const s = getBossFrame(id, 'idle', 0, -1, 0);
    assert.equal(s.width, 56);
    assert.equal(s.height, 48);
  }
});

test('música: hay pistas válidas para menú, diez niveles, jefe y final', () => {
  const expected = ['menu', ...Array.from({ length: 10 }, (_, i) => `level${i + 1}`), 'boss', 'ending'];
  for (const key of expected) {
    const t = MUSIC[key];
    assert.ok(t && t.bpm > 60 && t.lead.length >= 30, `pista ${key} inválida`);
    assert.equal(t.bass.length, t.lead.length);
    for (const n of t.lead) if (n !== '-') assert.ok(noteToFreq(n) > 0, `nota inválida en ${key}: ${n}`);
  }
});

test('guardado: progresión, estrellas y ajustes persisten', () => {
  const save = new SaveData();
  save.reset();
  assert.equal(save.unlocked, 1);
  save.completeLevel(1, 17, 2500);
  assert.equal(save.unlocked, 2);
  assert.equal(save.getStars(1), 17);
  save.completeLevel(1, 10, 1000);
  assert.equal(save.getStars(1), 17, 'conserva el mejor resultado');
  assert.equal(save.data.bestScore, 2500);
  save.updateSettings({ musicVolume: 0.2, musicMuted: true });
  const reloaded = new SaveData();
  assert.equal(reloaded.unlocked, 2);
  assert.equal(reloaded.settings.musicVolume, 0.2);
  assert.equal(reloaded.settings.musicMuted, true);
});

test('rectsOverlap detecta colisiones correctamente', () => {
  assert.equal(rectsOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 9, y: 9, w: 5, h: 5 }), true);
  assert.equal(rectsOverlap({ x: 0, y: 0, w: 10, h: 10 }, { x: 10, y: 10, w: 5, h: 5 }), false);
});

console.log(`\n${passed} pruebas superadas.`);
