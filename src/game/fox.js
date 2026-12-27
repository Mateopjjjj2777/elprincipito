import { makeCanvas, rect, px, flipCanvas } from "../art/pixel.js";
import { PHYSICS } from "../core/config.js";
import { moveAndCollide, rectsOverlap } from "../core/physics.js";

const W = 20, H = 16;
const cache = new Map();

const C = {
  fur: '#e58a3a',
  furDark: '#b85f24',
  furLight: '#f3b06a',
  white: '#fff4de',
  nose: '#3a2430',
  eye: '#2a1a2a',
  tailTip: '#fff4de',
};

function paintFox(ctx, pose, frame) {
  const walk = pose === 'walk' || pose === 'run';
  const bob = pose === 'idle' ? (frame % 2) : (walk ? (frame % 2) : 0);
  const leg = walk ? [0, 1, 0, -1][frame % 4] : 0;
  const tail = [0, 1, 1, 0][frame % 4];
  const oy = bob + (pose === 'jump' ? -1 : 0);

  // cola
  const tx = 1; const ty = 7 + oy - (pose === 'jump' ? 1 : 0) + tail;
  rect(ctx, tx, ty, 5, 3, C.fur);
  rect(ctx, tx - 1, ty + 1, 2, 2, C.furDark);
  rect(ctx, tx, ty, 2, 1, C.tailTip);

  // cuerpo
  rect(ctx, 5, 7 + oy, 9, 5, C.fur);
  rect(ctx, 6, 8 + oy, 7, 3, C.furLight);
  rect(ctx, 6, 10 + oy, 7, 2, C.white);

  // patas
  if (pose === 'rest') {
    rect(ctx, 6, 11, 8, 3, C.fur);
    rect(ctx, 6, 12, 8, 2, C.furLight);
    rect(ctx, 5, 13, 3, 1, C.nose); rect(ctx, 12, 13, 3, 1, C.nose);
  } else if (pose === 'jump' || pose === 'fall') {
    rect(ctx, 6, 12 + oy, 2, 2, C.furDark); rect(ctx, 12, 11 + oy, 2, 2, C.furDark);
    rect(ctx, 5, 13 + oy, 2, 1, C.nose); rect(ctx, 13, 12 + oy, 2, 1, C.nose);
  } else {
    const fl = 6 + leg; const bl = 11 - leg;
    rect(ctx, fl, 12 + oy, 2, 2, C.furDark);
    rect(ctx, bl, 12 + oy, 2, 2, C.furDark);
    rect(ctx, fl, 14 + oy, 2, 1, C.nose);
    rect(ctx, bl, 14 + oy, 2, 1, C.nose);
  }

  // cabeza
  const hx = pose === 'attack' ? 12 : 11;
  const hy = pose === 'rest' ? 6 : 4 + oy;
  rect(ctx, hx, hy, 6, 5, C.fur);
  rect(ctx, hx + 1, hy + 3, 5, 2, C.white);
  // orejas
  rect(ctx, hx + 1, hy - 2, 2, 2, C.furDark);
  rect(ctx, hx + 4, hy - 2, 2, 2, C.furDark);
  px(ctx, hx + 1, hy - 1, C.furLight); px(ctx, hx + 4, hy - 1, C.furLight);
  // hocico y ojo
  px(ctx, hx + 6, hy + 3, C.nose);
  if (pose === 'rest') {
    px(ctx, hx + 3, hy + 2, C.eye); px(ctx, hx + 4, hy + 2, C.eye); // ojos cerrados
  } else {
    px(ctx, hx + 4, hy + 2, C.eye);
  }
  // mejilla
  px(ctx, hx + 2, hy + 3, C.furLight);
}

export function getFoxFrame(pose, frame = 0, facing = 1) {
  const key = pose + '|' + frame + '|' + facing;
  if (cache.has(key)) return cache.get(key);
  const { canvas, ctx } = makeCanvas(W, H);
  ctx.clearRect(0, 0, W, H);
  paintFox(ctx, pose, frame);
  const out = facing < 0 ? flipCanvas(canvas) : canvas;
  cache.set(key, out);
  return out;
}

export const FOX_FRAME_COUNT = { idle: 2, walk: 4, run: 4, jump: 1, fall: 1, rest: 2, attack: 2 };

export class FoxCompanion {
  constructor() {
    this.w = 12;
    this.h = 10;
    this.reset(0, 0);
  }

  reset(x, y) {
    this.x = x; this.y = y; this.vx = 0; this.vy = 0;
    this.facing = 1; this.onGround = false; this.ground = null;
    this.pose = 'idle'; this.anim = 0;
    this.attackCooldown = 0; this.attackTimer = 0;
    this.stuckTimer = 0; this.idleTimer = 0;
    this.teleportCooldown = 0;
    this.jumpCooldown = 0;
  }

  spawnNear(player, world) {
    const dir = player.facing || 1;
    const baseY = player.y + (player.h - this.h);
    const candidates = [
      { x: player.x - dir * 18, y: baseY },
      { x: player.x + dir * 18, y: baseY },
      { x: player.x - dir * 28, y: baseY },
      { x: player.x - 6, y: baseY },
      { x: player.x - dir * 18, y: baseY - 16 },
    ];
    let chosen = candidates[0];
    for (const c of candidates) {
      const box = { x: c.x, y: c.y, w: this.w, h: this.h };
      if (!isBlocked(box, world)) { chosen = c; break; }
    }
    // si todas bloqueadas, usar posición base sin teletransportar lejos
    this.x = chosen.x;
    this.y = chosen.y;
    this.vx = 0; this.vy = 0;
    this.facing = dir;
    this.onGround = false;
    this.ground = null;
    this.stuckTimer = 0;
    this.attackTimer = 0;
    this.jumpCooldown = 0;
    this.teleportCooldown = 0.6; // evita reubicaciones repetidas
  }

  commandAttack(world) {
    if (this.attackCooldown > 0 || this.attackTimer > 0) return false;
    const candidates = [];
    for (const e of world.enemies) {
      if (!e.alive) continue;
      const dx = (e.x + e.w / 2) - (this.x + this.w / 2);
      const dy = Math.abs((e.y + e.h / 2) - (this.y + this.h / 2));
      const d = Math.abs(dx);
      if (d < 96 && dy < 44) candidates.push({ e, d, dx, dy });
    }
    // también considerar jefe vulnerable cercano
    const b = world.boss;
    if (b && b.active && !b.defeated && b.isVulnerable) {
      const dx = (b.x + b.w / 2) - (this.x + this.w / 2);
      const dy = Math.abs((b.y + b.h / 2) - (this.y + this.h / 2));
      const d = Math.abs(dx);
      if (d < 110 && dy < 60) candidates.push({ e: b, d, dx, dy, boss: true });
    }
    if (!candidates.length) return false;
    candidates.sort((a, b) => a.d - b.d);
    const target = candidates[0];
    this.attackTimer = 0.3;
    this.attackCooldown = 1.15;
    this.attackHit = new Set();
    this.facing = Math.sign(target.dx || this.facing) || world.player.facing;
    this.vx = this.facing * 155;
    this.vy = -72;
    this.onGround = false;
    this.pose = 'attack';
    if (target.d < 20) {
      this.attackHit.add(target.e);
      if (target.boss) {
        if (target.e.isVulnerable) target.e.takeDamage(1, world);
      } else {
        hitEnemy(world, target.e);
      }
    }
    world.particles?.burst(this.x + this.w / 2, this.y + this.h / 2, '#ffd9a0', 6, 40, 60);
    return true;
  }

  update(dt, world) {
    const p = world.player;
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.attackTimer = Math.max(0, this.attackTimer - dt);
    this.teleportCooldown = Math.max(0, this.teleportCooldown - dt);
    this.jumpCooldown = Math.max(0, this.jumpCooldown - dt);

    const dx = (p.x + p.w / 2) - (this.x + this.w / 2);
    const dy = (p.y + p.h) - (this.y + this.h); // negativo = jugador más arriba
    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);

    // Reubicación segura solo como último recurso (caída al vacío / muy lejos / fuera de cámara)
    const offCam = (this.x < world.camera.x - 64 || this.x > world.camera.x + world.camera.w + 64 ||
      this.y < world.camera.y - 64 || this.y > world.camera.y + world.camera.h + 64);
    const tooFar = absDx > 260 || absDy > 160;
    const fell = this.y > world.deathY + 24;
    if ((fell || (tooFar && offCam)) && this.teleportCooldown <= 0) {
      this.spawnNear(p, world);
      return;
    }

    // Durante embestida de ataque
    if (this.attackTimer > 0) {
      this.vy = Math.min(PHYSICS.maxFall * 0.9, this.vy + PHYSICS.gravity * 0.92 * dt);
      const hit = moveAndCollide(this, world.platforms, dt);
      this.onGround = hit.onGround;
      this.ground = hit.ground;
      if (hit.hitWall) this.vx *= -0.25;

      for (const e of world.enemies) {
        if (!e.alive || this.attackHit?.has(e)) continue;
        if (rectsOverlap(this, e)) { this.attackHit.add(e); hitEnemy(world, e); }
      }
      const b = world.boss;
      if (b && b.active && !b.defeated && !this.attackHit?.has(b) && rectsOverlap(this, b) && b.isVulnerable) {
        this.attackHit.add(b);
        b.takeDamage(1, world);
        this.attackTimer = 0;
        this.vx = -this.facing * 60;
        this.vy = -80;
        world.particles?.burst(b.x + b.w / 2, b.y + b.h / 2, '#ffd9a0', 8, 50, 60);
      }
      this.pose = 'attack';
      this.anim += dt * 10;
      return;
    }

    // Seguimiento cercano y estable
    const dirToPlayer = dx === 0 ? (p.facing || 1) : Math.sign(dx);
    const desiredDist = 18; // distancia corta constante
    const targetX = p.x + p.w / 2 - dirToPlayer * desiredDist - this.w / 2;
    const distToTarget = targetX - this.x;
    const absTargetDist = Math.abs(distToTarget);

    let desiredVx = 0;
    if (absTargetDist > 3) {
      const speed = absTargetDist > 120 ? 112 : absTargetDist > 70 ? 92 : absTargetDist > 32 ? 72 : 46;
      desiredVx = Math.sign(distToTarget) * Math.min(speed, absTargetDist * 6);
    }

    const accel = this.onGround ? 980 : 420;
    if (desiredVx !== 0) {
      const delta = desiredVx - this.vx;
      const step = Math.sign(delta) * Math.min(Math.abs(delta), accel * dt);
      this.vx += step;
      // mirar hacia el jugador cuando está cerca; si corre para alcanzar, mirar al movimiento
      this.facing = absTargetDist < 8 ? (p.facing || this.facing) : Math.sign(desiredVx);
      this.idleTimer = 0;
    } else {
      const dec = this.onGround ? 1200 : 160;
      if (Math.abs(this.vx) <= dec * dt) this.vx = 0;
      else this.vx -= Math.sign(this.vx) * dec * dt;
      if (absDx < 28) this.facing = p.facing || this.facing;
      this.idleTimer += dt;
    }

    // Saltar solo cuando hace falta y hay apoyo alcanzable
    const moveDir = desiredVx !== 0 ? Math.sign(desiredVx) : dirToPlayer;
    const blocked = this.onGround && desiredVx !== 0 && Math.abs(this.vx) < 8 && absTargetDist > 10;
    const needJumpUp = this.onGround && dy < -24 && absDx < 90 && absTargetDist > 6;
    const gapAhead = this.onGround && desiredVx !== 0 && !hasGroundAhead(this, world, moveDir);
    const canJump = this.onGround && this.jumpCooldown <= 0 && this.teleportCooldown <= 0;

    if (canJump && (needJumpUp || blocked || (gapAhead && absDx > 20))) {
      const safeLanding = hasLandingAhead(this, world, moveDir, dy < -24 ? 34 : 26);
      const verticalOk = dy > -96; // no intentar saltos imposibles
      const shouldGapJump = gapAhead && safeLanding && verticalOk && (p.y <= this.y + 40);
      const shouldStepJump = (blocked || needJumpUp) && (safeLanding || hasSupportAbove(this, world, moveDir)) && verticalOk;

      if (shouldGapJump || shouldStepJump) {
        this.vy = PHYSICS.jumpVel * (needJumpUp && dy < -52 ? 1.0 : 0.9);
        this.onGround = false;
        this.jumpCooldown = 0.28;
      } else if (blocked && !safeLanding) {
        // obstáculo sin ruta clara: dejar de empujar para no vibrar/saltitar
        this.vx *= 0.3;
        this.stuckTimer += dt * 0.5;
      }
    }

    this.vy = Math.min(PHYSICS.maxFall * 0.95, this.vy + PHYSICS.gravity * dt);
    const beforeX = this.x;
    const beforeY = this.y;
    const hit = moveAndCollide(this, world.platforms, dt);
    this.onGround = hit.onGround;
    this.ground = hit.ground;
    if (hit.hitCeiling) this.vy = Math.max(0, this.vy);

    // Atasco real: solo recuperar si no logra avanzar y sigue lejos
    const moved = Math.abs(this.x - beforeX) + Math.abs(this.y - beforeY) * 0.25;
    const tryingToMove = absTargetDist > 18 || absDy > 26;
    if (tryingToMove && moved < 0.12 && this.onGround) this.stuckTimer += dt;
    else this.stuckTimer = Math.max(0, this.stuckTimer - dt * 1.5);

    if (this.stuckTimer > 1.4 && this.teleportCooldown <= 0 && (absDx > 56 || absDy > 40 || offCam)) {
      this.spawnNear(p, world);
      return;
    }

    // Pose
    if (!this.onGround) this.pose = this.vy < -10 ? 'jump' : 'fall';
    else if (Math.abs(this.vx) > 60) this.pose = 'run';
    else if (Math.abs(this.vx) > 8) this.pose = 'walk';
    else if (this.idleTimer > 1.8 && absDx < 28) this.pose = 'rest';
    else this.pose = 'idle';

    const speed = this.pose === 'run' ? 10 : this.pose === 'walk' ? 8 : this.pose === 'rest' ? 1.5 : 2.2;
    this.anim += dt * speed;
  }

  draw(ctx, cam) {
    if (this.x + this.w < cam.x - 40 || this.x > cam.x + cam.w + 40) return;
    if (this.y + this.h < cam.y - 40 || this.y > cam.y + cam.h + 40) return;
    const frameCount = FOX_FRAME_COUNT[this.pose] || 2;
    const frame = Math.floor(this.anim) % frameCount;
    const img = getFoxFrame(this.pose, frame, this.facing);
    ctx.drawImage(img, Math.round(this.x - cam.x - 4), Math.round(this.y - cam.y - 6));
  }
}

function hitEnemy(world, e) {
  if (!e || !e.alive) return;
  e.takeDamage?.(1, world);
  e.vx = (e.vx || 0) * -0.2;
}

function isBlocked(box, world) {
  if (!world) return false;
  for (const plat of world.platforms) {
    if (!plat || plat.active === false || plat.kind === 'decor' || plat.kind === 'oneway') continue;
    if (rectsOverlap(box, plat)) return true;
  }
  return false;
}

function hasGroundAhead(fox, world, dir) {
  const aheadX = dir > 0 ? fox.x + fox.w + 1 : fox.x - 5;
  const footY = fox.y + fox.h;
  const probe = { x: aheadX, y: footY + 1, w: 4, h: 20 };
  for (const p of world.platforms) {
    if (!p || p.active === false || p.kind === 'decor') continue;
    if (rectsOverlap(probe, p)) return true;
  }
  return false;
}

function hasLandingAhead(fox, world, dir, aheadPx = 28) {
  // Busca suelo alcanzable al otro lado de un hueco/obstáculo.
  const x = dir > 0 ? fox.x + fox.w + aheadPx - 2 : fox.x - aheadPx - 2;
  const probe = { x, y: fox.y + fox.h - 2, w: 6, h: 30 };
  for (const p of world.platforms) {
    if (!p || p.active === false || p.kind === 'decor') continue;
    if (rectsOverlap(probe, p)) return true;
  }
  // también aceptar plataforma un poco más alta/baja pero alcanzable
  const probe2 = { x, y: fox.y + fox.h - 28, w: 6, h: 56 };
  for (const p of world.platforms) {
    if (!p || p.active === false || p.kind === 'decor') continue;
    if (rectsOverlap(probe2, p)) {
      const top = p.y;
      if (top >= fox.y - 56 && top <= fox.y + fox.h + 28) return true;
    }
  }
  return false;
}

function hasSupportAbove(fox, world, dir) {
  // Para subir escalones: verifica que haya espacio/plataforma delante a una altura saltables.
  const x = dir > 0 ? fox.x + fox.w + 4 : fox.x - 8;
  const probe = { x, y: fox.y - 40, w: 8, h: 44 };
  for (const p of world.platforms) {
    if (!p || p.active === false || p.kind === 'decor') continue;
    if (rectsOverlap(probe, p)) return true;
  }
  return false;
}
