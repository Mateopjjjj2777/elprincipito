import { CAMERA } from './config.js';

export class Camera {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.w = 380;
    this.h = 215;
    this.bounds = { x: 0, y: -400, w: 2000, h: 700 };
    this.shake = 0;
    this.focus = null; // { x, y, timer } para transición de jefe
    this.introTimer = 0;
    this.lookAhead = 0;  // anticipación suavizada
    this.bossBlend = 0;  // encuadre progresivo del jefe
  }

  resize(w, h) {
    this.w = w;
    this.h = h;
  }

  setBounds(bounds) {
    this.bounds = bounds;
  }

  snapTo(target) {
    this.x = target.x + target.w * 0.5 - this.w * 0.5;
    this.y = target.y + target.h * 0.5 - this.h * 0.58;
    this.lookAhead = 0;
    this.bossBlend = 0;
    this.clamp();
  }

  addShake(amount) {
    this.shake = Math.min(10, this.shake + amount);
  }

  bossIntro(x, y, duration = 1.5) {
    this.focus = { x, y };
    this.introTimer = duration;
  }

  update(target, dt, facing = 1, boss = null) {
    // La anticipación se amortigua para que girar no desplace la cámara de golpe
    const kAhead = 1 - Math.exp(-CAMERA.lookAheadLerp * dt);
    this.lookAhead += (facing * CAMERA.lookAhead - this.lookAhead) * kAhead;

    let tx = target.x + target.w * 0.5 + this.lookAhead - this.w * 0.5;
    let ty = target.y + target.h * 0.5 - this.h * 0.55;

    const wantBoss = boss && boss.active && !boss.defeated ? 1 : 0;
    this.bossBlend += (wantBoss - this.bossBlend) * (1 - Math.exp(-2.5 * dt));
    if (this.bossBlend > 0.01) {
      // Encadrar también al jefe en pantallas estrechas (verticales), suavemente
      const pcx = target.x + target.w * 0.5;
      const bcx = boss.x + boss.w * 0.5;
      const btx = pcx + (bcx - pcx) * 0.38 - this.w * 0.5;
      const clampedBoss = Math.max(target.x + target.w - this.w + 18,
        Math.min(target.x - 18, btx));
      tx += (clampedBoss - tx) * this.bossBlend;
    }

    if (this.introTimer > 0 && this.focus) {
      this.introTimer -= dt;
      tx = this.focus.x - this.w * 0.5;
      ty = this.focus.y - this.h * 0.5;
    }

    const kx = 1 - Math.exp(-CAMERA.lerp * dt);
    const ky = 1 - Math.exp(-CAMERA.lerpY * dt);
    this.x += (tx - this.x) * kx;
    this.y += (ty - this.y) * ky;
    this.clamp();

    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - CAMERA.shakeDecay * dt);
    }
  }

  clamp() {
    const b = this.bounds;
    this.x = Math.max(b.x, Math.min(b.x + b.w - this.w, this.x));
    if (b.w < this.w) this.x = b.x + (b.w - this.w) * 0.5;
    this.y = Math.max(b.y, Math.min(b.y + b.h - this.h, this.y));
    if (b.h < this.h) this.y = b.y + (b.h - this.h) * 0.5;
  }

  get shakeX() {
    return this.shake > 0 ? (Math.random() * 2 - 1) * this.shake : 0;
  }

  get shakeY() {
    return this.shake > 0 ? (Math.random() * 2 - 1) * this.shake : 0;
  }

  toScreenX(wx) { return Math.round(wx - this.x); }
  toScreenY(wy) { return Math.round(wy - this.y); }
}
