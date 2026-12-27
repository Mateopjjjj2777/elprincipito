import { mulberry32 } from '../art/pixel.js';

// Configuración declarativa de los DIEZ niveles. Un único generador construye
// todos los escenarios a partir de estos perfiles, sin duplicar lógica.
export const LEVELS = [
  {
    id: 1, name: 'El pequeño planeta B-612', short: 'B-612',
    quote: '«Si me miras el cielo, como yo amo una flor en una de esas estrellas, será como si todas las estrellas florecieran.»',
    intro: 'En su diminuto planeta, el Principito descubre que algo amenaza su rosa.',
    boss: 1, bossName: 'El Coloso de los Baobabs', bossQuote: '«Las raíces crecen antes de que nadie las oiga.»',
    length: 2400, gap: [26, 34], step: 10, decor: 'baobab', extraDecor: 'volcano',
    enemyTypes: ['baobabSpore', 'thornSlug'], hazards: ['spikes', 'geyserFire'],
    platformKind: 'solid', floatKind: 'solid', floating: 12, stars: 26, checkpoints: 2,
    profile: 'planet', cave: 'crystal',
  },
  {
    id: 2, name: 'El cinturón de asteroides', short: 'Asteroides',
    quote: '«El espacio es tan inmenso que uno se pierde en él sin darse cuenta.»',
    intro: 'Saltando de roca en roca, el viaje comienza de verdad.',
    boss: 2, bossName: 'La Mantarraya Meteórica', bossQuote: '«Hasta las piedras vuelan cuando el cielo se mueve.»',
    length: 2700, gap: [28, 38], step: 10, decor: 'baobab', extraDecor: null,
    enemyTypes: ['meteorCrab', 'prismWisp'], hazards: ['spikes', 'meteorRain'],
    platformKind: 'solid', floatKind: 'disappear', floating: 14, stars: 30, checkpoints: 2,
    profile: 'asteroids', cave: 'crystal',
  },
  {
    id: 3, name: 'El planeta del farolero', short: 'El farolero',
    quote: '«Cuando enciende su farol, es como si hiciera nacer una estrella más.»',
    intro: 'Cada luz encendida es una promesa en la noche.',
    boss: 3, bossName: 'La Polilla del Eclipse', bossQuote: '«La oscuridad no existe: solo espera a que apagues la luz.»',
    length: 2850, gap: [28, 38], step: 10, decor: 'lamp', extraDecor: null,
    enemyTypes: ['shadowMoth', 'baobabSpore'], hazards: ['spikes', 'darkZone'],
    platformKind: 'solid', floatKind: 'moving', floating: 13, stars: 30, checkpoints: 3,
    profile: 'lamps', cave: 'crystal',
  },
  {
    id: 4, name: 'El desierto de los ecos', short: 'Desierto',
    quote: '«Lo que hace bello el desierto es que esconde un pozo en alguna parte.»',
    intro: 'El viento guarda secretos bajo la arena dorada.',
    boss: 4, bossName: 'La Serpiente de Arena', bossQuote: '«Todo lo que toca se convierte en polvo y silencio.»',
    length: 3050, gap: [28, 38], step: 10, decor: 'ruin', extraDecor: null,
    enemyTypes: ['sandScorpion', 'shadowMoth'], hazards: ['quicksand', 'geyserSand', 'wind'],
    platformKind: 'crumble', floatKind: 'crumble', floating: 13, stars: 32, checkpoints: 3,
    profile: 'desert', cave: 'river',
  },
  {
    id: 5, name: 'El jardín de las rosas', short: 'Las rosas',
    quote: '«Fui un tonto en no saber leer lo que me quería decir.»',
    intro: 'Cinco mil rosas. Una sola es la suya.',
    boss: 5, bossName: 'El Guardián de las Espinas', bossQuote: '«Nadie arranca una rosa sin antes hablar con sus espinas.»',
    length: 3150, gap: [28, 38], step: 10, decor: 'rose', extraDecor: null,
    enemyTypes: ['thornSlug', 'shadowMoth'], hazards: ['thorns', 'closingFlower'],
    platformKind: 'solid', floatKind: 'flower', floating: 14, stars: 32, checkpoints: 3,
    profile: 'garden', cave: 'garden',
  },
  {
    id: 6, name: 'El reino de los engranajes', short: 'Engranajes',
    quote: '«Los relojes no miden el tiempo: lo gastan.»',
    intro: 'Un mundo que nunca deja de girar.',
    boss: 6, bossName: 'El Gólem de la Corona', bossQuote: '«Cada vuelta aproxima el final.»',
    length: 3250, gap: [28, 38], step: 10, decor: 'gearDecor', extraDecor: null,
    enemyTypes: ['gearBot', 'meteorCrab'], hazards: ['gear', 'crusher'],
    platformKind: 'solid', floatKind: 'elevator', floating: 14, stars: 32, checkpoints: 3,
    profile: 'gears', cave: 'crystal',
  },
  {
    id: 7, name: 'El planeta de los espejos', short: 'Espejos',
    quote: '«Lo esencial es invisible a los ojos.»',
    intro: 'Nada es del todo lo que parece… salvo el corazón.',
    boss: 7, bossName: 'El Pavo Real Prismático', bossQuote: '«¿Cuál de mis reflejos es el verdadero?»',
    length: 3400, gap: [28, 40], step: 10, decor: 'crystal', extraDecor: null,
    enemyTypes: ['prismWisp', 'gearBot'], hazards: ['crystals', 'laser'],
    platformKind: 'solid', floatKind: 'reflection', floating: 15, stars: 34, checkpoints: 3,
    profile: 'mirrors', cave: 'crystal',
  },
  {
    id: 8, name: 'El planeta de los mapas', short: 'Los mapas',
    quote: '«Mis dibujos van más lejos que los mapas de los hombres.»',
    intro: 'Un mar de páginas donde cada camino puede cambiar.',
    boss: 8, bossName: 'El Dragón Cartógrafo', bossQuote: '«Redibujo el mundo a mi manera.»',
    length: 3500, gap: [28, 40], step: 10, decor: 'book', extraDecor: null,
    enemyTypes: ['paperBird', 'sandScorpion'], hazards: ['spikes', 'wind'],
    platformKind: 'paper', floatKind: 'paper', floating: 15, stars: 34, checkpoints: 3,
    profile: 'maps', cave: 'river',
  },
  {
    id: 9, name: 'La nebulosa del zorro', short: 'El zorro',
    quote: '«Si me domesticas, tendremos necesidad el uno del otro.»',
    intro: 'Una luz suave guía al Principito entre constelaciones.',
    boss: 9, bossName: 'El Devorador de Constelaciones', bossQuote: '«Apago estrellas para que nadie me olvide.»',
    length: 3700, gap: [30, 40], step: 10, decor: 'foxLight', extraDecor: 'galaxyTree',
    enemyTypes: ['starWisp', 'prismWisp', 'voidShard'], hazards: ['explodingStar', 'crystals'],
    platformKind: 'solid', floatKind: 'light', floating: 16, stars: 36, checkpoints: 3,
    profile: 'nebula', cave: 'river',
  },
  {
    id: 10, name: 'El corazón del universo', short: 'El universo',
    quote: '«Cuando mires al cielo, yo estaré en una de las estrellas, y reiré en una de ellas.»',
    intro: 'Al centro de todo, la sombra quiere apagar la última estrella.',
    boss: 10, bossName: 'La Sombra del Vacío', bossQuote: '«Sin estrellas, nadie recordará haber amado.»',
    length: 3950, gap: [30, 40], step: 10, decor: 'galaxyTree', extraDecor: 'crystal',
    enemyTypes: ['voidShard', 'starWisp', 'gearBot'], hazards: ['spikes', 'crystals', 'meteorRain', 'laser'],
    platformKind: 'crumble', floatKind: 'disappear', floating: 17, stars: 38, checkpoints: 4,
    profile: 'heart', cave: 'crystal',
  },
];

export function getLevel(id) {
  return LEVELS[Math.max(0, Math.min(9, (id | 0) - 1))];
}

const GROUND_Y = 186;
const CAVE_FLOOR = 292;

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

export function buildLevel(def) {
  const rand = mulberry32(9001 + def.id * 131);
  const level = {
    def,
    id: def.id,
    name: def.name,
    platforms: [],
    hazards: [],
    stars: [],
    enemies: [],
    checkpoints: [],
    decor: [],
    darkZones: [],
    gravityZones: [],
    windZones: [],
    waterZones: [],
    meteorRain: false,
    bounds: { x: 0, y: -170, w: def.length, h: 560 },
    deathY: 360,
    bossArena: null,
    spawn: { x: 28, y: GROUND_Y - 20 },
    time: 0,
  };

  const arenaW = 380;
  const arenaX = def.length - arenaW - 16;
  const groundEnd = arenaX - 8;

  // Tramos de suelo con desniveles y abismos (saltos siempre alcanzables)
  const segments = [];
  let x = 0;
  let y = GROUND_Y;
  while (x < groundEnd) {
    const w = Math.floor(110 + rand() * 78);
    const end = Math.min(x + w, groundEnd);
    segments.push({ x, y, w: end - x });
    const gap = Math.floor(def.gap[0] + rand() * (def.gap[1] - def.gap[0]));
    x = end + gap;
    // Delta vertical seguro: subir como máximo 18px, bajar como máximo 26px
    const raw = Math.floor((rand() - 0.45) * 2) * def.step;
    const delta = clamp(raw, -18, 26);
    y = clamp(y + delta, GROUND_Y - 36, GROUND_Y + 14);
    if (def.profile === 'asteroids' && rand() < 0.25) {
      y = clamp(y - 8, GROUND_Y - 40, GROUND_Y + 14);
    }
  }
  if (segments.length) {
    const last = segments[segments.length - 1];
    if (last.x + last.w < groundEnd - 30) segments.push({ x: groundEnd - 96, y: GROUND_Y, w: 96 });
  }

  for (const s of segments) {
    level.platforms.push({ x: s.x, y: s.y, w: s.w, h: 90, kind: 'ground', active: true });
    const count = Math.floor(s.w / 52);
    for (let i = 0; i < count; i++) {
      const dx = s.x + 12 + i * 48 + rand() * 12;
      if (dx > s.x + s.w - 20) continue;
      level.decor.push({ x: dx, y: s.y, kind: def.decor, lit: rand() > 0.25 });
      if (def.extraDecor && rand() < 0.28) {
        level.decor.push({ x: dx + 18, y: s.y, kind: def.extraDecor });
      }
    }
    const minPatrol = s.x === 0 ? 150 : s.x + 4;
    if (s.w > 110 && s.x + s.w - 4 > minPatrol + 24 && rand() < 0.68) {
      const type = def.enemyTypes[Math.floor(rand() * def.enemyTypes.length)];
      const ex = minPatrol + rand() * Math.max(1, (s.x + s.w - 4) - minPatrol - 14);
      level.enemies.push({ type, x: ex, y: s.y - 14, minX: minPatrol, maxX: s.x + s.w - 4 });
    }
    const starCount = Math.floor(s.w / 44);
    for (let i = 0; i < starCount; i++) {
      const sx = s.x + 18 + i * 42 + rand() * 10;
      if (sx < groundEnd - 40) {
        level.stars.push({ x: sx, y: s.y - 18 - (rand() < 0.28 ? 14 : 0), phase: rand() * 6.28, taken: false });
      }
    }
    if (s.x > 160 && s.x + s.w < groundEnd - 130 && rand() < 0.58) {
      const kind = def.hazards[Math.floor(rand() * def.hazards.length)];
      placeHazard(level, kind, s, rand, def);
    }
  }

  // Puentes sobre abismos: siempre alcanzables
  for (let i = 0; i < segments.length - 1; i++) {
    const a = segments[i];
    const b = segments[i + 1];
    const gx = a.x + a.w;
    const gw = b.x - gx;
    if (gw > 24) {
      const pw = Math.max(30, Math.min(56, gw - 6));
      const highY = Math.min(a.y, b.y);
      // Plataforma puente a altura segura (máx 24px sobre el segmento más alto)
      const py = highY - 16 - Math.floor(rand() * 8);
      const kind = (i % 4 === 0 && def.floatKind !== 'disappear') ? 'solid' : 'solid';
      const bx = gx + (gw - pw) * 0.5;
      level.platforms.push({
        x: bx, y: py, w: pw, h: 8, kind,
        active: true, blink: 1, shake: 0,
        baseX: bx, baseY: py,
        rangeX: 0, rangeY: 0, speed: 1.2, phase: rand() * 6.28,
      });
      if (rand() < 0.75) level.stars.push({ x: gx + gw * 0.5, y: py - 14, phase: rand() * 6, taken: false });
      // Para abismos grandes, añadir una segunda plataforma escalonada segura
      if (gw > 40) {
        const pw2 = 30;
        const midX = gx + gw * 0.5 - pw2 * 0.5;
        const py2 = Math.min(a.y, b.y) - 28;
        // solo si no solapa demasiado y es alcanzable
        if (Math.abs(py2 - a.y) <= 28 && Math.abs(py2 - b.y) <= 28) {
          // reemplazar por dos escalones si ayuda
        }
      }
    }
  }

  // Plataformas flotantes alcanzables (máx ~28px sobre base, sin apilar imposible)
  for (let i = 0; i < def.floating; i++) {
    const s = segments[Math.floor(rand() * segments.length)];
    const pw = 34 + Math.floor(rand() * 24);
    const px0 = clamp(s.x + rand() * Math.max(1, s.w - pw), 30, groundEnd - pw - 20);
    const lift = 24 + Math.floor(rand() * 2) * 10; // 24 o 34 (34 alcanzable desde salto completo)
    const py0 = s.y - lift;
    const kind = def.floatKind;
    const moving = kind === 'moving';
    const elevator = kind === 'elevator';
    level.platforms.push({
      x: px0, y: py0, w: pw, h: 8, kind, active: true, blink: 1, shake: 0,
      baseX: px0, baseY: py0,
      rangeX: moving ? 14 : 0, rangeY: elevator ? 12 : 0,
      speed: 1.1 + rand() * 0.5, phase: rand() * 6.28,
    });
    level.stars.push({ x: px0 + pw * 0.5, y: py0 - 13, phase: rand() * 6.28, taken: false });
    if (rand() < 0.4) {
      const type = def.enemyTypes[Math.floor(rand() * def.enemyTypes.length)];
      if (ENEMY_FLIES[type] && px0 > 180) {
        level.enemies.push({ type, x: px0 + pw * 0.4, y: py0 - 24, minX: Math.max(150, px0 - 50), maxX: Math.min(groundEnd - 20, px0 + pw + 50) });
      }
    }
    // Una segunda plataforma escalonada solo si la primera es baja
    if (lift <= 24 && rand() < 0.35) {
      const py1 = py0 - 26;
      const px1 = px0 + (rand() < 0.5 ? -36 : 36);
      if (px1 > 40 && px1 + pw < groundEnd - 40) {
        level.platforms.push({
          x: px1, y: py1, w: pw - 4, h: 8, kind: 'solid', active: true, blink: 1, shake: 0,
          baseX: px1, baseY: py1, rangeX: 0, rangeY: 0, speed: 1.2, phase: rand() * 6.28,
        });
        level.stars.push({ x: px1 + (pw - 4) * 0.5, y: py1 - 13, phase: rand() * 6.28, taken: false });
      }
    }
  }

  // Enemigos voladores adicionales
  for (let i = 0; i < 2 + Math.floor(def.id / 2); i++) {
    const type = def.enemyTypes[Math.floor(rand() * def.enemyTypes.length)];
    if (!ENEMY_FLIES[type]) continue;
    const ex = 220 + rand() * Math.max(1, groundEnd - 320);
    level.enemies.push({ type, x: ex, y: GROUND_Y - 62 - rand() * 28, minX: Math.max(150, ex - 90), maxX: Math.min(groundEnd - 20, ex + 90) });
  }

  // Cuevas/zonas subterráneas en niveles seleccionados (rutas alternativas)
  if (def.cave) {
    addCave(level, def, rand, groundEnd);
  }

  // Zonas especiales de gravedad variable (niveles 9 y 10)
  if (def.profile === 'nebula' || def.profile === 'heart') {
    level.gravityZones.push({ x: groundEnd * 0.42, y: -120, w: 170, h: 320, scale: 0.62 });
    if (def.profile === 'heart') level.gravityZones.push({ x: groundEnd * 0.72, y: -120, w: 150, h: 320, scale: 0.68 });
  }

  // Checkpoints en tramos seguros
  const safeSegments = segments.filter(s => s.y <= GROUND_Y + 20 && s.w > 80);
  for (let i = 0; i < def.checkpoints; i++) {
    const frac = (i + 1) / (def.checkpoints + 1);
    const target = groundEnd * frac;
    const pool = safeSegments.length ? safeSegments : segments;
    const seg = pool.reduce((best, s) =>
      Math.abs(s.x + s.w / 2 - target) < Math.abs(best.x + best.w / 2 - target) ? s : best, pool[0]);
    level.checkpoints.push({ x: seg.x + seg.w * 0.5 - 4, y: seg.y, active: false });
    level.hazards = level.hazards.filter(h => Math.abs((h.x + (h.w || 0) / 2) - (seg.x + seg.w * 0.5)) > 34);
  }

  if (level.hazards.length === 0) {
    const seg = segments.find(s => s.x > 180 && s.w > 90) || segments[1] || segments[0];
    level.hazards.push({ kind: 'spikes', x: seg.x + seg.w * 0.5 - 7, y: seg.y - 6, w: 14, h: 6 });
  }

  // Estrellas extra
  let guardStar = 0;
  while (level.stars.length < def.stars && guardStar++ < 200) {
    const s = segments[Math.floor(rand() * segments.length)];
    level.stars.push({
      x: s.x + 12 + rand() * Math.max(1, s.w - 24),
      y: s.y - 30 - rand() * 34,
      phase: rand() * 6.28,
      taken: false,
    });
  }

  // Arena del jefe
  level.platforms.push({ x: arenaX - 8, y: GROUND_Y + 8, w: arenaW + 24, h: 90, kind: 'ground', active: true });
  level.platforms.push({ x: arenaX + 46, y: GROUND_Y - 30, w: 52, h: 8, kind: 'oneway', active: true });
  level.platforms.push({ x: arenaX + arenaW - 98, y: GROUND_Y - 30, w: 52, h: 8, kind: 'oneway', active: true });
  // Rellenar suelo antes de la arena para evitar caída injusta
  level.platforms.push({ x: groundEnd - 20, y: GROUND_Y, w: arenaX - (groundEnd - 20) + 20, h: 90, kind: 'ground', active: true });

  level.bossArena = {
    x: arenaX, y: GROUND_Y + 8, w: arenaW, groundY: GROUND_Y + 8,
    triggerX: arenaX + 40, bossX: arenaX + arenaW * 0.66, bossY: GROUND_Y + 8 - 48,
    barrierX: arenaX - 8, entered: false,
  };
  level.stars = level.stars.filter(s => s.x < arenaX - 20);

  return level;
}

function placeHazard(level, kind, s, rand, def) {
  if (kind === 'spikes' || kind === 'thorns' || kind === 'crystals') {
    const hw = 10 + Math.floor(rand() * 10);
    level.hazards.push({ kind, x: s.x + s.w * 0.5 - hw / 2, y: s.y - 6, w: hw, h: 6 });
  } else if (kind === 'quicksand') {
    level.hazards.push({ kind, x: s.x + s.w * 0.35, y: s.y - 2, w: 28, h: 8 });
  } else if (kind === 'geyserFire' || kind === 'geyserSand') {
    level.hazards.push({
      kind: 'geyser', element: kind === 'geyserFire' ? 'fire' : 'sand',
      x: s.x + s.w * 0.6, y: s.y - 24, w: 8, h: 24,
      cycle: 2.2 + rand(), phase: rand() * 3, active: false,
    });
  } else if (kind === 'gear') {
    level.hazards.push({ kind, x: s.x + s.w * 0.5 - 7, y: s.y - 20, w: 14, h: 14, speed: 2.2, dir: rand() < 0.5 ? 1 : -1 });
  } else if (kind === 'crusher') {
    level.hazards.push({ kind, x: s.x + s.w * 0.55, y: s.y - 36, w: 16, h: 12, offset: 0, phase: rand() * 3, speed: 1.8 + rand() * 0.4 });
  } else if (kind === 'explodingStar') {
    level.hazards.push({ kind, x: s.x + s.w * 0.5 - 4, y: s.y - 18, w: 8, h: 8, phase: rand() * 4, cycle: 2.6, exploding: false });
  } else if (kind === 'closingFlower') {
    level.hazards.push({ kind: 'spikes', x: s.x + s.w * 0.5 - 6, y: s.y - 6, w: 12, h: 6, closing: true, phase: rand() * 3 });
  } else if (kind === 'laser') {
    level.hazards.push({ kind, x: s.x + s.w * 0.5, y: s.y - 58, w: 4, h: 58, cycle: 3.0, phase: rand() * 3, active: false, color: '#a8f0ff' });
  } else if (kind === 'darkZone') {
    level.darkZones.push({ x: s.x, y: s.y - 110, w: s.w, h: 130 });
  } else if (kind === 'wind') {
    level.windZones.push({ x: s.x, y: s.y - 90, w: s.w, h: 110, force: (rand() < 0.5 ? -1 : 1) * 38 });
    level.hazards.push({ kind: 'wind', x: s.x, y: s.y - 60, w: s.w, h: 50, active: true });
  } else if (kind === 'meteorRain') {
    level.meteorRain = true;
  }
}

function addCave(level, def, rand, groundEnd) {
  // Cueva subterránea como ruta alternativa bajo un tramo seguro.
  // No divide la ruta principal: la entrada baja desde el borde del tramo y
  // la salida regresa al mismo tramo más adelante.
  const candidates = level.platforms.filter(p => p.kind === 'ground' && p.y <= GROUND_Y + 20 && p.w >= 150 && p.x > 280 && p.x < groundEnd * 0.75);
  if (!candidates.length) return;
  const base = candidates[Math.floor(rand() * candidates.length)];
  // ampliar visualmente el segmento base para alojar la cueva sin romper ruta
  const needed = 390;
  if (base.w < needed) {
    const extra = needed - base.w;
    base.w += extra;
  }
  const cx = Math.floor(base.x + 18);
  const caveW = 320;
  if (cx + caveW + 40 > base.x + base.w) return;
  const floorY = CAVE_FLOOR;
  const caveTop = base.y + 24;

  // Suelo/techo/paredes de cueva (debajo del suelo principal)
  level.platforms.push({ x: cx - 10, y: floorY, w: caveW + 20, h: 70, kind: 'solid', active: true });
  level.platforms.push({ x: cx - 10, y: caveTop, w: caveW + 20, h: 10, kind: 'solid', active: true });
  level.platforms.push({ x: cx - 18, y: caveTop, w: 10, h: floorY - caveTop + 30, kind: 'solid', active: true });
  level.platforms.push({ x: cx + caveW + 8, y: caveTop, w: 10, h: floorY - caveTop + 30, kind: 'solid', active: true });

  // Bajada y subida (saltos seguros, escalonados)
  const steps = [
    { x: cx + 8, y: base.y + 30, w: 40 },
    { x: cx + 48, y: base.y + 58, w: 36 },
    { x: cx + 14, y: base.y + 84, w: 38 },
    { x: cx + caveW - 86, y: base.y + 84, w: 38 },
    { x: cx + caveW - 90, y: base.y + 58, w: 36 },
    { x: cx + caveW - 54, y: base.y + 30, w: 40 },
  ];
  for (const s of steps) {
    level.platforms.push({ x: s.x, y: s.y, w: s.w, h: 8, kind: 'solid', active: true, baseX: s.x, baseY: s.y, rangeX:0, rangeY:0, speed:1, phase:0, blink:1, shake:0 });
  }

  // Agua subterránea / río / lago pequeño
  const waterX = cx + 100;
  const waterW = 120;
  level.waterZones.push({ x: waterX, y: floorY - 10, w: waterW, h: 14, flow: def.cave === 'river' ? 20 : 10 });
  level.waterZones.push({ x: waterX, y: floorY - 2, w: waterW, h: 24, flow: def.cave === 'river' ? 24 : 12, deep: true });

  // Plataformas sobre el agua
  const over = [
    { x: waterX - 8, y: floorY - 28, w: 36 },
    { x: waterX + 46, y: floorY - 42, w: 34 },
    { x: waterX + 96, y: floorY - 28, w: 36 },
  ];
  for (const s of over) {
    level.platforms.push({ x: s.x, y: s.y, w: s.w, h: 8, kind: 'solid', active: true, baseX: s.x, baseY: s.y, rangeX:0, rangeY:0, speed:1, phase:0, blink:1, shake:0 });
  }

  // Decoración: cristales, vegetación y cascada
  const plant = def.cave === 'garden' ? 'rose' : 'crystal';
  for (let i = 0; i < 6; i++) level.decor.push({ x: cx + 18 + i * 48, y: floorY, kind: plant });
  for (let i = 0; i < 4; i++) level.decor.push({ x: cx + 36 + i * 70, y: floorY, kind: 'crystal' });
  level.decor.push({ x: cx + caveW - 16, y: caveTop + 10, kind: 'waterfall', h: floorY - caveTop - 10 });
  // Pequeño brillo en techo
  level.decor.push({ x: cx + 150, y: floorY, kind: 'crystal' });

  // Estrellas/recompensas
  const caveStars = [
    { x: cx + 24, y: base.y + 12 }, { x: cx + 66, y: base.y + 40 },
    { x: waterX + 8, y: floorY - 44 }, { x: waterX + 62, y: floorY - 58 },
    { x: waterX + 112, y: floorY - 44 }, { x: cx + caveW - 70, y: base.y + 40 },
    { x: cx + caveW - 30, y: base.y + 12 },
  ];
  for (const star of caveStars) level.stars.push({ x: star.x, y: star.y, phase: rand() * 6.28, taken: false });

  // Bolsillo secreto lateral con recompensa (ruta alternativa pequeña)
  const pocketY = floorY - 58;
  level.platforms.push({ x: cx + 18, y: pocketY, w: 34, h: 8, kind: 'solid', active: true, baseX: cx+18, baseY: pocketY, rangeX:0, rangeY:0, speed:1, phase:0, blink:1, shake:0 });
  level.platforms.push({ x: cx + 62, y: pocketY - 18, w: 30, h: 8, kind: def.floatKind, active: true, baseX: cx+62, baseY: pocketY-18, rangeX:0, rangeY:0, speed:1, phase:0, blink:1, shake:0 });
  level.stars.push({ x: cx + 30, y: pocketY - 18, phase: rand() * 6.28, taken: false });
  level.stars.push({ x: cx + 72, y: pocketY - 36, phase: rand() * 6.28, taken: false });
  level.decor.push({ x: cx + 24, y: pocketY, kind: plant });

  // Un enemigo suave en cueva
  const type = def.enemyTypes[Math.floor(rand() * def.enemyTypes.length)];
  level.enemies.push({ type, x: cx + 170, y: floorY - 14, minX: cx + 145, maxX: cx + 225 });

  // Mantener entrada segura
  level.hazards = level.hazards.filter(h => (h.x + (h.w || 0)) < cx - 20 || h.x > cx + caveW + 20);
}

const ENEMY_FLIES = {
  shadowMoth: true, prismWisp: true, paperBird: true, starWisp: true, voidShard: true,
};
