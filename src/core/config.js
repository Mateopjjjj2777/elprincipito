// Configuración global del motor y constantes de físicas (en píxeles de arte)
export const GAME_TITLE = 'El Principito';
export const GAME_SUBTITLE = 'Un viaje entre estrellas';

export const PHYSICS = {
  gravity: 520,
  maxFall: 260,
  runSpeed: 92,
  runAccel: 720,
  runFriction: 900,
  airAccel: 520,
  jumpVel: -240,
  jumpCut: 0.48,
  coyoteTime: 0.09,
  jumpBuffer: 0.11,
  attackCooldown: 0.26,
  attackDuration: 0.2,
  invulnTime: 1.4,
  knockbackX: 110,
  knockbackY: -115,
  projectileSpeed: 215,
  projectileLife: 1.6,
  maxProjectiles: 3,
  stompBounce: -145,
  maxHearts: 5,
};

export const HERO = {
  w: 13,
  h: 19,
  spawnOffset: 24,
};

export const CAMERA = {
  lerp: 4.2,          // seguimiento horizontal progresivo
  lerpY: 3.2,         // seguimiento vertical más suave en saltos
  lookAheadLerp: 2.6, // anticipación amortiguada al girar
  lookAhead: 34,
  shakeDecay: 9,
};

// Tamaño objetivo en píxeles de arte según orientación. El escalado es entero
// para conservar el pixel art nítido en cualquier pantalla.
export function computeZoom(cssW, cssH) {
  const portrait = cssH > cssW * 1.05;
  const targetW = portrait ? 200 : 380;
  const targetH = portrait ? 250 : 215;
  const raw = Math.min(cssW / targetW, cssH / targetH);
  return Math.max(2, Math.min(6, Math.round(raw)));
}

export const TILE = 8;
