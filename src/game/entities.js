import { rect, rect as r, px, disc, ellipse, tri, line } from '../art/pixel.js';
import { rectsOverlap, moveAndCollide } from '../core/physics.js';

const ENEMY_STATS = {
  baobabSpore: { w: 13, h: 12, hp: 1, speed: 26, flying: false, color: '#6aa85e', hi: '#b7e08a' },
  meteorCrab: { w: 14, h: 11, hp: 1, speed: 36, flying: false, color: '#8b82b8', hi: '#d6c9ff' },
  shadowMoth: { w: 13, h: 11, hp: 1, speed: 30, flying: true, color: '#7b6ec2', hi: '#ffe58a' },
  sandScorpion: { w: 15, h: 10, hp: 2, speed: 42, flying: false, color: '#c99650', hi: '#f2d294' },
  thornSlug: { w: 14, h: 10, hp: 1, speed: 24, flying: false, color: '#4c8a58', hi: '#ee6382' },
  gearBot: { w: 14, h: 14, hp: 2, speed: 34, flying: false, color: '#b9975c', hi: '#e0c184' },
  prismWisp: { w: 12, h: 12, hp: 2, speed: 38, flying: true, color: '#7be0ff', hi: '#ffa8d8' },
  paperBird: { w: 14, h: 10, hp: 1, speed: 48, flying: true, color: '#e8d8b0', hi: '#a95757' },
  starWisp: { w: 12, h: 12, hp: 2, speed: 34, flying: true, color: '#c98be0', hi: '#ffe58a' },
  voidShard: { w: 13, h: 13, hp: 3, speed: 44, flying: true, color: '#5c4ab3', hi: '#ff5478', shooter: true },
};

export const ENEMY_TYPES = Object.keys(ENEMY_STATS);

export class Enemy {
  constructor(type, x, y, minX, maxX) {
    const st = ENEMY_STATS[type] || ENEMY_STATS.baobabSpore;
    this.type = type;
    this.x = x;
    this.y = y;
    this.w = st.w;
    this.h = st.h;
    this.vx = st.speed;
    this.vy = 0;
    this.hp = st.hp;
    this.dir = 1;
    this.minX = minX;
    this.maxX = maxX;
    this.baseY = y;
    this.flying = st.flying;
    this.shooter = !!st.shooter;
    this.speed = st.speed;
    this.color = st.color;
    this.hi = st.hi;
    this.alive = true;
    this.anim = Math.random() * 6;
    this.shootTimer = 1.4 + Math.random();
    this.hurtFlash = 0;
    this.onGround = false;
  }

  update(dt, world) {
    if (!this.alive) return;
    this.anim += dt * 7;
    this.hurtFlash = Math.max(0, this.hurtFlash - dt);

    if (this.flying) {
      this.x += this.vx * this.dir * dt;
      this.y = this.baseY + Math.sin(this.anim * 0.55) * 7;
      if (this.x < this.minX || this.x > this.maxX || this.x + this.w > this.maxX) {
        this.dir *= -1;
        this.x = Math.max(this.minX, Math.min(this.maxX - this.w, this.x));
      }
    } else {
      this.vx = this.speed * this.dir;
      this.vy = Math.min(220, this.vy + 480 * dt);
      const hit = moveAndCollide(this, world.platforms, dt);
      this.onGround = hit.onGround;
      if (hit.hitWall || (this.onGround && !world.hasGroundAhead(this, this.dir))) {
        this.dir *= -1;
      }
      if (this.x < this.minX) { this.x = this.minX; this.dir = 1; }
      if (this.x + this.w > this.maxX) { this.x = this.maxX - this.w; this.dir = -1; }
      if (this.y > world.deathY + 60) this.alive = false;
    }

    if (this.shooter) {
      this.shootTimer -= dt;
      if (this.shootTimer <= 0 && Math.abs(this.x - world.player.x) < 190) {
        this.shootTimer = 2.2;
        world.spawnEnemyProjectile(this);
      }
    }

    // Colisión con el jugador (pisotón o daño)
    const p = world.player;
    if (!p.dead && rectsOverlap(p, this)) {
      const stomping = p.vy > 30 && (p.y + p.h) - this.y < Math.min(10, this.h * 0.75);
      if (stomping) {
        this.takeDamage(2, world);
        p.vy = world.playerStompVelocity();
        p.onGround = false;
      } else {
        p.hurt(1, this.x + this.w * 0.5, world);
      }
    }
  }

  takeDamage(amount, world) {
    this.hp -= amount;
    this.hurtFlash = 0.14;
    if (this.hp <= 0) {
      this.alive = false;
      world.onEnemyDefeated(this);
    } else world.onEnemyHit(this);
  }

  draw(ctx, cam) {
    if (!this.alive) return;
    const x = Math.round(this.x - cam.x);
    const y = Math.round(this.y - cam.y);
    const bob = Math.round(Math.sin(this.anim) * 1);
    const c = this.hurtFlash > 0 ? '#fff8df' : this.color;
    const hi = this.hurtFlash > 0 ? '#ffffff' : this.hi;

    switch (this.type) {
      case 'baobabSpore':
        r(ctx, x + 4, y + 6, 5, 6, '#6b452e');
        ellipse(ctx, x + 6, y + 5 + bob, 6, 5, c);
        px(ctx, x + 4, y + 4 + bob, hi);
        px(ctx, x + 8, y + 5 + bob, '#1b1426');
        break;
      case 'meteorCrab':
        ellipse(ctx, x + 7, y + 6 + bob, 7, 5, c);
        r(ctx, x + 2, y + 8, 2, 3, c);
        r(ctx, x + 10, y + 8, 2, 3, c);
        px(ctx, x + 4, y + 4 + bob, hi);
        px(ctx, x + 9, y + 4 + bob, '#ff704d');
        break;
      case 'shadowMoth':
        ellipse(ctx, x + 2, y + 4 + bob, 4, 5, c);
        ellipse(ctx, x + 11, y + 4 + bob, 4, 5, c);
        r(ctx, x + 5, y + 2, 3, 8, '#2b264f');
        px(ctx, x + 2, y + 3 + bob, hi);
        px(ctx, x + 11, y + 3 + bob, hi);
        break;
      case 'sandScorpion':
        ellipse(ctx, x + 7, y + 7, 7, 3, c);
        r(ctx, x + 10, y + 3, 4, 3, c);
        line(ctx, x + 13, y + 3, x + 15, y, hi);
        r(ctx, x, y + 4, 2, 2, hi);
        r(ctx, x + 2, y + 8, 2, 2, c);
        r(ctx, x + 10, y + 8, 2, 2, c);
        px(ctx, x + 11, y + 4, '#1b1426');
        break;
      case 'thornSlug':
        ellipse(ctx, x + 7, y + 7, 7, 3, c);
        tri(ctx, x + 3, y + 5, x + 5, y + 1, x + 7, y + 5, hi);
        tri(ctx, x + 8, y + 5, x + 10, y, x + 12, y + 5, hi);
        px(ctx, x + 12, y + 6, '#1b1426');
        break;
      case 'gearBot':
        disc(ctx, x + 7, y + 7, 6, c);
        disc(ctx, x + 7, y + 7, 3, '#4a3c30');
        r(ctx, x + 4, y + 4, 2, 2, '#ff704d');
        r(ctx, x + 9, y + 4, 2, 2, '#ff704d');
        r(ctx, x + 1, y + 6, 2, 2, hi);
        r(ctx, x + 11, y + 6, 2, 2, hi);
        break;
      case 'prismWisp':
        tri(ctx, x + 6, y + 1 + bob, x + 11, y + 6 + bob, x + 6, y + 11 + bob, c);
        tri(ctx, x + 6, y + 1 + bob, x + 1, y + 6 + bob, x + 6, y + 11 + bob, hi);
        px(ctx, x + 6, y + 6 + bob, '#ffffff');
        break;
      case 'paperBird':
        tri(ctx, x + 1, y + 5 + bob, x + 7, y, x + 7, y + 8, '#e8d8b0');
        tri(ctx, x + 13, y + 5 + bob, x + 7, y, x + 7, y + 8, '#c4a87a');
        px(ctx, x + 7, y + 4 + bob, '#a95757');
        line(ctx, x + 4, y + 4 + bob, x + 10, y + 4 + bob, hi);
        break;
      case 'starWisp':
        r(ctx, x + 5, y + 1 + bob, 2, 10, c);
        r(ctx, x + 1, y + 5 + bob, 10, 2, c);
        r(ctx, x + 4, y + 4 + bob, 4, 4, hi);
        px(ctx, x + 5, y + 5 + bob, '#ffffff');
        break;
      case 'voidShard':
        tri(ctx, x + 6, y + 1 + bob, x + 12, y + 8 + bob, x + 6, y + 12 + bob, c);
        tri(ctx, x + 6, y + 1 + bob, x, y + 8 + bob, x + 6, y + 12 + bob, '#1a1330');
        r(ctx, x + 5, y + 5 + bob, 2, 2, hi);
        break;
      default:
        r(ctx, x, y, this.w, this.h, c);
    }
  }
}

export class Projectile {
  constructor(x, y, vx, vy, owner, kind = 'star', options = {}) {
    this.x = x;
    this.y = y;
    this.w = options.w || 5;
    this.h = options.h || 5;
    this.vx = vx;
    this.vy = vy;
    this.owner = owner;
    this.kind = kind;
    this.life = options.life || 2;
    this.gravity = options.gravity || 0;
    this.damage = options.damage || 1;
    this.color = options.color || '#ffe58a';
    this.alive = true;
    this.trail = 0;
  }

  update(dt, world) {
    this.life -= dt;
    if (this.life <= 0) { this.alive = false; return; }
    this.vy += this.gravity * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.x < world.bounds.x - 30 || this.x > world.bounds.x + world.bounds.w + 30 ||
        this.y > world.deathY + 80 || this.y < world.bounds.y - 220) {
      this.alive = false;
    }
  }

  draw(ctx, cam, time) {
    if (!this.alive) return;
    const x = Math.round(this.x - cam.x);
    const y = Math.round(this.y - cam.y);
    if (this.owner === 'player') {
      // Estrella mágica luminosa
      ctx.globalAlpha = 0.28;
      disc(ctx, x + 2, y + 2, 5, '#ffe58a');
      ctx.globalAlpha = 1;
      r(ctx, x + 2, y - 1, 1, 7, '#ffd05e');
      r(ctx, x - 1, y + 2, 7, 1, '#ffd05e');
      r(ctx, x + 1, y + 1, 3, 3, '#fff8d6');
      px(ctx, x + 2, y + 2, '#ffffff');
      if (Math.floor(time * 20) % 2 === 0) {
        px(ctx, x + (this.vx > 0 ? -2 : 6), y + 2, '#ffd05e');
      }
    } else {
      // Proyectil enemigo / jefe según tipo
      const c = this.color;
      ctx.globalAlpha = 0.25;
      disc(ctx, x + this.w / 2, y + this.h / 2, Math.max(4, this.w * 0.8), c);
      ctx.globalAlpha = 1;
      if (this.kind === 'meteor') {
        r(ctx, x, y, this.w, this.h, '#a37049');
        r(ctx, x + 1, y + 1, Math.max(1, this.w - 2), Math.max(1, this.h - 2), '#ff9c5b');
        px(ctx, x + 1, y + 1, '#ffe58a');
      } else if (this.kind === 'ink') {
        ellipse(ctx, x + this.w / 2, y + this.h / 2, this.w / 2, this.h / 2, '#2d2345');
        px(ctx, x + 1, y + 1, '#7be0ff');
      } else {
        disc(ctx, x + this.w / 2, y + this.h / 2, Math.max(2, this.w / 2), c);
        px(ctx, x + this.w / 2, y + this.h / 2, '#ffffff');
      }
    }
  }
}
