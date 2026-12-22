import { PHYSICS, HERO } from '../core/config.js';
import { moveAndCollide } from '../core/physics.js';
import { getHeroFrame, HERO_FRAME_COUNT } from '../art/heroSprites.js';

export class Player {
  constructor() {
    this.w = HERO.w;
    this.h = HERO.h;
    this.reset(0, 0);
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.onGround = true;
    this.coyote = PHYSICS.coyoteTime;
    this.jumpBuffer = 0;
    this.attackCooldown = 0;
    this.attackTimer = 0;
    this.hurtTimer = 0;
    this.invuln = 0;
    this.spawnGrace = 0.8;
    this.hearts = PHYSICS.maxHearts;
    this.stars = 0;
    this.score = 0;
    this.dead = false;
    this.pose = 'idle';
    this.anim = 0;
    this.stepTimer = 0;
    this.spawnX = x;
    this.spawnY = y;
    this.celebrating = false;
    this.gravityScale = 1;
  }

  setCheckpoint(x, y) {
    this.spawnX = x;
    this.spawnY = y;
  }

  respawn() {
    this.reset(this.spawnX, this.spawnY);
    this.stars = this._keptStars || 0;
  }

  hurt(amount, sourceX, world) {
    if (this.invuln > 0 || this.spawnGrace > 0 || this.dead || this.celebrating) return false;
    this.hearts = Math.max(0, this.hearts - amount);
    this.invuln = PHYSICS.invulnTime;
    this.hurtTimer = 0.36;
    const dir = this.x + this.w * 0.5 < sourceX ? -1 : 1;
    this.vx = dir * PHYSICS.knockbackX;
    this.vy = PHYSICS.knockbackY;
    this.onGround = false;
    this.pose = 'hurt';
    world?.onPlayerHurt?.();
    if (this.hearts <= 0) {
      this.dead = true;
      this.pose = 'defeat';
      world?.onPlayerDeath?.();
    }
    return true;
  }

  update(dt, input, world) {
    if (this.dead) {
      this.anim += dt;
      return;
    }
    if (this.celebrating) {
      this.vx *= Math.max(0, 1 - 8 * dt);
      this.vy += PHYSICS.gravity * dt;
      const hit = moveAndCollide(this, world.platforms, dt);
      this.onGround = hit.onGround;
      this.pose = 'victory';
      this.anim += dt * 6;
      return;
    }

    this.spawnGrace = Math.max(0, this.spawnGrace - dt);
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.attackTimer = Math.max(0, this.attackTimer - dt);
    this.hurtTimer = Math.max(0, this.hurtTimer - dt);
    this.invuln = Math.max(0, this.invuln - dt);
    this.coyote = this.onGround ? PHYSICS.coyoteTime : Math.max(0, this.coyote - dt);
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    if (input.consumeJump()) this.jumpBuffer = PHYSICS.jumpBuffer;

    const move = input.moveX;
    this.gravityScale = world.getGravityScale?.(this) ?? 1;

    if (this.hurtTimer > 0) {
      // Pequeño control reducido durante el retroceso
      this.vx += move * PHYSICS.airAccel * 0.5 * dt;
      this.vx *= Math.max(0, 1 - 2 * dt);
    } else {
      const accel = this.onGround ? PHYSICS.runAccel : PHYSICS.airAccel;
      if (move !== 0) {
        this.vx += move * accel * dt;
        this.vx = Math.max(-PHYSICS.runSpeed, Math.min(PHYSICS.runSpeed, this.vx));
        this.facing = move;
      } else {
        const dec = this.onGround ? PHYSICS.runFriction : PHYSICS.runFriction * 0.22;
        if (Math.abs(this.vx) <= dec * dt) this.vx = 0;
        else this.vx -= Math.sign(this.vx) * dec * dt;
      }
    }

    // Salto con coyote time y buffer
    if (this.jumpBuffer > 0 && this.coyote > 0 && this.hurtTimer <= 0) {
      this.vy = PHYSICS.jumpVel * (this.gravityScale < 0.8 ? 0.9 : 1);
      this.onGround = false;
      this.coyote = 0;
      this.jumpBuffer = 0;
      world.onPlayerJump?.();
    }
    // Altura de salto variable
    if (!input.jumpHeld && this.vy < 0) {
      this.vy *= Math.pow(PHYSICS.jumpCut, dt * 12);
    }

    // Ataque: lanzar estrella mágica
    if (input.consumeAttack() && this.attackCooldown <= 0 && this.hurtTimer <= 0) {
      this.attackTimer = PHYSICS.attackDuration;
      this.attackCooldown = PHYSICS.attackCooldown;
      world.spawnPlayerProjectile(this);
    }

    // Viento y zonas de gravedad variable
    const wind = world.getWind?.(this) ?? 0;
    this.vx += wind * dt;
    const grav = PHYSICS.gravity * this.gravityScale;
    this.vy = Math.min(PHYSICS.maxFall * Math.max(0.6, Math.abs(this.gravityScale)), this.vy + grav * dt);

    const wasGround = this.onGround;
    const hit = moveAndCollide(this, world.platforms, dt);
    this.onGround = hit.onGround;
    this.ground = hit.ground;
    if (this.onGround && !wasGround) world.onPlayerLand?.(this);
    if (hit.hitCeiling) this.vy = Math.max(0, this.vy);

    // Quicksand: ralentiza y hunde ligeramente
    const sand = world.getQuicksand?.(this);
    if (sand) {
      this.vx *= Math.max(0, 1 - 3.2 * dt);
      this.y = Math.min(this.y, sand.y - this.h + 5);
      this.onGround = true;
    }

    // Animación
    if (this.hurtTimer > 0) this.pose = 'hurt';
    else if (this.attackTimer > 0) this.pose = 'attack';
    else if (!this.onGround) this.pose = this.vy < 0 ? 'jump' : 'fall';
    else if (Math.abs(this.vx) > 8) {
      this.pose = 'walk';
      this.stepTimer -= dt;
      if (this.stepTimer <= 0) {
        this.stepTimer = 0.19;
        world.onPlayerStep?.();
      }
    } else this.pose = 'idle';

    const speed = this.pose === 'walk' ? 7 + Math.abs(this.vx) * 0.03 : this.pose === 'idle' ? 2.2 : 0;
    this.anim += dt * speed;
  }

  draw(ctx, cam, time) {
    if (this.dead && this.anim > 2.5) return;
    if (this.invuln > 0 && Math.floor(time * 16) % 2 === 0 && !this.dead) return;
    const frame = Math.floor(this.anim) % HERO_FRAME_COUNT[this.pose];
    const flash = this.hurtTimer > 0 && Math.floor(time * 20) % 2 === 0;
    const sprite = getHeroFrame(this.pose, frame, this.facing, flash);
    ctx.drawImage(sprite, Math.round(this.x - cam.x - 3), Math.round(this.y - cam.y - 4));
  }
}
