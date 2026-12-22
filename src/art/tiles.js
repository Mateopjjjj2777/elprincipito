import { rect, px, line, tri, disc, ellipse } from './pixel.js';

function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function drawPlatform(ctx, p, pal, cam, time) {
  if (p.active === false || p.kind === 'decor') return;
  const x = Math.round(p.x - cam.x);
  const y = Math.round(p.y - cam.y);
  const w = Math.round(p.w);
  const h = Math.round(p.h);
  if (x + w < -8 || x > cam.w + 8 || y + h < -8 || y > cam.h + 8) return;

  // Parpadeo de plataformas que desaparecen
  if (p.kind === 'disappear' && p.blink && p.blink < 0.25) {
    ctx.globalAlpha = 0.35 + p.blink;
  }
  if (p.kind === 'reflection' && p.active) {
    ctx.globalAlpha = 0.45 + 0.25 * Math.sin(time * 3 + p.x * 0.1);
  }
  if (p.kind === 'light' || p.kind === 'reflection') {
    // Plataforma construida de luz / reflejo
    ctx.fillStyle = pal.glow;
    ctx.globalAlpha *= 0.25;
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.globalAlpha = Math.min(1, ctx.globalAlpha + 0.35);
    rect(ctx, x, y, w, Math.min(3, h), pal.platHi);
    rect(ctx, x, y + 3, w, Math.max(0, h - 3), pal.plat);
    for (let i = 0; i < w; i += 8) {
      px(ctx, x + i + 2, y + 1, '#ffffff');
    }
    ctx.globalAlpha = 1;
    return;
  }

  // Cuerpo base
  const body = p.kind === 'ground' ? pal.ground : pal.plat;
  const top = p.kind === 'ground' ? pal.groundTop : pal.platHi;
  rect(ctx, x, y, w, h, body);
  rect(ctx, x, y, w, Math.min(3, h), top);
  rect(ctx, x, y + h - 2, w, 2, pal.groundDark);

  // Textura pixelada determinista
  for (let ty = 4; ty < h - 2; ty += 4) {
    for (let tx = 2; tx < w - 2; tx += 6) {
      const n = hash(p.x + tx + (p.y + ty) * 13);
      if (n > 0.55) {
        ctx.fillStyle = n > 0.82 ? pal.groundDark : top;
        ctx.globalAlpha = 0.35;
        ctx.fillRect(x + tx, y + ty, 2 + ((n * 3) | 0), 1);
        ctx.globalAlpha = 1;
      }
    }
  }
  // Bordes laterales y juntas de bloques
  rect(ctx, x, y, 1, h, pal.groundDark);
  rect(ctx, x + w - 1, y, 1, h, pal.groundDark);
  for (let tx = 8; tx < w; tx += 8) {
    ctx.globalAlpha = 0.3;
    rect(ctx, x + tx, y + 3, 1, h - 5, pal.groundDark);
    ctx.globalAlpha = 1;
  }
  // Césped / musgo / nieve en la superficie
  for (let tx = 0; tx < w; tx += 5) {
    if (hash(p.x + tx * 3.1 + p.y) > 0.35) {
      rect(ctx, x + tx, y - 1, 2, 1, top);
    }
  }

  if (p.kind === 'moving' || p.kind === 'elevator') {
    // Remaches y guía de plataforma móvil
    rect(ctx, x + 2, y + h - 4, 2, 2, pal.accent);
    rect(ctx, x + w - 4, y + h - 4, 2, 2, pal.accent);
    rect(ctx, x + 4, y + 1, w - 8, 1, pal.glow);
  }
  if (p.kind === 'crumble' || p.kind === 'paper') {
    // Grietas
    line(ctx, x + (w * 0.3) | 0, y + 2, x + (w * 0.42) | 0, y + h - 2, pal.groundDark);
    line(ctx, x + (w * 0.7) | 0, y + 1, x + (w * 0.62) | 0, y + h - 2, pal.groundDark);
    if (p.shake > 0) ctx.fillStyle = 'rgba(255,255,255,0.12)', ctx.fillRect(x, y, w, h);
  }
  if (p.kind === 'disappear') {
    rect(ctx, x + 2, y + 2, 2, 2, pal.accent);
    rect(ctx, x + w - 4, y + 2, 2, 2, pal.accent);
  }
  if (p.kind === 'flower') {
    for (let tx = 4; tx < w - 4; tx += 12) {
      rect(ctx, x + tx, y - 2, 3, 2, pal.accent);
      px(ctx, x + tx + 1, y - 3, pal.glow);
    }
  }
  ctx.globalAlpha = 1;
}

export function drawCollectibleStar(ctx, s, pal, cam, time) {
  if (s.taken) return;
  const x = Math.round(s.x - cam.x);
  const y = Math.round(s.y - cam.y + Math.sin(time * 3 + s.phase) * 1.5);
  if (x < -10 || x > cam.w + 10 || y < -10 || y > cam.h + 10) return;
  const pulse = Math.sin(time * 5 + s.phase);
  ctx.globalAlpha = 0.25 + Math.max(0, pulse) * 0.2;
  rect(ctx, x - 3, y - 3, 9, 9, pal.glow);
  ctx.globalAlpha = 1;
  // Estrella de 4 puntas en pixel art
  rect(ctx, x, y - 4, 1, 9, '#ffd05e');
  rect(ctx, x - 4, y, 9, 1, '#ffd05e');
  rect(ctx, x + 1, y - 3, 1, 7, '#ffe58a');
  rect(ctx, x - 3, y + 1, 7, 1, '#ffe58a');
  rect(ctx, x - 1, y - 1, 3, 3, '#fff8d6');
  px(ctx, x, y, '#ffffff');
  px(ctx, x - 2, y - 2, '#ffb84d');
  px(ctx, x + 2, y + 2, '#ffb84d');
}

export function drawHazard(ctx, h, pal, cam, time) {
  const x = Math.round(h.x - cam.x);
  const y = Math.round(h.y - cam.y);
  if (x + h.w < -16 || x > cam.w + 16 || y + h.h < -16 || y > cam.h + 16) return;

  switch (h.kind) {
    case 'spikes':
    case 'thorns':
    case 'crystals': {
      const color = h.kind === 'crystals' ? '#a8e8ff' : h.kind === 'thorns' ? '#e65373' : pal.hazard;
      const hi = h.kind === 'crystals' ? '#ffffff' : pal.platHi;
      const step = 5;
      for (let sx = 0; sx < h.w; sx += step) {
        const tw = Math.min(step, h.w - sx);
        tri(ctx, x + sx, y + h.h, x + sx + (tw >> 1), y, x + sx + tw, y + h.h, color);
        px(ctx, x + sx + (tw >> 1), y + 1, hi);
      }
      rect(ctx, x, y + h.h - 1, h.w, 2, pal.groundDark);
      break;
    }
    case 'geyser': {
      // Géiser de fuego o arena
      const active = h.active;
      const col = h.element === 'fire' ? '#ff704d' : '#e0b46e';
      const hi = h.element === 'fire' ? '#ffe58a' : '#f7dca8';
      rect(ctx, x, y + h.h - 3, h.w, 3, pal.groundDark);
      if (active) {
        const height = (h.h - 3) * (0.75 + 0.25 * Math.sin(time * 18));
        for (let i = 0; i < h.w; i++) {
          const hgt = Math.round(height * (1 - Math.abs(i - h.w / 2) / (h.w * 0.65)));
          for (let j = 0; j < hgt; j++) {
            const yy = y + h.h - 3 - j;
            ctx.fillStyle = j > hgt * 0.6 ? hi : col;
            ctx.globalAlpha = 0.65 + 0.35 * Math.random();
            ctx.fillRect(x + i, yy, 1, 1);
          }
        }
        ctx.globalAlpha = 1;
      }
      break;
    }
    case 'quicksand': {
      rect(ctx, x, y, h.w, h.h, '#d9a862');
      for (let i = 0; i < h.w; i += 4) {
        const yy = y + Math.round(Math.sin(time * 2.5 + i * 0.3) * 1.5) + 1;
        rect(ctx, x + i, yy, 3, 1, '#f2cf90');
      }
      rect(ctx, x, y + h.h - 2, h.w, 2, '#a87642');
      break;
    }
    case 'gear': {
      const cx = x + h.w / 2, cy = y + h.h / 2;
      const r = Math.min(h.w, h.h) / 2;
      disc(ctx, cx, cy, r, '#8a6e4c');
      disc(ctx, cx, cy, r - 2, '#c39f63');
      const ang = time * (h.speed || 2) * (h.dir || 1);
      for (let i = 0; i < 8; i++) {
        const a = ang + (i / 8) * Math.PI * 2;
        rect(ctx, Math.round(cx + Math.cos(a) * r) - 1, Math.round(cy + Math.sin(a) * r) - 1, 3, 3, '#e0c184');
      }
      disc(ctx, cx, cy, Math.max(2, r * 0.3), '#3f332b');
      break;
    }
    case 'laser': {
      const on = h.active;
      rect(ctx, x, y, h.w, h.h, '#4b3c6b');
      rect(ctx, x, y, h.w, 2, '#b9975c');
      if (on) {
        ctx.globalAlpha = 0.35;
        rect(ctx, x - 1, y + 1, h.w + 2, h.h + 2, h.color || '#7be0ff');
        ctx.globalAlpha = 0.9;
        rect(ctx, x, y + 2, h.w, Math.max(1, h.h - 1), h.color || '#e0fbff');
        ctx.globalAlpha = 1;
      }
      break;
    }
    case 'crusher': {
      const cy = Math.round(y + h.offset);
      rect(ctx, x, cy, h.w, h.h, '#7c6646');
      rect(ctx, x + 1, cy + 1, h.w - 2, h.h - 2, '#c39f63');
      rect(ctx, x, cy + h.h - 3, h.w, 3, '#ff7a4d');
      for (let i = 0; i < h.w; i += 6) px(ctx, x + i, cy + 4, '#3f332b');
      break;
    }
    case 'explodingStar': {
      const pulse = Math.sin(time * 4 + h.phase);
      const r = h.exploding ? 7 : 3 + Math.max(0, pulse) * 2;
      ctx.globalAlpha = 0.3;
      disc(ctx, x + h.w / 2, y + h.h / 2, r + 3, h.exploding ? '#ff5478' : '#ffb86b');
      ctx.globalAlpha = 1;
      rect(ctx, x + h.w / 2, y + h.h / 2 - r, 1, r * 2, h.exploding ? '#ffd884' : '#fff4b0');
      rect(ctx, x + h.w / 2 - r, y + h.h / 2, r * 2, 1, h.exploding ? '#ffd884' : '#fff4b0');
      break;
    }
    case 'wind': {
      if (!h.active) break;
      ctx.globalAlpha = 0.35;
      for (let i = 0; i < 8; i++) {
        const wx = x + ((time * 120 + i * 37) % h.w);
        const wy = y + (i * 11) % h.h;
        rect(ctx, wx, wy, 10 + (i % 3) * 4, 1, '#ffe9b0');
      }
      ctx.globalAlpha = 1;
      break;
    }
    default:
      rect(ctx, x, y, h.w, h.h, pal.hazard);
  }
}

export function drawCheckpoint(ctx, c, pal, cam, time) {
  const x = Math.round(c.x - cam.x);
  const y = Math.round(c.y - cam.y);
  if (x < -20 || x > cam.w + 20) return;
  // Farola de checkpoint
  rect(ctx, x + 4, y - 24, 2, 24, '#5a4a48');
  rect(ctx, x + 2, y - 2, 6, 2, '#5a4a48');
  rect(ctx, x + 2, y - 28, 6, 5, '#3a3040');
  rect(ctx, x + 3, y - 27, 4, 3, c.active ? '#ffe58a' : '#5b5570');
  if (c.active) {
    const f = Math.sin(time * 7) * 1;
    rect(ctx, x + 3, y - 30 - f, 4, 2, '#ffd05e');
    ctx.globalAlpha = 0.25;
    disc(ctx, x + 5, y - 26, 10, pal.glow);
    ctx.globalAlpha = 1;
  }
}

export function drawPortal(ctx, portal, pal, cam, time) {
  if (!portal.active) return;
  const x = Math.round(portal.x - cam.x);
  const y = Math.round(portal.y - cam.y);
  if (x + portal.w < -20 || x > cam.w + 20) return;
  const cx = x + portal.w / 2;
  const cy = y + portal.h / 2;
  // Halo
  ctx.globalAlpha = 0.18 + 0.06 * Math.sin(time * 4);
  ellipse(ctx, cx, cy, portal.w * 0.62, portal.h * 0.55, pal.glow);
  ctx.globalAlpha = 1;
  // Marco de estrellas girando
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + time * 1.3;
    const sx = Math.round(cx + Math.cos(a) * portal.w * 0.44);
    const sy = Math.round(cy + Math.sin(a) * portal.h * 0.44);
    rect(ctx, sx, sy, 2, 2, i % 2 ? '#ffe58a' : '#ffffff');
  }
  // Interior del portal
  ellipse(ctx, cx, cy, portal.w * 0.34, portal.h * 0.36, '#4a3d8f');
  ellipse(ctx, cx, cy, portal.w * 0.24, portal.h * 0.26, '#a18ce6');
  ellipse(ctx, cx, cy, portal.w * 0.12, portal.h * 0.14, '#fff4c8');
  px(ctx, cx, cy, '#ffffff');
}

// Decoración temática por nivel (se dibuja detrás de las plataformas)
export function drawDecor(ctx, d, pal, cam, time) {
  const x = Math.round(d.x - cam.x);
  const y = Math.round(d.y - cam.y);
  if (x < -50 || x > cam.w + 50) return;
  switch (d.kind) {
    case 'baobab':
      rect(ctx, x + 7, y - 18, 5, 18, '#6b452e');
      rect(ctx, x + 8, y - 17, 3, 16, '#946341');
      ellipse(ctx, x + 9, y - 22, 11, 6, '#2f6b3f');
      ellipse(ctx, x + 4, y - 20, 6, 4, '#4c9d55');
      ellipse(ctx, x + 14, y - 20, 6, 4, '#61b061');
      break;
    case 'volcano':
      tri(ctx, x, y, x + 10, y - 22, x + 22, y, '#5c4a3a');
      tri(ctx, x + 6, y - 12, x + 10, y - 22, x + 14, y - 12, '#7d5a48');
      rect(ctx, x + 8, y - 23, 5, 3, '#ff704d');
      px(ctx, x + 10, y - 25 - Math.round(Math.abs(Math.sin(time * 2 + d.x)) * 3), '#ffe58a');
      break;
    case 'rose':
      rect(ctx, x + 3, y - 9, 1, 9, '#3f8a4c');
      rect(ctx, x + 1, y - 6, 2, 1, '#58ab5c');
      rect(ctx, x + 2, y - 12, 3, 4, '#c92d4f');
      px(ctx, x + 3, y - 13, '#ff8ba3');
      break;
    case 'lamp': {
      rect(ctx, x + 3, y - 26, 2, 26, '#3a3048');
      rect(ctx, x + 1, y - 30, 6, 5, '#4e425e');
      const lit = d.lit !== false;
      rect(ctx, x + 2, y - 29, 4, 3, lit ? '#ffd36e' : '#4a445e');
      if (lit) {
        ctx.globalAlpha = 0.14;
        disc(ctx, x + 4, y - 28, 18, '#ffe58a');
        ctx.globalAlpha = 1;
      }
      break;
    }
    case 'ruin':
      rect(ctx, x, y - 24, 4, 24, '#b57e48');
      rect(ctx, x + 12, y - 18, 4, 18, '#b57e48');
      rect(ctx, x - 2, y - 26, 20, 4, '#e0b46e');
      rect(ctx, x + 5, y - 10, 7, 10, '#7d5235');
      break;
    case 'gearDecor': {
      const cx = x + 12, cy = y - 12, r = 12;
      disc(ctx, cx, cy, r, '#4a3c35');
      disc(ctx, cx, cy, r - 2, '#8e7552');
      const a = time * 0.5 * (d.dir || 1);
      for (let i = 0; i < 10; i++) {
        const ang = a + (i / 10) * Math.PI * 2;
        rect(ctx, Math.round(cx + Math.cos(ang) * r) - 1, Math.round(cy + Math.sin(ang) * r) - 1, 3, 3, '#d6b77b');
      }
      disc(ctx, cx, cy, 4, '#3f332b');
      break;
    }
    case 'crystal':
      tri(ctx, x, y, x + 5, y - 18, x + 10, y, '#76b7d9');
      tri(ctx, x + 3, y, x + 7, y - 12, x + 12, y, '#a8e8ff');
      px(ctx, x + 5, y - 15, '#ffffff');
      break;
    case 'book':
      rect(ctx, x, y - 8, 16, 8, '#a95757');
      rect(ctx, x + 1, y - 7, 14, 6, '#e8d8b0');
      rect(ctx, x, y - 8, 2, 8, '#7d3b45');
      break;
    case 'foxLight':
      ctx.globalAlpha = 0.4 + 0.2 * Math.sin(time * 2 + d.x);
      disc(ctx, x + 6, y - 10, 10, '#c98be0');
      ctx.globalAlpha = 1;
      rect(ctx, x + 5, y - 12, 2, 2, '#ffe58a');
      rect(ctx, x + 8, y - 12, 2, 2, '#ffe58a');
      break;
    case 'galaxyTree':
      rect(ctx, x + 6, y - 20, 3, 20, '#4e3a70');
      disc(ctx, x + 7, y - 24, 10, '#7d348c');
      disc(ctx, x + 5, y - 26, 6, '#c15a8e');
      px(ctx, x + 7, y - 27, '#ffe58a');
      px(ctx, x + 2, y - 23, '#ffe58a');
      break;
    case 'waterfall': {
      const h = d.h || 40;
      for (let i = 0; i < 10; i++) {
        const wy = y + ((Math.floor(time * 18 + i * 5) % h) + h) % h;
        ctx.globalAlpha = 0.25 + (i % 3) * 0.08;
        ctx.fillStyle = i % 2 ? '#bfefff' : '#7fd0ff';
        ctx.fillRect(x + (i % 4) * 2, wy, 2, 4);
      }
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = '#9be6ff';
      ctx.fillRect(x, y, 8, h);
      ctx.globalAlpha = 0.18;
      ctx.fillStyle = '#d8fbff';
      ctx.fillRect(x + 1, y, 2, h);
      ctx.globalAlpha = 1;
      break;
    }
    default:
      break;
  }
}
