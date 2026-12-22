// Sistema ligero de partículas (pool fijo, sin allocs por frame)
const MAX = 220;

export class Particles {
  constructor() {
    this.pool = Array.from({ length: MAX }, () => ({
      alive: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1,
      size: 1, color: '#fff', gravity: 0, glow: false,
    }));
    this.cursor = 0;
  }

  clear() {
    for (const p of this.pool) p.alive = false;
  }

  spawn(x, y, vx, vy, life, color, size = 1, gravity = 0, glow = false) {
    const p = this.pool[this.cursor];
    this.cursor = (this.cursor + 1) % MAX;
    p.alive = true;
    p.x = x; p.y = y; p.vx = vx; p.vy = vy;
    p.life = life; p.maxLife = life;
    p.color = color; p.size = size; p.gravity = gravity; p.glow = glow;
    return p;
  }

  burst(x, y, color, count = 10, speed = 60, gravity = 80, glow = false) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      const s = speed * (0.4 + Math.random() * 0.8);
      this.spawn(x, y, Math.cos(a) * s, Math.sin(a) * s - 15,
        0.35 + Math.random() * 0.45, color, Math.random() < 0.35 ? 2 : 1, gravity, glow);
    }
  }

  dust(x, y, color = '#c9b8a0', count = 4) {
    for (let i = 0; i < count; i++) {
      this.spawn(x + (Math.random() - 0.5) * 8, y,
        (Math.random() - 0.5) * 32, -Math.random() * 24,
        0.22 + Math.random() * 0.22, color, 1, 30);
    }
  }

  sparkle(x, y, color = '#ffe58a') {
    this.spawn(x, y, (Math.random() - 0.5) * 26, -12 - Math.random() * 22,
      0.4 + Math.random() * 0.3, color, 1, -4, true);
  }

  update(dt) {
    for (const p of this.pool) {
      if (!p.alive) continue;
      p.life -= dt;
      if (p.life <= 0) { p.alive = false; continue; }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  draw(ctx, cam) {
    for (const p of this.pool) {
      if (!p.alive) continue;
      const sx = Math.round(p.x - cam.x);
      const sy = Math.round(p.y - cam.y);
      if (sx < -4 || sy < -4 || sx > cam.w + 4 || sy > cam.h + 4) continue;
      ctx.globalAlpha = p.glow ? Math.min(1, (p.life / p.maxLife) * 1.4) : Math.min(1, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(sx, sy, p.size, p.size);
      if (p.glow) {
        ctx.globalAlpha *= 0.35;
        ctx.fillRect(sx - 1, sy, p.size + 2, p.size);
        ctx.fillRect(sx, sy - 1, p.size, p.size + 2);
      }
    }
    ctx.globalAlpha = 1;
  }
}
