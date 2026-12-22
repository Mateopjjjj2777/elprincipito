import { getBossFrame, BOSS_SIZE } from '../art/bossSprites.js';
import { rectsOverlap } from '../core/physics.js';

// Cada jefe define sus patrones, barra de vida y reglas de vulnerabilidad.
// Todos tienen estados: aparición → espera → aviso → ataque → recuperación → daño → derrota.
export const BOSS_CONFIG = {
  1: { name: 'El Coloso de los Baobabs', hp: 10, w: 42, h: 36, patterns: 3, telegraph: 0.75, recover: 1.25, shield: 'telegraph' },
  2: { name: 'La Mantarraya Meteórica', hp: 11, w: 42, h: 30, patterns: 3, telegraph: 0.65, recover: 1.15, shield: 'none' },
  3: { name: 'La Polilla del Eclipse', hp: 12, w: 40, h: 36, patterns: 3, telegraph: 0.7, recover: 1.15, shield: 'attack' },
  4: { name: 'La Serpiente de Arena', hp: 12, w: 40, h: 32, patterns: 3, telegraph: 0.75, recover: 1.15, shield: 'burrow' },
  5: { name: 'El Guardián de las Espinas', hp: 13, w: 38, h: 38, patterns: 3, telegraph: 0.7, recover: 1.1, shield: 'telegraph' },
  6: { name: 'El Gólem de la Corona', hp: 14, w: 42, h: 40, patterns: 3, telegraph: 0.8, recover: 1.2, shield: 'telegraph' },
  7: { name: 'El Pavo Real Prismático', hp: 14, w: 40, h: 38, patterns: 3, telegraph: 0.65, recover: 1.2, shield: 'decoys' },
  8: { name: 'El Dragón Cartógrafo', hp: 15, w: 42, h: 36, patterns: 3, telegraph: 0.75, recover: 1.15, shield: 'none' },
  9: { name: 'El Devorador de Constelaciones', hp: 16, w: 44, h: 36, patterns: 3, telegraph: 0.7, recover: 1.15, shield: 'absorb' },
  10: { name: 'La Sombra del Vacío', hp: 22, w: 46, h: 42, patterns: 3, telegraph: 0.7, recover: 1.05, shield: 'phases' },
};

export class Boss {
  constructor(id, arena, world) {
    const cfg = BOSS_CONFIG[id] || BOSS_CONFIG[1];
    this.id = id;
    this.cfg = cfg;
    this.name = cfg.name;
    this.maxHp = cfg.hp;
    this.hp = cfg.hp;
    this.w = cfg.w;
    this.h = cfg.h;
    this.arena = arena;
    this.x = arena.bossX - this.w * 0.5;
    this.y = arena.bossY;
    this.baseX = this.x;
    this.baseY = this.y;
    this.homeX = this.x;
    this.homeY = this.y;
    this.vx = 0;
    this.vy = 0;
    this.facing = -1;
    this.state = 'intro';
    this.timer = 1.5;
    this.anim = 0;
    this.pattern = 0;
    this.patternStep = 0;
    this.hitFlash = 0;
    this.active = false;
    this.defeated = false;
    this.phase = 0;
    this.hidden = false;
    this.shielded = false;
    this.world = world;
    this.color = '#ffe58a';
    this.contactDamage = 1;
  }

  get isVulnerable() {
    if (!this.active || this.defeated || this.hidden) return false;
    switch (this.cfg.shield) {
      case 'telegraph': return this.state !== 'telegraph' && this.state !== 'attack';
      case 'attack': return this.state !== 'attack';
      case 'burrow': return !this.hidden && this.state !== 'attack';
      case 'decoys': return !this.world.hasDecoys();
      case 'absorb': return this.state !== 'telegraph';
      case 'phases': return this.phase < 2 || this.state === 'recover' || this.state === 'hurt';
      default: return this.state !== 'intro';
    }
  }

  update(dt, world) {
    this.anim += dt * 5;
    this.hitFlash = Math.max(0, this.hitFlash - dt);
    const p = world.player;
    this.facing = p.x + p.w * 0.5 < this.x + this.w * 0.5 ? -1 : 1;

    if (this.state === 'intro') {
      this.y = this.homeY + (1 - Math.min(1, (1.5 - this.timer) / 0.9)) * -26;
      this.timer -= dt;
      if (this.timer <= 0) {
        this.y = this.homeY;
        this.state = 'idle';
        this.timer = 0.85;
        world.onBossReady?.();
      }
      return;
    }

    if (this.state === 'defeated') {
      this.timer -= dt;
      return;
    }

    if (this.state === 'hurt') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = 'recover';
        this.timer = 0.45;
      }
      return;
    }

    if (this.state === 'idle') {
      // Flotación suave y regreso a su posición base
      this.baseX += (this.homeX - this.baseX) * Math.min(1, dt * 3);
      this.x = this.baseX;
      this.y = this.homeY + Math.sin(this.anim * 0.8) * 2;
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = 'telegraph';
        this.timer = this.cfg.telegraph;
        this.pattern = (this.pattern + 1) % this.cfg.patterns;
        this.patternStep = 0;
        this.onTelegraph(world);
      }
      return;
    }

    if (this.state === 'telegraph') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = 'attack';
        this.timer = this.attackDuration();
        this.patternStep = 0;
        world.sfx('bossAttack');
      }
      return;
    }

    if (this.state === 'attack') {
      this.timer -= dt;
      this.onAttack(dt, world);
      if (this.timer <= 0) {
        this.state = 'recover';
        this.timer = this.cfg.recover;
        this.onRecover(world);
      }
      return;
    }

    if (this.state === 'recover') {
      this.x += (this.homeX - this.x) * Math.min(1, dt * 2.5);
      this.y += (this.homeY - this.y) * Math.min(1, dt * 2.5);
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = 'idle';
        this.timer = 0.55;
      }
    }
  }

  attackDuration() {
    if (this.id === 4 && this.pattern === 0) return 1.15;
    if (this.id === 10) return 1.45 + this.phase * 0.15;
    return 0.95;
  }

  onTelegraph(world) {
    const p = world.player;
    world.telegraph = { x: p.x + p.w * 0.5, y: p.y + p.h, timer: this.cfg.telegraph, boss: this.id, pattern: this.pattern };
    world.particles.burst(this.x + this.w * 0.5, this.y + this.h * 0.5, this.color, 8, 35, 0, true);
    if (this.id === 4 && this.pattern === 0) this.hidden = true; // se entierra
  }

  onRecover(world) {
    this.hidden = false;
    world.telegraph = null;
    world.resetArenaPlatforms();
  }

  onAttack(dt, world) {
    const p = world.player;
    const cx = this.x + this.w * 0.5;
    const cy = this.y + this.h * 0.5;
    const px = p.x + p.w * 0.5;
    const py = p.y + p.h * 0.5;
    const t = this.attackDuration() - this.timer;
    const a = this.arena;
    const fire = (delay, fn) => {
      if (t >= delay && this.patternStep <= delay) {
        this.patternStep = delay + 0.001;
        fn();
      }
    };

    switch (this.id) {
      case 1: { // Coloso de los Baobabs: raíces y semillas
        if (this.pattern === 0 || this.pattern === 2) {
          fire(0.08, () => {
            const count = this.pattern === 2 ? 4 : 3;
            for (let i = 0; i < count; i++) {
              const rx = Math.max(a.x + 24, Math.min(a.x + a.w - 24, px + (i - 1) * 54));
              world.spawnBossHazard({ kind: 'spikes', x: rx - 8, y: a.groundY - 18, w: 16, h: 18, life: 0.75, rising: true });
              world.particles.dust(rx, a.groundY, '#8a5b3b', 5);
            }
            world.shake(4);
          });
        } else {
          fire(0.1, () => {
            for (let i = -1; i <= 1; i++) {
              world.spawnBossProjectile(cx, cy, i * 62 - 18, -80, { kind: 'orb', color: '#b7e08a', gravity: 130, w: 6, h: 6 });
            }
          });
          fire(0.5, () => {
            for (let i = -1; i <= 1; i++) {
              world.spawnBossProjectile(cx, cy, i * 70 + 20, -65, { kind: 'orb', color: '#e6677c', gravity: 130, w: 6, h: 6 });
            }
          });
        }
        break;
      }
      case 2: { // Mantarraya Meteórica: lluvia de meteoritos y picado
        if (this.pattern === 0 || this.pattern === 2) {
          const count = this.pattern === 2 ? 4 : 3;
          for (let i = 0; i < count; i++) {
            fire(0.06 + i * 0.2, () => {
              const mx = a.x + 30 + ((i * 97 + this.pattern * 41) % (a.w - 60));
              world.spawnBossProjectile(mx, a.groundY - 200, 0, 165,
                { kind: 'meteor', color: '#ff9c5b', gravity: 25, w: 9, h: 9, warnX: mx });
              world.particles.burst(mx, a.groundY - 190, '#ffd89b', 4, 20, 0);
            });
          }
        } else {
          // Picado horizontal
          const target = a.x + a.w * (px < cx ? 0.2 : 0.8);
          this.x += (target - this.x) * Math.min(1, dt * 5);
          this.y = a.groundY - 34 + Math.sin(t * 7) * 5;
        }
        break;
      }
      case 3: { // Polilla del Eclipse: apaga la luz y lanza polvo lunar
        if (this.pattern === 0) {
          fire(0.05, () => world.setDarkness(0.62, 3.2));
          fire(0.2, () => {
            for (let i = -1; i <= 1; i++) {
              world.spawnBossProjectile(cx, cy, i * 75, (py - cy) * 0.6,
                { kind: 'orb', color: '#ffe58a', w: 6, h: 6 });
            }
          });
        } else if (this.pattern === 1) {
          const dir = px < cx ? -1 : 1;
          this.x += dir * 115 * dt;
          this.y = a.groundY - 55 + Math.sin(t * 6) * 14;
          this.x = Math.max(a.x + 12, Math.min(a.x + a.w - this.w - 12, this.x));
        } else {
          fire(0.1, () => {
            for (let i = 0; i < 6; i++) {
              const ang = (i / 6) * Math.PI * 2;
              world.spawnBossProjectile(cx, cy, Math.cos(ang) * 85, Math.sin(ang) * 85,
                { kind: 'orb', color: '#c8b6ff', w: 5, h: 5 });
            }
          });
        }
        break;
      }
      case 4: { // Serpiente de Arena: se entierra y embiste, géiseres
        if (this.pattern === 0) {
          const dir = px < cx ? -1 : 1;
          this.hidden = t < 0.2;
          if (t >= 0.25) {
            this.y = a.groundY - this.h - 4;
            this.x += dir * 190 * dt;
            this.x = Math.max(a.x + 8, Math.min(a.x + a.w - this.w - 8, this.x));
            world.particles.dust(this.x + this.w * 0.5, a.groundY, '#e0b46e', 2);
          }
        } else if (this.pattern === 1) {
          fire(0.08, () => {
            for (let i = 0; i < 3; i++) {
              const sx = Math.max(a.x + 24, Math.min(a.x + a.w - 24, px + (i - 1) * 68));
              world.spawnBossHazard({ kind: 'geyser', element: 'sand', x: sx - 5, y: a.groundY - 36, w: 10, h: 36, life: 0.7 });
            }
            world.shake(3);
          });
        } else {
          fire(0.1, () => {
            for (let i = 0; i < 4; i++) {
              world.spawnBossProjectile(cx, cy, -80 - i * 18, -40 + i * 25,
                { kind: 'orb', color: '#f2d294', w: 5, h: 5, gravity: 60 });
            }
          });
        }
        break;
      }
      case 5: { // Guardián de las Espinas: anillo de espinas y enredaderas
        if (this.pattern === 0) {
          fire(0.1, () => {
            for (let i = 0; i < 8; i++) {
              if (i === 2) continue; // hueco para esquivar
              const ang = (i / 8) * Math.PI * 2;
              world.spawnBossProjectile(cx, cy, Math.cos(ang) * 92, Math.sin(ang) * 92,
                { kind: 'orb', color: '#ee6382', w: 5, h: 5 });
            }
          });
        } else if (this.pattern === 1) {
          fire(0.1, () => {
            for (let i = 0; i < 3; i++) {
              const sx = a.x + 45 + i * 105;
              world.spawnBossHazard({ kind: 'thorns', x: sx, y: a.groundY - 26, w: 14, h: 26, life: 0.8, falling: true });
            }
          });
        } else {
          fire(0.08, () => {
            const sx = Math.max(a.x + 20, px - 20);
            world.spawnBossHazard({ kind: 'thorns', x: sx, y: a.groundY - 8, w: 40, h: 8, life: 0.9 });
          });
          fire(0.45, () => {
            world.spawnBossProjectile(cx, cy - 6, (px - cx) * 1.6, 0,
              { kind: 'orb', color: '#78b36a', w: 6, h: 6 });
          });
        }
        break;
      }
      case 6: { // Gólem de la Corona: martillazo, engranajes, rayo
        if (this.pattern === 0) {
          fire(0.2, () => {
            world.spawnBossHazard({ kind: 'spikes', x: a.x + 10, y: a.groundY - 14, w: a.w - 20, h: 14, life: 0.35, shockwave: true });
            world.shake(6);
            world.sfx('explode');
          });
        } else if (this.pattern === 1) {
          fire(0.08, () => {
            for (let i = 0; i < 3; i++) {
              world.spawnBossProjectile(cx, cy - 8, (i - 1) * 62, 30,
                { kind: 'orb', color: '#e0c184', w: 7, h: 7, gravity: 55 });
            }
          });
          fire(0.45, () => {
            world.spawnBossProjectile(cx, cy, (px - cx) * 1.4, -35,
              { kind: 'orb', color: '#ffc65e', w: 7, h: 7, gravity: 100 });
          });
        } else {
          fire(0.12, () => {
            const ly = a.groundY - 14;
            world.spawnBossHazard({ kind: 'laser', x: a.x + 30, y: ly - 6, w: a.w - 60, h: 6, life: 1.1, active: true, color: '#ff7a4d' });
          });
        }
        break;
      }
      case 7: { // Pavo Real Prismático: abanico de luz y duplicados
        if (this.pattern === 0) {
          fire(0.1, () => {
            for (let i = 0; i < 5; i++) {
              const ang = Math.PI + (i - 2) * 0.24;
              world.spawnBossProjectile(cx, cy, Math.cos(ang) * 100, Math.sin(ang) * 100,
                { kind: 'orb', color: ['#7be0ff', '#ffa8d8', '#ffe58a'][i % 3], w: 5, h: 5 });
            }
          });
        } else if (this.pattern === 1) {
          fire(0.08, () => {
            world.spawnDecoys(this.id, [a.x + 55, a.x + a.w - 95], a.groundY - 44);
            world.particles.burst(cx, cy, '#ffffff', 12, 60, 0, true);
          });
        } else {
          const target = a.x + (px < cx ? 40 : a.w - 80);
          this.x += (target - this.x) * Math.min(1, dt * 5);
          this.y = a.groundY - 58 + Math.sin(t * 8) * 8;
          fire(0.3, () => {
            for (let i = -1; i <= 1; i++) {
              world.spawnBossProjectile(cx, cy, i * 75, 70, { kind: 'orb', color: '#c4a8ff', w: 5, h: 5 });
            }
          });
        }
        break;
      }
      case 8: { // Dragón Cartógrafo: reescribe el escenario y escupe tinta
        if (this.pattern === 0) {
          fire(0.06, () => world.rearrangeArenaPlatforms());
          fire(0.35, () => {
            for (let i = 0; i < 3; i++) {
              world.spawnBossProjectile(cx, cy, -90 - i * 20, -70 + i * 40,
                { kind: 'ink', color: '#2d2345', w: 7, h: 7, gravity: 85 });
            }
          });
        } else if (this.pattern === 1) {
          fire(0.08, () => {
            for (let i = 0; i < 4; i++) {
              world.spawnBossProjectile(cx, cy, -75 - i * 22, -50 + i * 28,
                { kind: 'ink', color: '#4b3a6b', w: 6, h: 6, gravity: 70 });
            }
          });
        } else {
          this.y = a.groundY - 70 + Math.sin(t * 9) * 10;
          fire(0.25, () => {
            for (let i = 0; i < 4; i++) {
              world.spawnBossProjectile(cx, cy, -60 - i * 18, -20 + i * 25,
                { kind: 'orb', color: '#f3e0b8', w: 5, h: 5 });
            }
          });
        }
        break;
      }
      case 9: { // Devorador de Constelaciones: absorbe estrellas y baja gravedad
        if (this.pattern === 0) {
          fire(0.05, () => {
            world.setGravityScale(0.55, 3.2);
            world.absorbPlayerProjectiles(cx, cy);
            world.particles.burst(cx, cy, '#ffe58a', 10, 50, 0, true);
          });
          fire(0.35, () => {
            for (let i = -1; i <= 1; i++) {
              world.spawnBossProjectile(cx, cy, i * 80, -45, { kind: 'orb', color: '#7c6ad6', w: 7, h: 7 });
            }
          });
        } else if (this.pattern === 1) {
          fire(0.08, () => {
            for (let i = 0; i < 6; i++) {
              const ang = (i / 6) * Math.PI * 2 + t;
              world.spawnBossProjectile(cx, cy, Math.cos(ang) * 90, Math.sin(ang) * 90,
                { kind: 'orb', color: '#c98be0', w: 5, h: 5 });
            }
          });
        } else {
          const target = a.x + (px < cx ? 45 : a.w - 85);
          this.x += (target - this.x) * Math.min(1, dt * 4.5);
          this.y = a.groundY - 62;
          fire(0.35, () => {
            world.spawnBossProjectile(cx, cy, (px - cx) * 1.5, (py - cy) * 1.2,
              { kind: 'orb', color: '#120d2b', w: 9, h: 9 });
          });
        }
        break;
      }
      case 10: { // Sombra del Vacío: tres fases
        if (this.hp <= this.maxHp * 0.35) this.phase = 2;
        else if (this.hp <= this.maxHp * 0.68) this.phase = 1;
        if (this.pattern === 0) {
          fire(0.08, () => {
            for (let i = 0; i < 4 + this.phase; i++) {
              world.spawnBossProjectile(a.x + a.w - 20, a.groundY - 20 - i * 16,
                -95 - this.phase * 20, 0, { kind: 'orb', color: '#7c6ad6', w: 6, h: 6 });
            }
            world.shake(3 + this.phase);
          });
        } else if (this.pattern === 1) {
          fire(0.06, () => {
            for (let i = 0; i < 3 + this.phase; i++) {
              const mx = a.x + 30 + ((i * 83 + this.anim * 13) % (a.w - 60));
              world.spawnBossProjectile(mx, a.groundY - 190, 0, 175,
                { kind: 'meteor', color: '#ff5478', gravity: 20, w: 8, h: 8, warnX: mx });
            }
            if (this.phase >= 1) world.setGravityScale(0.7, 2.4);
          });
        } else {
          fire(0.1, () => {
            world.setDarkness(0.45 + this.phase * 0.1, 2.4);
            for (let i = 0; i < 6 + this.phase * 2; i++) {
              const ang = (i / (6 + this.phase * 2)) * Math.PI * 2;
              world.spawnBossProjectile(cx, cy, Math.cos(ang) * 95, Math.sin(ang) * 95,
                { kind: 'orb', color: i % 2 ? '#ff5478' : '#ffe58a', w: 5, h: 5 });
            }
          });
        }
        break;
      }
      default:
        break;
    }

    // Contacto físico con el jefe
    if (!this.hidden && rectsOverlap(world.player, this)) {
      world.player.hurt(this.contactDamage, this.x + this.w * 0.5, world);
    }
  }

  takeDamage(amount, world) {
    if (!this.isVulnerable) {
      world.sfx('shield');
      world.particles.burst(this.x + this.w * 0.5, this.y + this.h * 0.5, '#a8f0ff', 4, 40, 0, true);
      return false;
    }
    this.hp = Math.max(0, this.hp - amount);
    this.hitFlash = 0.18;
    world.particles.burst(this.x + this.w * 0.5, this.y + this.h * 0.5, this.color, 10, 70, 60, true);
    world.shake(2);
    if (this.hp <= 0) {
      this.defeated = true;
      this.state = 'defeated';
      this.timer = 2.2;
      world.onBossDefeated(this);
    } else {
      world.sfx('hit');
      this.state = 'hurt';
      this.timer = 0.16;
    }
    return true;
  }

  draw(ctx, cam, time) {
    if (this.hidden) {
      // Solo un temblor de arena delata dónde está enterrada la serpiente
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = '#e0b46e';
      ctx.fillRect(Math.round(this.x - cam.x), Math.round(this.arena.groundY - cam.y - 2), this.w, 2);
      ctx.globalAlpha = 1;
      return;
    }
    const frame = Math.floor(this.anim) % 4;
    const state = this.state === 'attack' ? 'attack' : this.hitFlash > 0 ? 'hurt' : 'idle';
    const sprite = getBossFrame(this.id, this.defeated ? 'defeat' : state, frame, this.facing, this.phase);
    const dx = Math.round(this.x - cam.x - (BOSS_SIZE.w - this.w) * 0.5);
    const dy = Math.round(this.y - cam.y - (BOSS_SIZE.h - this.h) * 0.5 + Math.sin(time * 2.5) * 1);
    ctx.drawImage(sprite, dx, dy);

    // Indicador de vulnerabilidad / escudo
    if (this.active && !this.defeated && this.id === 10 && this.phase === 2) {
      if (this.state === 'recover') {
        ctx.globalAlpha = 0.5 + 0.4 * Math.sin(time * 12);
        ctx.fillStyle = '#ffe58a';
        ctx.fillRect(dx + 24, dy + 28, 8, 8);
        ctx.globalAlpha = 1;
      }
    }
  }
}
