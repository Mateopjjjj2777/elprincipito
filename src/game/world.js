import { PHYSICS } from '../core/config.js';
import { rectsOverlap, isPlatformOneWay } from '../core/physics.js';
import { Player } from './player.js';
import { FoxCompanion } from './fox.js';
import { Enemy, Projectile } from './entities.js';
import { Boss } from './bosses.js';
import { buildLevel } from './levels.js';
import { getPalette } from '../art/palette.js';
import { getBossFrame } from '../art/bossSprites.js';
import {
  drawPlatform, drawCollectibleStar, drawHazard, drawCheckpoint, drawPortal, drawDecor,
} from '../art/tiles.js';
import { play } from '../audio/sfx.js';

export class World {
  constructor(levelId, services) {
    this.services = services; // { audio, input, camera, particles, background, events }
    this.level = buildLevel({ ...services.getLevel(levelId) });
    this.def = this.level.def;
    this.palette = getPalette(levelId);
    this.camera = services.camera;
    this.particles = services.particles;
    this.background = services.background;
    this.input = services.input;
    this.player = new Player();
    this.player.reset(this.level.spawn.x, this.level.spawn.y);
    this.player._keptStars = 0;

    this.platforms = this.level.platforms;

    this.fox = new FoxCompanion();
    this.fox.reset(this.level.spawn.x - 18, this.level.spawn.y);
    this.fox.spawnNear(this.player, this);
    this.basePlatforms = this.platforms.slice();
    this.hazards = this.level.hazards;
    this.stars = this.level.stars;
    this.checkpoints = this.level.checkpoints;
    this.decor = this.level.decor;
    this.enemies = this.level.enemies.map(e => new Enemy(e.type, e.x, e.y, e.minX, e.maxX));
    this.projectiles = [];
    this.decoys = [];
    this.tempHazards = [];
    this.darkZones = this.level.darkZones;
    this.gravityZones = this.level.gravityZones;
    this.windZones = this.level.windZones;
    this.waterZones = this.level.waterZones || [];
    this.bounds = this.level.bounds;
    this.deathY = this.level.deathY;
    this.arena = this.level.bossArena;

    this.boss = null;
    this.state = 'playing'; // playing | bossIntro | boss | bossVictory | levelComplete
    this.stateTimer = 0;
    this.time = 0;
    this.darkness = 0;
    this.darknessTimer = 0;
    this.gravityOverride = 0;
    this.gravityTimer = 0;
    this.telegraph = null;
    this.portal = { x: this.arena.x + this.arena.w - 48, y: this.arena.groundY - 50, w: 24, h: 48, active: false };
    this.portalOpened = false;
    this.meteorTimer = 2.2;
    this.barrier = null;
    this.stepSfxTimer = 0;

    this.camera.setBounds(this.bounds);
    this.camera.snapTo(this.player);
    this.background.reset();
    this.particles.clear();
    this.services.events.onLevelStart?.(this.def);
  }

  sfx(name) { play(this.services.audio, name); }
  shake(n) { this.camera.addShake(n); }

  start() {
    this.sfx('portal');
    this.services.events.onMusic?.(this.def.id);
  }

  // --- Consultas usadas por f├â┬¡sicas y jefe ---
  getGravityScale() {
    if (this.gravityTimer > 0) return this.gravityOverride;
    for (const z of this.gravityZones) {
      if (rectsOverlap(this.player, z)) return z.scale;
    }
    return 1;
  }

  getWind(body) {
    let f = 0;
    for (const z of this.windZones) {
      if (rectsOverlap(body, z)) f += z.force;
    }
    return f;
  }

  getQuicksand(body) {
    for (const h of this.hazards) {
      if (h.kind === 'quicksand' && rectsOverlap(body, h)) return h;
    }
    return null;
  }

  hasGroundAhead(enemy, dir) {
    const probe = {
      x: dir > 0 ? enemy.x + enemy.w + 2 : enemy.x - 6,
      y: enemy.y + enemy.h + 2,
      w: 4, h: 8,
    };
    return this.platforms.some(p => p.active !== false && !isPlatformOneWay(p) && rectsOverlap(probe, p));
  }

  playerStompVelocity() { return PHYSICS.stompBounce; }

  // --- Callbacks de eventos ---
  onPlayerJump() { this.sfx('jump'); this.particles.dust(this.player.x + 6, this.player.y + this.player.h, '#e8d8b0', 3); }
  onPlayerLand(p) { this.sfx('land'); this.particles.dust(p.x + 6, p.y + p.h, this.palette.platHi, 3); }
  onPlayerStep() { this.sfx('step'); }
  onPlayerHurt() {
    this.sfx('hurt');
    this.shake(5);
    this.particles.burst(this.player.x + 6, this.player.y + 10, '#ee5f73', 10, 60, 90);
  }
  onPlayerDeath() {
    this.sfx('death');
    this.services.events.onPlayerDeath?.(this);
  }
  onEnemyHit(e) {
    this.sfx('hit');
    this.particles.burst(e.x + e.w / 2, e.y + e.h / 2, e.hi, 5, 45, 60);
  }
  onEnemyDefeated(e) {
    this.sfx('enemyDefeat');
    this.player.score += 50;
    this.particles.burst(e.x + e.w / 2, e.y + e.h / 2, e.color, 12, 75, 80, true);
  }
  onBossReady() {
    this.boss.active = true;
    this.state = 'boss';
    this.services.events.onBossStart?.(this.boss);
  }
  onBossDefeated(boss) {
    this.sfx('bossDefeat');
    this.player.score += 1000 + this.player.hearts * 50;
    this.player.celebrating = true;
    this.state = 'bossVictory';
    this.stateTimer = 2.3;
    this.portalOpened = false;
    // Cerrar el combate: retirar barrera y efectos para que el camino al portal quede libre
    this.removeBarrier();
    this.tempHazards.length = 0;
    this.projectiles.length = 0;
    this.decoys.length = 0;
    this.darkness = 0;
    this.darknessTimer = 0;
    this.gravityOverride = 0;
    this.gravityTimer = 0;
    this.telegraph = null;
    this.resetArenaPlatforms();
    for (let i = 0; i < 5; i++) {
      this.particles.burst(boss.x + boss.w * 0.5, boss.y + boss.h * 0.5, this.palette.glow, 18, 100, 40, true);
    }
    this.shake(8);
    this.services.events.onBossDefeated?.(boss);
  }

  // --- Generaci├â┬│n de proyectiles ---
  spawnPlayerProjectile(p) {
    if (this.projectiles.filter(pr => pr.owner === 'player' && pr.alive).length >= PHYSICS.maxProjectiles) return;
    this.sfx('shoot');
    this.projectiles.push(new Projectile(
      p.x + (p.facing > 0 ? p.w : -4), p.y + 5,
      p.facing * PHYSICS.projectileSpeed, 0, 'player', 'star',
      { life: PHYSICS.projectileLife, w: 6, h: 6 },
    ));
    this.particles.sparkle(p.x + p.w * 0.5 + p.facing * 10, p.y + 7);
    // El zorro acompaña el ataque del Principito (con enfriamiento propio)
    this.fox?.commandAttack(this);
  }

  spawnEnemyProjectile(e) {
    const dir = this.player.x < e.x ? -1 : 1;
    this.projectiles.push(new Projectile(
      e.x + e.w / 2, e.y + e.h / 2, dir * 95, -25,
      'boss', 'orb', { gravity: 50, color: '#ff5478', w: 5, h: 5, life: 2.6 },
    ));
  }

  spawnBossProjectile(x, y, vx, vy, opts = {}) {
    this.projectiles.push(new Projectile(x, y, vx, vy, 'boss', opts.kind || 'orb', opts));
  }

  spawnBossHazard(h) {
    this.tempHazards.push({ ...h, maxLife: h.life });
  }

  setGravityScale(scale, duration) {
    this.gravityOverride = scale;
    this.gravityTimer = duration;
  }

  setDarkness(amount, duration) {
    this.darkness = Math.max(this.darkness, amount);
    this.darknessTimer = Math.max(this.darknessTimer, duration);
  }

  hasDecoys() { return this.decoys.some(d => d.alive); }

  spawnDecoys(bossId, xs, y) {
    for (const x of xs) {
      this.decoys.push({
        x, y, w: 38, h: 36, hp: 1, alive: true, id: bossId, anim: 0, hitFlash: 0,
      });
    }
  }

  absorbPlayerProjectiles(cx, cy) {
    for (const pr of this.projectiles) {
      if (pr.owner === 'player' && pr.alive && Math.hypot(pr.x - cx, pr.y - cy) < 130) {
        pr.alive = false;
        this.particles.sparkle(pr.x, pr.y, '#ffe58a');
      }
    }
  }

  rearrangeArenaPlatforms() {
    const aps = this.platforms.filter(p => p.kind === 'oneway' && p.x >= this.arena.x);
    aps.forEach((p, i) => {
      p.baseY = p.y;
      p.y = p.y + (i === 0 ? 18 : -18);
      p.rearranged = true;
    });
    this.sfx('portal');
  }

  resetArenaPlatforms() {
    for (const p of this.platforms) {
      if (p.rearranged) {
        p.y = p.baseY;
        p.rearranged = false;
      }
    }
  }

  respawnFromCheckpoint() {
    const player = this.player;
    player._keptStars = player.stars;
    player.respawn();
    if (this.boss && this.state !== 'playing') {
      // Reiniciar combate desde la entrada de la arena
      player.setCheckpoint(this.arena.x + 30, this.arena.groundY - 24);
      player.respawn();
      this.boss = null;
      this.arena.entered = false;
      this.removeBarrier();
      this.state = 'playing';
      this.tempHazards.length = 0;
      this.projectiles.length = 0;
      this.decoys.length = 0;
      this.services.events.onBossEnd?.();
    }
    this.fox?.spawnNear(player, this);
    this.camera.snapTo(player);
    this.services.events.onRespawn?.();
  }

  removeBarrier() {
    if (this.barrier) {
      const idx = this.platforms.indexOf(this.barrier);
      if (idx >= 0) this.platforms.splice(idx, 1);
      this.barrier = null;
    }
  }

  startBossFight() {
    this.arena.entered = true;
    this.boss = new Boss(this.def.boss, this.arena, this);
    this.state = 'bossIntro';
    this.stateTimer = 2.1;
    this.barrier = { x: this.arena.barrierX, y: -160, w: 8, h: 440, kind: 'solid', active: true };
    this.platforms.push(this.barrier);
    this.camera.bossIntro(this.arena.x + this.arena.w * 0.62, this.arena.groundY - 50, 1.6);
    this.sfx('bossStart');
    this.services.events.onBossIntro?.(this.boss);
  }

  // --- Actualizaci├â┬│n principal ---
  update(dt) {
    this.time += dt;
    this.background.update(dt, this.camera.w, this.camera.h);
    this.particles.update(dt);
    this.camera.introTimer = Math.max(0, this.camera.introTimer - dt);

    if (this.darknessTimer > 0) {
      this.darknessTimer -= dt;
      if (this.darknessTimer <= 0) this.darkness = 0;
    }
    if (this.gravityTimer > 0) {
      this.gravityTimer -= dt;
      if (this.gravityTimer <= 0) this.gravityOverride = 0;
    }

    this.updatePlatforms(dt);
    this.updateHazards(dt);
    this.updateTemporary(dt);

    if (this.state === 'bossVictory') {
      this.stateTimer -= dt;
      this.player.update(dt, this.input, this);
      this.fox?.update(dt, this);
      if (this.stateTimer <= 0 && !this.portalOpened) {
        this.portalOpened = true;
        // Devolver el control al jugador y abrir el portal de salida
        this.player.celebrating = false;
        this.state = 'playing';
        this.portal.active = true;
        this.sfx('portal');
        this.services.events.onPortalOpen?.();
        this.services.events.onBossEnd?.();
      }
    } else if (this.state !== 'levelComplete') {
      this.player.update(dt, this.input, this);
      this.fox?.update(dt, this);
    }

    // Ca├â┬¡da al vac├â┬¡o
    if (this.player.y > this.deathY && !this.player.dead) {
      this.player.hearts = 0;
      this.player.dead = true;
      this.onPlayerDeath();
    }

    // Estrellas coleccionables
    const p = this.player;
    for (const s of this.stars) {
      if (s.taken) continue;
      if (Math.abs(s.x - (p.x + p.w * 0.5)) < 11 && Math.abs(s.y - (p.y + p.h * 0.5)) < 13) {
        s.taken = true;
        p.stars++;
        p.score += 100;
        this.sfx('star');
        this.particles.burst(s.x, s.y, '#ffe58a', 9, 55, -10, true);
      }
    }

    // Checkpoints
    for (const c of this.checkpoints) {
      if (!c.active && Math.abs(c.x + 4 - (p.x + p.w * 0.5)) < 15 && Math.abs(c.y - (p.y + p.h)) < 26) {
        c.active = true;
        p.setCheckpoint(c.x, c.y - p.h - 2);
        this.sfx('checkpoint');
        this.particles.burst(c.x + 4, c.y - 26, '#ffe58a', 14, 60, -10, true);
        this.services.events.onCheckpoint?.();
      }
    }

    // Enemigos
    for (const e of this.enemies) e.update(dt, this);

    // Proyectiles
    this.updateProjectiles(dt);

    // Jefe
    if (this.state === 'bossIntro') {
      this.stateTimer -= dt;
      this.boss.update(dt, this);
      if (this.stateTimer <= 0) {
        this.camera.introTimer = 0;
        this.boss.state = 'idle';
        this.boss.timer = 0.5;
        this.onBossReady();
      }
    } else if (this.state === 'boss' || this.state === 'bossVictory') {
      this.boss.update(dt, this);
      for (const d of this.decoys) {
        if (!d.alive) continue;
        d.anim += dt * 5;
        if (rectsOverlap(p, d)) {
          p.hurt(1, d.x + d.w * 0.5, this);
        }
      }
    } else if (!this.arena.entered && p.x + p.w > this.arena.triggerX) {
      this.startBossFight();
    }

    // Lluvia de meteoritos ambiental en niveles 2 y 10
    if (this.level.meteorRain && (this.state === 'playing' || this.state === 'boss')) {
      this.meteorTimer -= dt;
      if (this.meteorTimer <= 0) {
        this.meteorTimer = this.state === 'boss' ? 1.8 : 2.6;
        const mx = p.x + (Math.random() - 0.35) * 180;
        this.spawnBossProjectile(mx, p.y - 170, 0, 130 + Math.random() * 35,
          { kind: 'meteor', color: '#ff9c5b', gravity: 15, w: 7, h: 7, life: 2.2, warnX: mx });
      }
    }

    // Portal de salida
    if (this.portal.active && !p.dead &&
        rectsOverlap(p, { x: this.portal.x - 4, y: this.portal.y, w: this.portal.w + 8, h: this.portal.h })) {
      this.state = 'levelComplete';
      p.celebrating = false;
      this.sfx('levelComplete');
      this.services.events.onLevelComplete?.(this);
    }

    this.camera.update(p, dt, p.facing, this.boss);
  }

  updatePlatforms(dt) {
    const t = this.time;
    for (const plat of this.platforms) {
      plat.prevX = plat.x;
      plat.prevY = plat.y;
      if (plat.kind === 'moving') {
        plat.x = plat.baseX + Math.sin(t * plat.speed + plat.phase) * plat.rangeX;
      } else if (plat.kind === 'elevator') {
        plat.y = plat.baseY + Math.sin(t * plat.speed + plat.phase) * plat.rangeY;
      } else if (plat.kind === 'paper') {
        plat.x = plat.baseX + Math.sin(t * 0.7 + plat.phase) * 6;
      } else if (plat.kind === 'disappear') {
        const cy = (t * 0.75 + plat.phase) % 3.2;
        plat.active = cy < 2.25;
        plat.blink = cy > 1.85 ? (cy - 1.85) / 0.4 : 1;
      } else if (plat.kind === 'light' || plat.kind === 'reflection') {
        const cy = (t * 0.65 + plat.phase) % 3.0;
        plat.active = cy < 2.1;
      } else if (plat.kind === 'crumble') {
        if (plat.crumbling) {
          plat.shake += dt;
          if (plat.shake > 0.55) {
            plat.active = false;
            plat.respawnTimer = 2.6;
            plat.crumbling = false;
            plat.shake = 0;
          }
        } else if (!plat.active && plat.respawnTimer > 0) {
          plat.respawnTimer -= dt;
          if (plat.respawnTimer <= 0) plat.active = true;
        }
        if (plat.active && this.player.onGround && this.player.ground === plat &&
            Math.abs(this.player.x + this.player.w * 0.5 - (plat.x + plat.w * 0.5)) < plat.w) {
          plat.crumbling = true;
        }
      }
      // Arrastre del jugador sobre plataformas m├â┬│viles
      if (plat.active && this.player.ground === plat) {
        this.player.x += plat.x - plat.prevX;
        this.player.y += plat.y - plat.prevY;
      }

      // Arrastre del zorro sobre plataformas móviles/elevadores
      if (plat.active && this.fox && this.fox.ground === plat) {
        this.fox.x += plat.x - plat.prevX;
        this.fox.y += plat.y - plat.prevY;
      }
    }
  }

  updateHazards(dt) {
    const t = this.time;
    for (const h of this.hazards) {
      if (h.kind === 'geyser') {
        h.active = ((t + h.phase) % h.cycle) < h.cycle * 0.42;
      } else if (h.closing) {
        h.active = ((t + h.phase) % 2.4) < 1.4;
      } else if (h.kind === 'laser') {
        h.active = ((t + h.phase) % h.cycle) < h.cycle * 0.45;
      } else if (h.kind === 'explodingStar') {
        h.exploding = ((t + h.phase) % h.cycle) > h.cycle * 0.72;
      } else if (h.kind === 'crusher') {
        h.offset = Math.max(0, Math.sin(t * h.speed + h.phase)) * 26;
      }
      if (!h.active && h.kind === 'geyser' && h.active !== undefined) continue;
      const box = this.hazardBox(h);
      if (box && !this.player.dead && rectsOverlap(this.player, box)) {
        this.player.hurt(1, box.x + box.w * 0.5, this);
      }
    }
  }

  hazardBox(h) {
    if (h.kind === 'quicksand' || h.kind === 'wind') return null;
    if (h.kind === 'geyser' && !h.active) return null;
    if (h.closing && !h.active) return null;
    if (h.kind === 'laser' && !h.active) return null;
    if (h.kind === 'gear') {
      const cx = h.x + h.w * 0.5, cy = h.y + h.h * 0.5;
      const p = this.player;
      const px = p.x + p.w * 0.5, py = p.y + p.h * 0.5;
      return Math.hypot(px - cx, py - cy) < h.w * 0.55
        ? { x: cx - 5, y: cy - 5, w: 10, h: 10 } : null;
    }
    if (h.kind === 'explodingStar') {
      return h.exploding ? { x: h.x - 5, y: h.y - 5, w: h.w + 10, h: h.h + 10 } : null;
    }
    if (h.kind === 'crusher') return { x: h.x, y: h.y + h.offset, w: h.w, h: h.h };
    if (h.shockwave) return { x: h.x, y: h.y, w: h.w, h: h.h * 0.55 };
    return { x: h.x + 1, y: h.y + 2, w: Math.max(2, h.w - 2), h: Math.max(2, h.h - 2) };
  }

  updateTemporary(dt) {
    for (let i = this.tempHazards.length - 1; i >= 0; i--) {
      const h = this.tempHazards[i];
      h.life -= dt;
      if (h.life <= 0) { this.tempHazards.splice(i, 1); continue; }
      if (h.rising) {
        const prog = 1 - h.life / h.maxLife;
        h.y = h.baseY ?? (h.baseY = h.y + h.h);
        h.drawY = h.baseY - h.h * Math.min(1, prog * 3);
      }
      const box = this.hazardBox(h);
      if (box && !this.player.dead && rectsOverlap(this.player, box)) {
        this.player.hurt(1, box.x + box.w * 0.5, this);
      }
    }
  }

  updateProjectiles(dt) {
    const p = this.player;
    for (const pr of this.projectiles) {
      if (!pr.alive) continue;
      pr.update(dt, this);
      if (!pr.alive) continue;

      if (pr.owner === 'player') {
        this.particles.sparkle(pr.x + 2, pr.y + 2, '#ffe58a');
        // Enemigos
        for (const e of this.enemies) {
          if (e.alive && rectsOverlap(pr, e)) {
            pr.alive = false;
            e.takeDamage(pr.damage, this);
            break;
          }
        }
        if (!pr.alive) continue;
        // Decoy del Pavo Real
        for (const d of this.decoys) {
          if (d.alive && rectsOverlap(pr, d)) {
            pr.alive = false;
            d.alive = false;
            this.sfx('enemyDefeat');
            this.particles.burst(d.x + d.w / 2, d.y + d.h / 2, '#a8f0ff', 12, 70, 40, true);
            break;
          }
        }
        if (!pr.alive) continue;
        // Jefe
        if (this.boss && this.boss.active && !this.boss.defeated && rectsOverlap(pr, this.boss)) {
          pr.alive = false;
          this.boss.takeDamage(pr.damage, this);
        }
      } else {
        if (!p.dead && rectsOverlap(pr, p)) {
          pr.alive = false;
          p.hurt(1, pr.x + pr.w * 0.5, this);
          this.particles.burst(pr.x, pr.y, pr.color, 6, 50, 60);
        } else {
          // Impacto contra suelo o plataformas s├â┬│lidas
          for (const plat of this.platforms) {
            if (plat.active === false || isPlatformOneWay(plat)) continue;
            if (rectsOverlap(pr, plat)) {
              pr.alive = false;
              this.particles.burst(pr.x, pr.y, pr.color, 5, 40, 50);
              break;
            }
          }
        }
      }
    }
    if (this.projectiles.length > 60) this.projectiles = this.projectiles.filter(pr => pr.alive);
    this.decoys = this.decoys.filter(d => d.alive);
  }

  // --- Renderizado ---
  draw(ctx) {
    const cam = this.camera;
    const pal = this.palette;
    this.background.draw(ctx, cam, pal, this.id, cam.w, cam.h);

    // Indicador de aviso de ataque del jefe
    if (this.telegraph && this.telegraph.timer > 0) {
      const tx = Math.round(this.telegraph.x - cam.x);
      const ty = Math.round(this.telegraph.y - cam.y);
      if (tx > -30 && tx < cam.w + 30) {
        ctx.globalAlpha = 0.35 + 0.35 * Math.sin(this.time * 22);
        ctx.fillStyle = pal.hazard;
        ctx.fillRect(tx - 9, ty - 3, 18, 3);
        ctx.fillRect(tx - 2, ty - 12, 4, 10);
        ctx.globalAlpha = 1;
      }
    }
    // Avisos de meteoritos
    for (const pr of this.projectiles) {
      if (pr.alive && pr.kind === 'meteor' && pr.warnX !== undefined && pr.y < this.arena?.groundY - 40) {
        const wx = Math.round(pr.warnX - cam.x);
        if (wx > 0 && wx < cam.w) {
          ctx.globalAlpha = 0.5;
          ctx.fillStyle = '#ff9c5b';
          ctx.fillRect(wx, Math.round(this.arena.groundY - cam.y - 3), 6, 3);
          ctx.globalAlpha = 1;
        }
      }
    }

    // Agua de cuevas/r├¡os subterr├íneos
    for (const wz of this.waterZones) {
      const wx = Math.round(wz.x - cam.x);
      const wy = Math.round(wz.y - cam.y);
      if (wx + wz.w < -10 || wx > cam.w + 10) continue;
      ctx.globalAlpha = wz.deep ? 0.55 : 0.38;
      ctx.fillStyle = '#3a86c8';
      ctx.fillRect(wx, wy, wz.w, wz.h);
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = '#8fd6ff';
      for (let i = 0; i < wz.w; i += 10) {
        const ry = wy + 2 + Math.round(Math.sin(this.time * 2.2 + i * 0.4 + wz.x * 0.1) * 1.5);
        ctx.fillRect(wx + i, ry, 6, 1);
      }
      ctx.globalAlpha = 1;
    }

    for (const d of this.decor) drawDecor(ctx, d, pal, cam, this.time);
    for (const plat of this.platforms) {
      const y = Math.round(plat.y - cam.y);
      if (plat.kind !== 'ground' && y > cam.h + 30) continue;
      drawPlatform(ctx, plat, pal, cam, this.time);
    }
    for (const h of this.hazards) drawHazard(ctx, h, pal, cam, this.time);
    for (const h of this.tempHazards) {
      const dh = h.rising ? { ...h, y: h.drawY ?? h.y } : h;
      drawHazard(ctx, dh, pal, cam, this.time);
    }
    for (const s of this.stars) drawCollectibleStar(ctx, s, pal, cam, this.time);
    for (const c of this.checkpoints) drawCheckpoint(ctx, c, pal, cam, this.time);
    drawPortal(ctx, this.portal, pal, cam, this.time);

    for (const e of this.enemies) e.draw(ctx, cam);
    for (const d of this.decoys) {
      ctx.globalAlpha = 0.72 + 0.22 * Math.sin(d.anim);
      const spr = getBossFrame(d.id, 'idle', Math.floor(d.anim) % 4, 1, 0);
      ctx.drawImage(spr, Math.round(d.x - cam.x - 9), Math.round(d.y - cam.y - 6));
      ctx.globalAlpha = 1;
    }
    if (this.boss) {
      this.boss.draw(ctx, cam, this.time);
      if (this.boss.active && !this.boss.defeated) {
        const bx = this.boss.x + this.boss.w * 0.5 - cam.x;
        if (bx < 10 || bx > cam.w - 10) {
          const right = bx > cam.w - 10;
          const ex = right ? cam.w - 12 : 10;
          const ey = Math.max(52, Math.min(cam.h - 86, this.boss.y - cam.y + 16));
          ctx.globalAlpha = 0.65 + 0.35 * Math.sin(this.time * 8);
          ctx.fillStyle = '#ff9eb0';
          ctx.fillRect(ex, ey - 5, 3, 11);
          ctx.fillRect(ex + (right ? 3 : -3), ey - 3, 2, 7);
          ctx.fillStyle = '#ffe58a';
          ctx.fillRect(ex + (right ? -1 : 5), ey - 1, 2, 2);
          ctx.globalAlpha = 1;
        }
      }
    }
    for (const pr of this.projectiles) pr.draw(ctx, cam, this.time);
    this.fox?.draw(ctx, cam);
    this.player.draw(ctx, cam, this.time);
    this.particles.draw(ctx, cam);

    // Oscuridad de zonas del farolero / eclipse
    let dark = this.darkness;
    if (dark <= 0 && this.darkZones.length) {
      for (const z of this.darkZones) {
        if (rectsOverlap({ x: cam.x, y: cam.y, w: cam.w, h: cam.h }, z)) dark = 0.45;
      }
    }
    if (dark > 0) {
      // Oscuridad con halo de luz alrededor del Principito: se superpone sin
      // borrar la capa de estrellas decorativas del fondo.
      const hx = this.player.x - cam.x + 6;
      const hy = this.player.y - cam.y + 10;
      const g = ctx.createRadialGradient(hx, hy, 6, hx, hy, 78);
      g.addColorStop(0, 'rgba(5,6,20,0)');
      g.addColorStop(0.55, `rgba(5,6,20,${dark * 0.3})`);
      g.addColorStop(1, `rgba(5,6,20,${dark})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, cam.w, cam.h);
    }
    this.background.drawFog(ctx, pal, cam.w, cam.h);
  }
}
