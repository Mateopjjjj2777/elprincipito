import { makeCanvas, rect, px, disc, ellipse, line, tri, mulberry32 } from './pixel.js';

const TILE_W = 640;
const TILE_H = 340;
const layerCache = new Map();
let rosePlanet = null;

function buildStarTile(seed, count, sizeMax, bright) {
  const { canvas, ctx } = makeCanvas(TILE_W, TILE_H);
  const rand = mulberry32(seed);
  const tones = bright
    ? ['#ffffff', '#fff4c8', '#d8e6ff', '#ffe58a', '#f7d6ff']
    : ['#8f9bd6', '#b9c4f0', '#d6d2f5', '#fff0c4', '#7b86c2'];
  for (let i = 0; i < count; i++) {
    const x = (rand() * TILE_W) | 0;
    const y = (rand() * TILE_H) | 0;
    const c = tones[(rand() * tones.length) | 0];
    const s = rand() < 0.12 ? sizeMax : 1;
    ctx.globalAlpha = 0.35 + rand() * 0.65;
    ctx.fillStyle = c;
    ctx.fillRect(x, y, s, s);
    if (s > 1 && rand() < 0.3) {
      ctx.globalAlpha *= 0.4;
      ctx.fillRect(x - 1, y, s + 2, 1);
      ctx.fillRect(x, y - 1, 1, s + 2);
    }
  }
  ctx.globalAlpha = 1;
  return canvas;
}

function buildNebulaTile(palette, seed) {
  const { canvas, ctx } = makeCanvas(TILE_W, TILE_H);
  const rand = mulberry32(seed);
  const colors = palette.nebula;
  // Nebulosas pixeladas con discontinuidad (dither)
  for (let n = 0; n < 9; n++) {
    const cx = (rand() * TILE_W) | 0;
    const cy = 40 + (rand() * (TILE_H - 90)) | 0;
    const rx = 35 + (rand() * 70) | 0;
    const ry = 16 + (rand() * 32) | 0;
    const color = colors[n % colors.length];
    ctx.fillStyle = color;
    for (let y = -ry; y <= ry; y += 2) {
      for (let x = -rx; x <= rx; x += 2) {
        const d = (x * x) / (rx * rx) + (y * y) / (ry * ry);
        if (d < 1 && rand() > d * 0.85) {
          ctx.globalAlpha = (1 - d) * 0.3;
          ctx.fillRect((cx + x) | 0, (cy + y) | 0, 2, 2);
        }
      }
    }
    // Pequeña galaxia espiral pixelada
    if (n % 4 === 0) {
      ctx.globalAlpha = 0.45;
      for (let a = 0; a < 22; a++) {
        const rad = a * 1.1;
        const ang = a * 0.42;
        ctx.fillStyle = a % 2 ? '#ffe58a' : color;
        ctx.fillRect((cx + Math.cos(ang) * rad) | 0, (cy + Math.sin(ang) * rad * 0.45) | 0, 1, 1);
      }
    }
  }
  ctx.globalAlpha = 1;
  return canvas;
}

function buildRosePlanet() {
  const { canvas, ctx } = makeCanvas(44, 44);
  // Halo suave
  ellipse(ctx, 22, 24, 20, 19, 'rgba(255,224,168,0.08)');
  ellipse(ctx, 22, 24, 16, 15, 'rgba(255,224,168,0.08)');

  // Asteroide B-612
  disc(ctx, 22, 27, 12, '#8a6b52');
  disc(ctx, 21, 26, 11, '#b18c67');
  disc(ctx, 19, 24, 7, '#cfa77e');
  // Cráteres y volcanes
  rect(ctx, 14, 28, 4, 2, '#7d5e48');
  rect(ctx, 26, 31, 3, 2, '#8a6b52');
  tri(ctx, 12, 25, 15, 20, 18, 25, '#9c7858');
  px(ctx, 15, 20, '#ff8a5b');
  tri(ctx, 30, 24, 33, 20, 36, 25, '#9c7858');
  // Césped
  rect(ctx, 15, 16, 14, 2, '#5a9b5c');
  rect(ctx, 18, 15, 8, 1, '#76ba70');

  // La Rosa (tallo, hojas, pétalos rojos)
  rect(ctx, 22, 10, 1, 6, '#3f8a4c');
  rect(ctx, 20, 12, 2, 1, '#58ab5c');
  rect(ctx, 23, 13, 2, 1, '#58ab5c');
  rect(ctx, 20, 7, 5, 4, '#c92d4f');
  rect(ctx, 21, 6, 3, 1, '#e84d6d');
  rect(ctx, 22, 8, 2, 2, '#ff8ba3');
  px(ctx, 21, 7, '#ffb3c4');
  px(ctx, 24, 8, '#9e1f3d');

  // Cúpula de cristal delicada, considerablemente más angosta y ligeramente más alta,
  // ajustada a las dimensiones reales de la rosa
  for (let y = 0; y <= 19; y++) {
    for (let x = 14; x <= 30; x++) {
      const dx = (x - 22) / 7;
      const dy = (y - 19) / 19;
      const d = dx * dx + dy * dy;
      if (d > 0.84 && d < 1.1 && y <= 19) {
        ctx.globalAlpha = 0.75;
        ctx.fillStyle = '#b8ecff';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  // Reflejo de la cúpula
  ctx.globalAlpha = 0.55;
  line(ctx, 18, 8, 20, 4, '#e8fbff');
  px(ctx, 20, 3, '#e8fbff');
  line(ctx, 26, 8, 27, 11, '#e8fbff');
  ctx.globalAlpha = 1;
  rect(ctx, 15, 19, 14, 1, 'rgba(184,236,255,0.5)');
  return canvas;
}

function getLayers(levelId, palette) {
  const key = `${levelId}`;
  if (layerCache.has(key)) return layerCache.get(key);
  const seed = 1000 + levelId * 77;
  const layers = {
    nebula: buildNebulaTile(palette, seed + 1),
    far: buildStarTile(seed + 2, 1400, 1, false),
    mid: buildStarTile(seed + 3, 900, 2, false),
    near: buildStarTile(seed + 4, 600, 2, true),
    twinkle: [],
  };
  const rand = mulberry32(seed + 5);
  for (let i = 0; i < 80; i++) {
    layers.twinkle.push({
      x: rand() * TILE_W,
      y: rand() * TILE_H,
      phase: rand() * Math.PI * 2,
      speed: 1.4 + rand() * 3,
      color: rand() < 0.35 ? '#ffe58a' : '#ffffff',
    });
  }
  layers.planets = [];
  for (let i = 0; i < 4; i++) {
    layers.planets.push({
      x: rand() * TILE_W,
      y: 40 + rand() * 140,
      r: 6 + ((rand() * 11) | 0),
      color: palette.nebula[i % palette.nebula.length],
      ring: rand() < 0.45,
    });
  }
  layerCache.set(key, layers);
  return layers;
}

// Tesela en ambos ejes para que ninguna capa de estrellas deje huecos
// cuando cambia el desplazamiento vertical de la cámara.
function drawTiled(ctx, image, scrollX, scrollY, w, h, alpha = 1) {
  ctx.globalAlpha = alpha;
  const startX = -((scrollX % TILE_W) + TILE_W) % TILE_W;
  const startY = -((scrollY % TILE_H) + TILE_H) % TILE_H;
  for (let oy = startY; oy < h; oy += TILE_H) {
    for (let ox = startX; ox < w; ox += TILE_W) {
      ctx.drawImage(image, Math.round(ox), Math.round(oy));
    }
  }
  ctx.globalAlpha = 1;
}

export class SpaceBackground {
  constructor() {
    this.shootingStars = [];
    this.shootTimer = 1.2;
    this.time = 0;
    rosePlanet = rosePlanet || buildRosePlanet();
  }

  reset() {
    this.shootingStars.length = 0;
    this.shootTimer = 1 + Math.random() * 2;
  }

  update(dt, w, h) {
    this.time += dt;
    this.shootTimer -= dt;
    if (this.shootTimer <= 0) {
      this.shootTimer = 2.5 + Math.random() * 4.5;
      this.shootingStars.push({
        x: Math.random() * (w + 160),
        y: -10 + Math.random() * (h * 0.55),
        vx: -110 - Math.random() * 90,
        vy: 48 + Math.random() * 45,
        life: 1.1,
        maxLife: 1.1,
      });
    }
    for (let i = this.shootingStars.length - 1; i >= 0; i--) {
      const s = this.shootingStars[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      if (s.life <= 0) this.shootingStars.splice(i, 1);
    }
  }

  // Fondo lejano (detrás del escenario)
  draw(ctx, cam, palette, levelId, vw, vh, opts = {}) {
    // Degradado nocturno
    const grad = ctx.createLinearGradient(0, 0, 0, vh);
    grad.addColorStop(0, palette.skyTop);
    grad.addColorStop(0.55, palette.skyMid);
    grad.addColorStop(1, palette.skyBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, vw, vh);

    const layers = getLayers(levelId, palette);
    const camX = cam.x;
    const camY = cam.y;
    // Las estrellas decorativas viven en una capa propia: derivan lentamente
    // con el tiempo y no dependen de los saltos ni de las físicas del jugador.
    const starDrift = this.time * 0.6;

    // Nebulosas y galaxias
    drawTiled(ctx, layers.nebula, camX * 0.04, starDrift * 0.25, vw, vh, 0.85);
    // Tres capas de estrellas con parallax horizontal (≈2900 estrellas por tesela)
    drawTiled(ctx, layers.far, camX * 0.07, starDrift * 0.25, vw, vh, 0.85);
    drawTiled(ctx, layers.mid, camX * 0.14, starDrift * 0.5, vw, vh, 0.95);

    // Planetas pequeños en el horizonte
    for (const p of layers.planets) {
      const px0 = Math.round((((p.x - camX * 0.1) % TILE_W) + TILE_W) % TILE_W) - 40;
      if (px0 > vw + 30) continue;
      const py0 = Math.round(p.y - camY * 0.05);
      if (py0 < -30 || py0 > vh + 30) continue;
      ctx.globalAlpha = 0.7;
      disc(ctx, px0, py0, p.r, p.color);
      disc(ctx, px0 - 2, py0 - 2, Math.max(2, p.r - 3), '#ffffff');
      ctx.globalAlpha = 0.18;
      disc(ctx, px0 + 2, py0 + 2, Math.max(2, p.r - 2), '#0b0d29');
      ctx.globalAlpha = 0.7;
      if (p.ring) {
        rect(ctx, px0 - p.r - 4, py0, (p.r + 4) * 2, 1, '#ffe0a8');
        rect(ctx, px0 - p.r - 2, py0 + 1, (p.r + 2) * 2, 1, '#d9b378');
      }
      ctx.globalAlpha = 1;
    }

    // PLANETA RECURRENTE B-612 CON LA ROSA Y LA CÚPULA DE CRISTAL
    if (!opts.hideRosePlanet) {
      const cycle = 420;
      const planetX = Math.round((((160 - camX * 0.08) % cycle) + cycle) % cycle) - 28;
      const planetY = Math.round(vh * 0.24 - camY * 0.03 + Math.sin(this.time * 0.7) * 2);
      ctx.globalAlpha = 0.9;
      ctx.drawImage(rosePlanet, planetX, planetY);
      ctx.globalAlpha = 1;
      // Destello suave sobre la cúpula
      const spark = Math.sin(this.time * 2.5);
      if (spark > 0.6) {
        ctx.globalAlpha = (spark - 0.6) * 2;
        rect(ctx, planetX + 30, planetY + 5, 2, 2, '#ffffff');
        ctx.globalAlpha = 1;
      }
    }

    // Capa cercana de estrellas + parpadeo (teselada en ambos ejes)
    drawTiled(ctx, layers.near, camX * 0.24, starDrift, vw, vh, 1);
    for (const s of layers.twinkle) {
      const sx = ((s.x - camX * 0.24) % TILE_W + TILE_W) % TILE_W;
      const baseY = ((s.y + starDrift) % TILE_H + TILE_H) % TILE_H;
      const a = 0.25 + 0.75 * Math.abs(Math.sin(this.time * s.speed + s.phase));
      ctx.globalAlpha = a;
      ctx.fillStyle = s.color;
      for (let sy = baseY - TILE_H; sy < vh; sy += TILE_H) {
        const iy = Math.round(sy);
        if (iy < 0 || iy > vh) continue;
        const ix = Math.round(sx);
        ctx.fillRect(ix, iy, 1, 1);
        if (a > 0.8) {
          ctx.globalAlpha = 0.35;
          ctx.fillRect(ix - 1, iy, 3, 1);
          ctx.fillRect(ix, iy - 1, 1, 3);
          ctx.globalAlpha = a;
        }
      }
    }
    ctx.globalAlpha = 1;

    // Estrellas fugaces
    for (const s of this.shootingStars) {
      const alpha = Math.min(1, s.life / 0.35);
      for (let i = 0; i < 7; i++) {
        ctx.globalAlpha = alpha * (1 - i / 7) * 0.85;
        ctx.fillStyle = i < 2 ? '#ffffff' : palette.glow;
        ctx.fillRect(Math.round(s.x - s.vx * i * 0.016), Math.round(s.y - s.vy * i * 0.016), 2, 1);
      }
      ctx.globalAlpha = 1;
    }
  }

  // Niebla ambiental opcional (delante del escenario, tras la interfaz)
  drawFog(ctx, palette, vw, vh) {
    if (!palette.fog) return;
    ctx.fillStyle = palette.fog;
    ctx.fillRect(0, 0, vw, vh);
  }
}
