// Colisiones AABB y resolución de movimiento para plataformas 2D

export function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function isPlatformSolid(p) {
  return p.active !== false && p.kind !== 'decor';
}

export function isPlatformOneWay(p) {
  return p.kind === 'oneway' || p.kind === 'flower' || p.kind === 'light' || p.kind === 'reflection';
}

/**
 * Mueve una entidad con velocidad (vx, vy) resolviendo colisiones contra plataformas.
 *_devuelve_ datos de contacto para actualizar el estado del personaje/enemigo.
 */
export function moveAndCollide(body, platforms, dt) {
  const result = {
    onGround: false,
    hitCeiling: false,
    hitWall: 0,
    ground: null,
  };

  // Eje X (ignorar solapes verticales mínimos para no engancharse en el suelo)
  body.x += body.vx * dt;
  for (const p of platforms) {
    if (!isPlatformSolid(p) || isPlatformOneWay(p)) continue;
    if (!rectsOverlap(body, p)) continue;
    const vOverlap = Math.min(body.y + body.h, p.y + p.h) - Math.max(body.y, p.y);
    if (vOverlap <= 5) continue;
    if (body.vx > 0) {
      body.x = p.x - body.w;
      result.hitWall = 1;
    } else if (body.vx < 0) {
      body.x = p.x + p.w;
      result.hitWall = -1;
    }
    body.vx = 0;
  }

  // Eje Y
  const prevBottom = body.y + body.h;
  body.y += body.vy * dt;
  for (const p of platforms) {
    if (!isPlatformSolid(p)) continue;
    if (!rectsOverlap(body, p)) continue;

    if (isPlatformOneWay(p)) {
      // Solo aterriza si venía desde arriba y no está subiendo
      if (body.vy >= 0 && prevBottom <= p.y + Math.max(3, Math.abs(body.vy * dt) + 2)) {
        body.y = p.y - body.h;
        body.vy = 0;
        result.onGround = true;
        result.ground = p;
      }
      continue;
    }

    if (body.vy >= 0 && prevBottom <= p.y + Math.max(4, Math.abs(body.vy * dt) + 3)) {
      body.y = p.y - body.h;
      body.vy = 0;
      result.onGround = true;
      result.ground = p;
    } else if (body.vy < 0 && body.y >= p.y + p.h - Math.max(4, Math.abs(body.vy * dt) + 3)) {
      body.y = p.y + p.h;
      body.vy = 0;
      result.hitCeiling = true;
    } else {
      // Empuje lateral suave si la plataforma se movió encima del cuerpo
      const overlapTop = (body.y + body.h) - p.y;
      const overlapBottom = (p.y + p.h) - body.y;
      if (overlapTop < overlapBottom) {
        body.y = p.y - body.h;
        body.vy = 0;
        result.onGround = true;
        result.ground = p;
      } else {
        body.y = p.y + p.h;
        body.vy = 0;
        result.hitCeiling = true;
      }
    }
  }

  return result;
}

export function pointInRect(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}
