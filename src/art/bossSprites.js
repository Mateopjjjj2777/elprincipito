import { makeCanvas, rect, px, disc, ellipse, line, tri, flipCanvas, tintWhite } from './pixel.js';

export const BOSS_SIZE = { w: 56, h: 48 };
const cache = new Map();

const eye = (ctx, x, y, color = '#ff4d6d', w = 2) => {
  rect(ctx, x, y, w, 2, '#1b1426');
  rect(ctx, x, y, w, 1, color);
};

function drawBaobabColossus(ctx, t, atk) {
  // Raíces aplastantes
  for (let i = 0; i < 5; i++) {
    const rx = 6 + i * 11;
    const lift = atk && i % 2 === 0 ? -4 : 0;
    line(ctx, 28, 34, rx, 42 + lift, '#6b452e');
    line(ctx, 28, 34, rx + 1, 42 + lift, '#8a5b3b');
    if (atk && i % 2 === 0) rect(ctx, rx - 2, 40 + lift, 6, 3, '#a37049');
  }
  // Tronco
  rect(ctx, 19, 17, 18, 22, '#734a30');
  rect(ctx, 21, 18, 14, 20, '#946341');
  rect(ctx, 23, 20, 10, 16, '#a8744c');
  // Cara de madera
  eye(ctx, 22, 23, '#ff6a4d', 3);
  eye(ctx, 31, 23, '#ff6a4d', 3);
  rect(ctx, 25, 29, 6, 2, '#3b241f');
  rect(ctx, 26, 31, 4, 1, '#d9a06c');
  // Copa de hojas redondeada
  const y = Math.round(Math.sin(t) * 1.2);
  ellipse(ctx, 28, 13 + y, 19, 10, '#2f6b3f');
  ellipse(ctx, 21, 11 + y, 10, 7, '#3f8a4c');
  ellipse(ctx, 35, 12 + y, 10, 7, '#4c9d55');
  ellipse(ctx, 28, 8 + y, 12, 6, '#61b061');
  // Frutos / flores
  rect(ctx, 15, 12 + y, 2, 2, '#e6677c');
  rect(ctx, 38, 14 + y, 2, 2, '#e6677c');
  rect(ctx, 27, 5 + y, 2, 2, '#ffd479');
}

function drawMantaMeteor(ctx, t, atk) {
  const flap = Math.round(Math.sin(t * 2) * 3);
  // Alas cósmicas
  tri(ctx, 28, 20, 4, 18 + flap, 16, 30, '#4d4b9e');
  tri(ctx, 28, 20, 52, 18 + flap, 40, 30, '#4d4b9e');
  tri(ctx, 28, 20, 7, 17 + flap, 18, 27, '#7268c9');
  tri(ctx, 28, 20, 49, 17 + flap, 38, 27, '#7268c9');
  line(ctx, 7, 17 + flap, 28, 22, '#b9b0ff');
  line(ctx, 49, 17 + flap, 28, 22, '#b9b0ff');
  // Cuerpo / núcleo de meteorito
  ellipse(ctx, 28, 23, 10, 8, '#363268');
  ellipse(ctx, 28, 22, 7, 6, '#ff9c5b');
  ellipse(ctx, 28, 22, 4, 4, '#ffe29a');
  // Ojos
  eye(ctx, 23, 19, '#fff0a8', 2);
  eye(ctx, 30, 19, '#fff0a8', 2);
  // Cola
  line(ctx, 28, 29, 28, 43, '#8b82e0');
  line(ctx, 26, 31, 24, 41, '#5d56a8');
  line(ctx, 30, 31, 32, 41, '#5d56a8');
  if (atk) {
    disc(ctx, 28, 22, 3, '#fff8d6');
    rect(ctx, 12, 25, 3, 3, '#ffb26b');
    rect(ctx, 42, 25, 3, 3, '#ffb26b');
  }
}

function drawEclipseMoth(ctx, t, atk) {
  const flap = Math.round(Math.sin(t * 2.4) * 3);
  // Alas de luna creciente
  ellipse(ctx, 16, 20 - flap, 11, 13, '#48437f');
  ellipse(ctx, 40, 20 - flap, 11, 13, '#48437f');
  ellipse(ctx, 16, 20 - flap, 8, 10, '#7972c4');
  ellipse(ctx, 40, 20 - flap, 8, 10, '#7972c4');
  disc(ctx, 19, 17 - flap, 4, '#1e1b3e');
  disc(ctx, 37, 17 - flap, 4, '#1e1b3e');
  rect(ctx, 13, 25 - flap, 2, 2, '#ffd884');
  rect(ctx, 41, 25 - flap, 2, 2, '#ffd884');
  // Cuerpo
  ellipse(ctx, 28, 24, 5, 11, '#2b264f');
  rect(ctx, 26, 20, 4, 8, '#4a427c');
  // Antenas
  line(ctx, 26, 14, 21, 7, '#c8b6ff');
  line(ctx, 30, 14, 35, 7, '#c8b6ff');
  px(ctx, 21, 7, '#ffe58a');
  px(ctx, 35, 7, '#ffe58a');
  // Eclipse detrás de la cabeza al atacar
  if (atk) {
    disc(ctx, 28, 12, 8, '#ffd884');
    disc(ctx, 30, 11, 7, '#14112d');
  }
  eye(ctx, 25, 18, '#ffdf80', 2);
  eye(ctx, 30, 18, '#ffdf80', 2);
}

function drawSandSerpent(ctx, t, atk) {
  // Cuerpo enroscado
  ellipse(ctx, 28, 36, 18, 7, '#b98648');
  ellipse(ctx, 28, 35, 15, 5, '#e0b46e');
  ellipse(ctx, 22, 28, 11, 8, '#c99552');
  ellipse(ctx, 30, 22, 9, 9, '#e0b46e');
  // Escamas
  for (let i = 0; i < 5; i++) rect(ctx, 14 + i * 6, 34, 3, 1, '#f4d294');
  for (let i = 0; i < 4; i++) rect(ctx, 19 + i * 5, 26, 2, 1, '#f4d294');
  // Cabeza y fauces
  const hy = atk ? 12 : 15 + Math.round(Math.sin(t * 2) * 1.5);
  ellipse(ctx, 34, hy, 10, 7, '#e6bb76');
  rect(ctx, 33, hy - 4, 12, 2, '#c99552');
  rect(ctx, 39, hy + 1, 8, atk ? 6 : 3, '#522d3a');
  // Colmillos
  rect(ctx, 41, hy + 2, 1, 3, '#fff4d6');
  rect(ctx, 45, hy + 2, 1, 3, '#fff4d6');
  eye(ctx, 36, hy - 2, '#ff5c5c', 3);
  // Lengua
  if (atk) {
    line(ctx, 46, hy + 3, 53, hy + 1, '#e65b78');
    line(ctx, 53, hy + 1, 55, hy - 1, '#e65b78');
    line(ctx, 53, hy + 1, 55, hy + 3, '#e65b78');
  }
}

function drawThornGuardian(ctx, t, atk) {
  const open = atk ? 3 : 0;
  // Enredaderas y hojas
  line(ctx, 10, 40, 16, 18, '#2e6b42');
  line(ctx, 46, 40, 40, 18, '#2e6b42');
  ellipse(ctx, 28, 29, 14, 13, '#2f6141');
  ellipse(ctx, 28, 26, 11, 11, '#418454');
  // Corona de espinas
  for (let i = 0; i < 7; i++) {
    const x = 17 + i * 4;
    tri(ctx, x, 17, x + 2, 8 - (i % 2) * 3, x + 4, 17, '#78b36a');
  }
  // Anillo de espinas que se abre al atacar
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = 14 + open;
    const sx = 28 + Math.cos(a) * r;
    const sy = 26 + Math.sin(a) * r;
    tri(ctx, sx - 2, sy + 2, sx, sy - 3, sx + 2, sy + 2, '#d9e39a');
  }
  // Rosa interior (corazón del guardián)
  disc(ctx, 28, 26, 6 + open, '#c9385c');
  disc(ctx, 28, 26, 4, '#ee6382');
  rect(ctx, 27, 24, 2, 2, '#ffd1dc');
  eye(ctx, 24, 25 - open, '#fff4b0', 2);
  eye(ctx, 30, 25 - open, '#fff4b0', 2);
  if (atk) rect(ctx, 24, 31, 8, 2, '#ffe58a');
}

function drawCrownGolem(ctx, t, atk) {
  // Engranajes de hombros (girando simuladamente)
  const g = Math.round(t * 4) % 2;
  for (const cx of [13, 43]) {
    disc(ctx, cx, 22, 7, '#7c6646');
    disc(ctx, cx, 22, 5, '#b9975c');
    rect(ctx, cx - 7 + g, 21, 14, 2, '#d9b978');
    rect(ctx, cx - 1, 15 + g, 2, 14, '#d9b978');
    disc(ctx, cx, 22, 2, '#4a3c30');
  }
  // Cuerpo metálico
  rect(ctx, 18, 16, 20, 22, '#7c6646');
  rect(ctx, 20, 18, 16, 18, '#c39f63');
  rect(ctx, 22, 20, 12, 14, '#e0c184');
  // Núcleo expuesto al atacar
  const core = atk ? '#ffe58a' : '#5d4a3a';
  disc(ctx, 28, 27, 4, core);
  if (atk) disc(ctx, 28, 27, 2, '#fff8d6');
  // Cabeza y corona
  rect(ctx, 21, 7, 14, 10, '#a88956');
  rect(ctx, 23, 9, 10, 6, '#d9b978');
  eye(ctx, 24, 11, '#ff704d', 2);
  eye(ctx, 30, 11, '#ff704d', 2);
  rect(ctx, 20, 5, 16, 2, '#ffd479');
  rect(ctx, 20, 2, 2, 4, '#ffd479');
  rect(ctx, 27, 1, 2, 5, '#ffd479');
  rect(ctx, 34, 2, 2, 4, '#ffd479');
  // Piernas de pistón
  const lift = atk ? 3 : 0;
  rect(ctx, 20, 38, 5, 6 - lift, '#66513c');
  rect(ctx, 31, 38, 5, 6 - lift, '#66513c');
  rect(ctx, 18, 43 - lift, 8, 2, '#b9975c');
  rect(ctx, 30, 43 - lift, 8, 2, '#b9975c');
}

function drawPrismPeacock(ctx, t, atk) {
  const shimmer = Math.round(t * 3) % 3;
  // Cola de cristal en abanico
  const colors = ['#7be0ff', '#ffa8d8', '#ffe58a', '#a8ffcf', '#c4a8ff', '#7be0ff', '#ffa8d8'];
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI * 0.9 + (i / 6) * Math.PI * 0.8;
    const x2 = 28 + Math.cos(a) * 22;
    const y2 = 26 + Math.sin(a) * 20;
    tri(ctx, 28, 28, x2 - 2, y2, x2 + 2, y2, colors[(i + shimmer) % colors.length]);
    disc(ctx, x2, y2, 2, '#fff8df');
    px(ctx, x2, y2, '#3b2b6b');
  }
  // Cuerpo
  ellipse(ctx, 28, 32, 7, 9, '#3c59a8');
  ellipse(ctx, 28, 30, 5, 7, '#5c86d6');
  // Cabeza y cresta
  disc(ctx, 28, 19, 5, '#5c86d6');
  rect(ctx, 27, 12, 2, 3, '#ffe58a');
  rect(ctx, 25, 13, 2, 2, '#7be0ff');
  rect(ctx, 29, 13, 2, 2, '#ffa8d8');
  eye(ctx, 25, 18, '#fff8d6', 1);
  eye(ctx, 30, 18, '#fff8d6', 1);
  rect(ctx, 30, 21, 5, 1, '#ffd479');
  if (atk) {
    disc(ctx, 28, 28, 3, '#ffffff');
    line(ctx, 28, 28, 8, 12, '#7be0ff');
    line(ctx, 28, 28, 48, 12, '#ffa8d8');
  }
}

function drawCartographerDragon(ctx, t, atk) {
  // Alas de pergamino
  tri(ctx, 26, 25, 5, 10 + Math.round(Math.sin(t * 2) * 2), 18, 30, '#d9c39a');
  tri(ctx, 30, 25, 51, 10 + Math.round(Math.sin(t * 2) * 2), 38, 30, '#d9c39a');
  line(ctx, 8, 13, 24, 25, '#9b7c56');
  line(ctx, 48, 13, 32, 25, '#9b7c56');
  // Cuerpo con líneas de mapa
  ellipse(ctx, 28, 30, 11, 10, '#a97b4c');
  ellipse(ctx, 28, 29, 8, 8, '#c99b66');
  line(ctx, 21, 28, 35, 28, '#8b613c');
  line(ctx, 28, 22, 28, 36, '#8b613c');
  px(ctx, 24, 25, '#d94f5c'); px(ctx, 33, 32, '#d94f5c');
  // Cabeza / cuello
  rect(ctx, 24, 13, 8, 10, '#c99b66');
  ellipse(ctx, 28, 12, 8, 6, '#d9b37f');
  rect(ctx, 22, 7, 2, 5, '#8b613c');
  rect(ctx, 33, 7, 2, 5, '#8b613c');
  eye(ctx, 24, 11, '#4ea8de', 2);
  eye(ctx, 30, 11, '#4ea8de', 2);
  // Aliento de tinta al atacar
  if (atk) {
    rect(ctx, 34, 15, 16, 4, '#2d2345');
    disc(ctx, 50, 17, 3, '#4b3a6b');
    px(ctx, 47, 16, '#7be0ff');
  }
  // Cola con punta de brújula
  line(ctx, 28, 39, 42, 44, '#9b7c56');
  tri(ctx, 42, 42, 50, 44, 42, 46, '#ffd479');
}

function drawConstellationDevourer(ctx, t, atk) {
  // Cuerpo de ballena cósmica translúcida
  ellipse(ctx, 28, 25, 20, 12, '#3b2f78');
  ellipse(ctx, 28, 24, 17, 10, '#5c4ab3');
  ellipse(ctx, 25, 21, 12, 6, '#7c6ad6');
  // Constelaciones internas
  const stars = [[16, 23], [22, 18], [30, 22], [37, 18], [41, 26], [27, 29]];
  for (const [sx, sy] of stars) {
    px(ctx, sx, sy, '#fff4b0');
    px(ctx, sx - 1, sy, '#9e8fff');
    px(ctx, sx + 1, sy, '#9e8fff');
    px(ctx, sx, sy - 1, '#9e8fff');
    px(ctx, sx, sy + 1, '#9e8fff');
  }
  line(ctx, 16, 23, 22, 18, '#9e8fff');
  line(ctx, 22, 18, 30, 22, '#9e8fff');
  line(ctx, 30, 22, 37, 18, '#9e8fff');
  // Boca voraz de vacío
  ellipse(ctx, 42, 26, atk ? 7 : 4, atk ? 6 : 3, '#120d2b');
  // Aletas
  tri(ctx, 20, 32, 10, 42, 30, 36, '#5c4ab3');
  tri(ctx, 36, 32, 46, 42, 28, 36, '#5c4ab3');
  eye(ctx, 37, 19, '#ffd884', 2);
  // Halo de estrellas absorbidas
  if (atk) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + t;
      px(ctx, 42 + Math.cos(a) * 11, 26 + Math.sin(a) * 11, '#fff4b0');
    }
  }
}

function drawVoidShadow(ctx, t, atk, phase) {
  const pulse = Math.round(Math.sin(t * 2) * 1.5);
  // Corona de estrellas apagándose
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + t * 0.3;
    const x = 28 + Math.cos(a) * 21;
    const y = 22 + Math.sin(a) * 17;
    const lit = i > phase * 2;
    rect(ctx, x - 1, y - 1, 3, 3, lit ? '#ffe58a' : '#3b3054');
    px(ctx, x, y, lit ? '#ffffff' : '#241b3a');
  }
  // Silueta monumental
  ellipse(ctx, 28, 26 + pulse, 17, 16, '#1a1330');
  ellipse(ctx, 28, 24 + pulse, 13, 13, '#2a1e4a');
  // Cuernos de sombra
  tri(ctx, 14, 18, 8, 4, 22, 13, '#1a1330');
  tri(ctx, 42, 18, 48, 4, 34, 13, '#1a1330');
  // Ojos ardientes
  eye(ctx, 20, 20 + pulse, phase === 2 ? '#ff4d6d' : '#ff8c5a', 4);
  eye(ctx, 32, 20 + pulse, phase === 2 ? '#ff4d6d' : '#ff8c5a', 4);
  // Corazón del vacío
  disc(ctx, 28, 30 + pulse, atk ? 6 : 4, '#0b0718');
  disc(ctx, 28, 30 + pulse, 2, phase >= 2 ? '#ffd884' : '#7c6ad6');
  // Tentáculos de sombra
  for (let i = 0; i < 5; i++) {
    const x = 12 + i * 8;
    line(ctx, 28, 36, x, 45 + (i % 2) * 2, '#1a1330');
    line(ctx, 28, 36, x + 1, 45 + (i % 2) * 2, '#3d2c66');
  }
}

const PAINTERS = [
  drawBaobabColossus,
  drawMantaMeteor,
  drawEclipseMoth,
  drawSandSerpent,
  drawThornGuardian,
  drawCrownGolem,
  drawPrismPeacock,
  drawCartographerDragon,
  drawConstellationDevourer,
  drawVoidShadow,
];

export function getBossFrame(id, state = 'idle', frame = 0, facing = 1, phase = 0) {
  const key = `${id}|${state}|${frame}|${facing}|${phase}`;
  if (cache.has(key)) return cache.get(key);
  const { canvas, ctx } = makeCanvas(BOSS_SIZE.w, BOSS_SIZE.h);
  const t = frame * 0.8;
  const atk = state === 'attack' || (state === 'defeat' && frame % 2 === 0);
  const painter = PAINTERS[Math.max(0, Math.min(9, id - 1))];
  painter(ctx, t, atk, phase);
  if (state === 'defeat') {
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#0b0d29';
    ctx.fillRect(0, 0, BOSS_SIZE.w, BOSS_SIZE.h);
    ctx.globalAlpha = 1;
  }
  let out = facing < 0 ? flipCanvas(canvas) : canvas;
  if (state === 'hurt' && frame % 2 === 0) out = tintWhite(out);
  cache.set(key, out);
  return out;
}
