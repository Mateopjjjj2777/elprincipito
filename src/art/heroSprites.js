import { makeCanvas, rect, px, flipCanvas, tintWhite } from './pixel.js';

const C = {
  hair: '#f7d262',
  hairHi: '#fff0a8',
  hairDark: '#cf9634',
  skin: '#f6c9a0',
  skinShade: '#dca47e',
  cheek: '#e88b82',
  eye: '#272041',
  scarf: '#f6c445',
  scarfHi: '#ffe894',
  scarfDark: '#cc942b',
  tunic: '#4f9d69',
  tunicHi: '#74c287',
  tunicDark: '#2f6b49',
  belt: '#8b5736',
  boot: '#453247',
  bootHi: '#6b4d63',
  white: '#fff8df',
  star: '#fff4a3',
  starGlow: '#ffd05e',
};

const W = 20, H = 24;
const cache = new Map();

// Dibuja al Principito con proporciones consistentes y animación por pose
function paintHero(ctx, pose, frame) {
  const bob = pose === 'idle' ? (frame % 2) : 0;
  const walking = pose === 'walk';
  const stride = walking ? [0, 1, 0, -1][frame % 4] : 0;
  const walkBob = walking ? (frame % 2) : 0;
  const oy = (pose === 'jump' ? -1 : 0) + bob + (walking ? walkBob : 0);

  // Cola de bufanda ondeando (siempre a la izquierda, se voltea al mirar izq.)
  const wave = [0, 1, 2, 1][Math.floor(frame / 2) % 4];
  if (pose === 'jump' || pose === 'fall') {
    rect(ctx, 1, 11 + oy + wave + 2, 5, 2, C.scarfDark);
    rect(ctx, 2, 11 + oy + wave + 1, 4, 2, C.scarf);
    px(ctx, 1, 11 + oy + wave + 2, C.scarfHi);
  } else if (pose === 'victory') {
    rect(ctx, 1, 10 + oy + wave, 5, 2, C.scarfDark);
    rect(ctx, 0, 8 + oy + wave, 4, 2, C.scarf);
    px(ctx, 0, 7 + oy + wave, C.scarfHi);
  } else {
    rect(ctx, 1, 12 + oy + wave, 5, 2, C.scarfDark);
    rect(ctx, 2, 12 + oy + wave - 1, 4, 2, C.scarf);
    px(ctx, 1, 11 + oy + wave - 1, C.scarfHi);
  }

  // Piernas y botas
  if (pose === 'defeat') {
    rect(ctx, 4, 19, 5, 3, C.tunicDark);
    rect(ctx, 10, 19, 5, 3, C.tunicDark);
    rect(ctx, 3, 21, 6, 2, C.boot);
    rect(ctx, 10, 21, 6, 2, C.boot);
  } else if (pose === 'jump') {
    rect(ctx, 6, 18 + oy, 2, 3, C.tunicDark);
    rect(ctx, 11, 18 + oy, 2, 3, C.tunicDark);
    rect(ctx, 5, 20 + oy, 4, 2, C.boot);
    rect(ctx, 11, 20 + oy, 4, 2, C.boot);
    rect(ctx, 5, 20 + oy, 2, 1, C.bootHi);
  } else if (pose === 'fall') {
    rect(ctx, 5, 18 + oy, 2, 3, C.tunicDark);
    rect(ctx, 12, 18 + oy, 2, 3, C.tunicDark);
    rect(ctx, 4, 21 + oy, 4, 2, C.boot);
    rect(ctx, 12, 21 + oy, 4, 2, C.boot);
  } else {
    const lx = 6 + stride;
    const rx = 11 - stride;
    rect(ctx, lx, 18 + oy, 2, 3, C.tunicDark);
    rect(ctx, rx, 18 + oy, 2, 3, C.tunicDark);
    rect(ctx, lx - 1, 21 + oy, 4, 2, C.boot);
    rect(ctx, rx, 21 + oy, 4, 2, C.boot);
    rect(ctx, lx - 1, 21 + oy, 2, 1, C.bootHi);
    rect(ctx, rx, 21 + oy, 2, 1, C.bootHi);
  }

  // Brazo trasero
  if (pose === 'victory') {
    rect(ctx, 4, 13 + oy, 2, 4, C.tunicDark);
    rect(ctx, 3, 11 + oy, 2, 2, C.skinShade);
  } else if (pose === 'attack') {
    rect(ctx, 4, 14 + oy, 2, 3, C.tunicDark);
  } else {
    rect(ctx, 4, 14 + oy - stride, 2, 4, C.tunicDark);
    rect(ctx, 4, 17 + oy - stride, 2, 1, C.skinShade);
  }

  // Traje verde
  rect(ctx, 6, 13 + oy, 8, 6, C.tunic);
  rect(ctx, 7, 14 + oy, 5, 4, C.tunicHi);
  rect(ctx, 6, 18 + oy, 8, 1, C.tunicDark);
  // Cinturón y hebilla
  rect(ctx, 6, 17 + oy, 8, 1, C.belt);
  rect(ctx, 9, 17 + oy, 2, 1, C.scarfHi);

  // Brazo delantero / ataque
  if (pose === 'attack') {
    const extend = frame === 0 ? 0 : 2;
    rect(ctx, 13, 13 + oy, 3 + extend, 2, C.tunic);
    rect(ctx, 15 + extend, 13 + oy, 2, 2, C.skin);
    if (frame === 1) {
      // Estrella mágica lanzada / destello en la mano
      rect(ctx, 17, 11 + oy, 1, 5, C.starGlow);
      rect(ctx, 15, 13 + oy, 5, 1, C.starGlow);
      px(ctx, 17, 13 + oy, C.white);
    }
  } else if (pose === 'victory') {
    rect(ctx, 14, 12 + oy, 2, 4, C.tunic);
    rect(ctx, 14, 10 + oy, 2, 2, C.skin);
    // Pequeña estrella de celebración
    rect(ctx, 16, 6 + oy, 1, 3, C.star);
    rect(ctx, 15, 7 + oy, 3, 1, C.star);
  } else if (pose === 'jump') {
    rect(ctx, 14, 12 + oy, 2, 4, C.tunic);
    rect(ctx, 14, 10 + oy, 2, 2, C.skin);
  } else {
    rect(ctx, 14, 14 + oy + stride, 2, 4, C.tunic);
    rect(ctx, 14, 17 + oy + stride, 2, 1, C.skin);
  }

  // Bufanda dorada al cuello
  rect(ctx, 5, 12 + oy, 10, 2, C.scarf);
  rect(ctx, 6, 12 + oy, 8, 1, C.scarfHi);
  rect(ctx, 6, 14 + oy, 1, 2, C.scarfDark);

  // Cabeza y rostro
  const headY = 4 + oy;
  if (pose === 'defeat') {
    rect(ctx, 6, 4, 8, 6, C.skin);
    rect(ctx, 5, 3, 10, 3, C.hair);
    rect(ctx, 7, 6, 1, 1, C.eye);
    rect(ctx, 11, 6, 1, 1, C.eye);
  } else {
    rect(ctx, 6, headY + 2, 8, 6, C.skin);
    rect(ctx, 6, headY + 6, 8, 2, C.skinShade);
    rect(ctx, 6, headY + 5, 8, 1, C.skin);
    // Oreja
    px(ctx, 14, headY + 5, C.skinShade);

    // Ojos (parpadeo sutil en idle)
    const blink = pose === 'idle' && frame === 1;
    if (pose === 'hurt') {
      px(ctx, 7, headY + 4, C.eye); px(ctx, 8, headY + 5, C.eye);
      px(ctx, 11, headY + 4, C.eye); px(ctx, 12, headY + 5, C.eye);
    } else if (blink) {
      rect(ctx, 7, headY + 5, 2, 1, C.eye);
      rect(ctx, 11, headY + 5, 2, 1, C.eye);
    } else {
      rect(ctx, 8, headY + 4, 1, 2, C.eye);
      rect(ctx, 11, headY + 4, 1, 2, C.eye);
      px(ctx, 8, headY + 4, C.white);
      px(ctx, 11, headY + 4, C.white);
    }
    // Mejillas y sonrisa
    px(ctx, 7, headY + 6, C.cheek);
    px(ctx, 12, headY + 6, C.cheek);
    if (pose !== 'hurt') rect(ctx, 9, headY + 7, 3, 1, C.skinShade);

    // Cabello rubio con mechones puntiagudos
    rect(ctx, 5, headY + 1, 10, 3, C.hair);
    rect(ctx, 6, headY, 8, 1, C.hairHi);
    rect(ctx, 7, headY - 1, 2, 1, C.hair);
    rect(ctx, 10, headY - 1, 3, 1, C.hair);
    px(ctx, 8, headY - 2, C.hairHi);
    px(ctx, 12, headY - 2, C.hairHi);
    px(ctx, 9, headY - 1, C.hairHi);
    // Flequillo
    rect(ctx, 5, headY + 3, 3, 2, C.hair);
    rect(ctx, 9, headY + 3, 2, 1, C.hairDark);
    rect(ctx, 12, headY + 3, 3, 2, C.hair);
    px(ctx, 6, headY + 3, C.hairHi);
    px(ctx, 14, headY + 2, C.hairDark);
  }
}

export function getHeroFrame(pose, frame = 0, facing = 1, flash = false) {
  const key = `${pose}|${frame}|${facing}|${flash ? 1 : 0}`;
  if (cache.has(key)) return cache.get(key);
  const { canvas, ctx } = makeCanvas(W, H);
  paintHero(ctx, pose, frame);
  let output = canvas;
  if (facing < 0) output = flipCanvas(canvas);
  if (flash) output = tintWhite(output);
  cache.set(key, output);
  return output;
}

export const HERO_FRAME_COUNT = {
  idle: 2,
  walk: 4,
  jump: 1,
  fall: 1,
  hurt: 1,
  attack: 2,
  victory: 2,
  defeat: 1,
};

// Icono de corazón para la interfaz
export function drawHeart(ctx, x, y, full) {
  const p = full ? '#ee5f73' : '#4a3b5c';
  const hi = full ? '#ff9dab' : '#68557c';
  rect(ctx, x + 1, y, 2, 1, p);
  rect(ctx, x + 5, y, 2, 1, p);
  rect(ctx, x, y + 1, 8, 2, p);
  rect(ctx, x + 1, y + 3, 6, 1, p);
  rect(ctx, x + 2, y + 4, 4, 1, p);
  rect(ctx, x + 3, y + 5, 2, 1, p);
  if (full) {
    px(ctx, x + 1, y + 1, hi);
    px(ctx, x + 2, y + 1, hi);
  }
}
