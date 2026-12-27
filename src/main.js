import './ui/styles.css';
import { computeZoom } from './core/config.js';
import { Input } from './core/input.js';
import { Camera } from './core/camera.js';
import { Particles } from './core/particles.js';
import { SaveData } from './core/save.js';
import { SpaceBackground } from './art/background.js';
import { getPalette } from './art/palette.js';
import { getHeroFrame } from './art/heroSprites.js';
import { getFoxFrame, FoxCompanion } from './game/fox.js';
import { ChiptuneEngine } from './audio/chiptune.js';
import { MUSIC } from './audio/music.js';
import { play } from './audio/sfx.js';
import { getLevel } from './game/levels.js';
import { World } from './game/world.js';
import { HUD } from './ui/hud.js';
import { Menus } from './ui/menus.js';
import { TouchControls } from './ui/touch.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

const INTRO_LINES = [
  'En algún rincón del universo, el Principito cuidaba de su rosa con un amor pequeño y enorme a la vez.',
  'Una noche, al mirarla, comprendió que su corazón la extrañaba incluso teniéndola cerca.',
  'Entonces emprendió un viaje entre estrellas, cruzando mundos y silencios, para volver a encontrarla de verdad.',
];

const ENDING_DIALOG = [
  { who: 'principito', text: 'Rosa... crucé planetas y tormentas de estrellas solo para volver a verte.' },
  { who: 'rosa', text: 'Y yo aprendí a esperar sin dejar de quererte. Tu ausencia también me enseñó cosas.' },
  { who: 'principito', text: 'Temí haberte dejado sola. Pero en cada mundo recordaba tu voz, y eso me guiaba.' },
  { who: 'rosa', text: 'Siempre fui un poco difícil, lo sé. Pero mi amor era real, aunque a veces no supiera decirlo.' },
  { who: 'principito', text: 'Ahora entiendo que cuidarte no era una carga: era mi manera de elegirte.' },
  { who: 'rosa', text: 'Y yo te elijo a ti, con tus dudas y tu ternura. Qué bueno que hayas vuelto.' },
  { who: 'principito', text: 'Me quedaré contigo. No para poseerte, sino para acompañarte cada día.' },
  { who: 'rosa', text: 'Entonces quédate... y miremos juntos las estrellas, como quien por fin llegó a casa.' },
];

class Game {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d', { alpha: false });
    this.save = new SaveData();
    this.audio = new ChiptuneEngine(this.save.settings);
    this.input = new Input();
    this.camera = new Camera();
    this.particles = new Particles();
    this.background = new SpaceBackground();
    this.hud = new HUD(document.getElementById('hud-root'), () => this.togglePause());
    this.menus = new Menus(document.getElementById('menu-root'), (name) => play(this.audio, name));
    this.touch = new TouchControls(document.getElementById('touch-root'), this.input, this.save.settings);

    this.state = 'menu';
    this.world = null;
    this.animTime = 0;
    this.settingsReturn = 'menu';

    // Transición de cortinas
    this.curtain = { active: false, progress: 0, closing: true, hold: 0, onClosed: null, onOpened: null, vel: 0 };

    // Introducción narrativa
    this.intro = { active: false, elapsed: 0, duration: 24, lines: INTRO_LINES };

    // Secreto oculto (solo nivel 1)
    this.secret = { seq: ['B', '6', '1', '2'], i: 0, timer: 0 };

    // Secuencia final cinematográfica
    this.ending = null;

    this.input.onAnyInteraction = () => {
      this.audio.unlock();
      if (this.state === 'menu' && !this.audio.playing) this.audio.playTrack(MUSIC.menu);
    };
    this.input.onPause = () => {
      if (this.state === 'playing') this.togglePause();
      else if (this.state === 'paused') this.togglePause();
    };
    this.input.onSecretChar = (ch) => this._onSecretChar(ch);
    document.addEventListener('pointerdown', () => this.input.onAnyInteraction(), { passive: true });

    this.resize();
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 120));
    if (window.visualViewport) window.visualViewport.addEventListener('resize', () => this.resize());

    this.showMenu();
    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  resize() {
    const cssW = window.innerWidth;
    const cssH = window.innerHeight;
    const zoom = computeZoom(cssW, cssH);
    this.zoom = zoom;
    this.canvas.width = Math.ceil(cssW / zoom);
    this.canvas.height = Math.ceil(cssH / zoom);
    this.canvas.style.width = `${this.canvas.width * zoom}px`;
    this.canvas.style.height = `${this.canvas.height * zoom}px`;
    this.ctx.imageSmoothingEnabled = false;
    this.camera.resize(this.canvas.width, this.canvas.height);
  }

  // --- Cortinas de teatro ---
  startCurtain(onClosed, onOpened) {
    // Si ya hay una transición, encadenar con cuidado
    if (this.curtain.active) return;
    this.curtain.active = true;
    this.curtain.progress = 0;
    this.curtain.closing = true;
    this.curtain.hold = 0;
    this.curtain.onClosed = onClosed || null;
    this.curtain.onOpened = onOpened || null;
  }

  updateCurtain(dt) {
    const c = this.curtain;
    if (!c.active) return;
    const speed = c.closing ? 1.35 : 1.1;
    if (c.closing) {
      c.progress = Math.min(1, c.progress + speed * dt);
      if (c.progress >= 1) {
        c.hold -= dt;
        if (c.hold <= 0) {
          c.hold = 0.28;
          const fn = c.onClosed;
          c.onClosed = null;
          if (fn) fn();
          c.closing = false;
        }
      }
    } else {
      if (c.hold > 0) { c.hold -= dt; return; }
      c.progress = Math.max(0, c.progress - speed * dt);
      if (c.progress <= 0) {
        c.active = false;
        const fn = c.onOpened;
        c.onOpened = null;
        if (fn) fn();
      }
    }
  }

  drawCurtains(ctx, w, h) {
    const c = this.curtain;
    if (!c.active && c.progress <= 0) return;
    const p = clamp(c.progress, 0, 1);
    // Suavizado elegante
    const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    const cover = (w * 0.5 + 14) * e;
    if (cover <= 0.5) return;

    const drawPanel = (x, panelW, flip) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, 0, panelW, h);
      ctx.clip();
      // Terciopelo oscuro en píxeles
      for (let yy = 0; yy < h; yy += 2) {
        const shade = 18 + ((yy / 4) | 0) % 2 * 7;
        ctx.fillStyle = `rgb(${shade}, ${Math.floor(shade * 0.25)}, ${Math.floor(shade * 0.45)})`;
        ctx.fillRect(x, yy, panelW, 2);
      }
      // Pliegues verticales
      for (let i = 0; i < 7; i++) {
        const fx = Math.round(x + (i + 0.5) * (panelW / 7));
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fillRect(fx, 0, 3, h);
        ctx.fillStyle = 'rgba(255,160,180,0.06)';
        ctx.fillRect(fx + 3, 0, 1, h);
      }
      // Borde dorado interior
      const edgeX = flip ? Math.round(x) : Math.round(x + panelW - 5);
      ctx.fillStyle = '#c9932e';
      ctx.fillRect(edgeX, 0, 2, h);
      ctx.fillStyle = '#ffd76e';
      ctx.fillRect(edgeX + (flip ? 2 : -1), 0, 2, h);
      ctx.fillStyle = '#8a5a24';
      ctx.fillRect(edgeX + (flip ? 4 : -2), 0, 1, h);
      // Dobladillo superior
      ctx.fillStyle = '#8a5a24';
      ctx.fillRect(x, 0, panelW, 5);
      ctx.fillStyle = '#ffd76e';
      ctx.fillRect(x, 5, panelW, 2);
      ctx.restore();
    };

    drawPanel(0, Math.ceil(cover), false);
    drawPanel(Math.floor(w - cover), Math.ceil(cover), true);

    // Sombra central
    if (e > 0.95) {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(Math.floor(w * 0.5 - 2), 0, 4, h);
    }
  }

  // --- Navegación entre estados ---
  showMenu() {
    this.state = 'menu';
    this.world = null;
    this.ending = null;
    this.intro.active = false;
    this.hud.show(false);
    this.touch.syncVisibility(false);
    this.camera.setBounds({ x: 0, y: -100, w: 800, h: 400 });
    this.background.reset();
    this.audio.playTrack(MUSIC.menu);
    this.menus.mainMenu(this.save, this.menuActions());
  }

  menuActions() {
    return {
      play: (id) => this.playFromMenu(id),
      updateSettings: (patch) => {
        this.save.updateSettings(patch);
        this.audio.applySettings();
        this.touch.syncVisibility(this.state === 'playing');
      },
      backFromSettings: () => {
        if (this.settingsReturn === 'pause') this.menus.pause(this.pauseActions());
        else this.showMenu();
      },
    };
  }

  playFromMenu(id) {
    if (this.curtain.active) return;
    this.audio.unlock();
    this.menus.hide();
    this.hud.show(false);
    // La introducción narrativa solo al iniciar una partida nueva (nivel 1 sin progreso previo)
    const freshStart = id === 1 && this.save.unlocked <= 1 && this.save.totalStars === 0;
    if (freshStart) {
      this.startCurtain(() => this.startIntro(), null);
    } else {
      this.startCurtain(() => this.startLevel(id), null);
    }
  }

  startIntro() {
    this.state = 'intro';
    this.world = null;
    this.ending = null;
    this.hud.show(false);
    this.touch.syncVisibility(false);
    this.camera.setBounds({ x: 0, y: -100, w: 800, h: 400 });
    this.background.reset();
    this.intro.active = true;
    this.intro.elapsed = 0;
    this.audio.playTrack(MUSIC.ending);
  }

  finishIntro() {
    if (!this.intro.active) return;
    this.intro.active = false;
    this.startCurtain(() => this.startLevel(1), null);
  }

  startLevel(id) {
    this.audio.unlock();
    this.save.setLastLevel(id);
    this.state = 'playing';
    this.ending = null;
    this.intro.active = false;
    this.menus.hide();
    this.hud.show(true);
    this.touch.syncVisibility(true);
    this.input.releaseAll();
    this.touch.releaseAll();
    this.secret.i = 0;
    this.secret.timer = 0;

    this.world = new World(id, {
      audio: this.audio,
      input: this.input,
      camera: this.camera,
      particles: this.particles,
      background: this.background,
      getLevel,
      events: {
        onLevelStart: (def) => {
          this.hud.say(`NIVEL ${def.id} · ${def.name}\n${def.intro}`, 4.4);
        },
        onMusic: (levelId) => this.audio.playTrack(MUSIC[`level${levelId}`] || MUSIC.level1),
        onCheckpoint: () => this.hud.say('✦ Farol encendido · Punto de control activado', 2.3),
        onBossIntro: (boss) => {
          this.hud.say(`✦ ${boss.name} ✦\n${getLevel(id).bossQuote}`, 3.4);
          this.audio.playTrack(MUSIC.boss);
        },
        onBossDefeated: (boss) => {
          if (id === 10) {
            this.hud.say(`✦ ${boss.name} se desvanece en la luz ✦`, 2.4);
          } else {
            this.hud.say(`✦ ${boss.name} vencido ✦\nBusca el portal de estrellas`, 2.6);
          }
        },
        onPortalOpen: () => {
          if (id !== 10) this.hud.say('El portal se ha abierto · Avanza hacia él', 2.4);
        },
        onPlayerDeath: () => this.onDeath(),
        onLevelComplete: (w) => this.onLevelComplete(w),
        onRespawn: () => this.hud.say('El Principito vuelve a levantarse', 1.8),
        onBossEnd: () => this.audio.playTrack(MUSIC[`level${id}`] || MUSIC.level1),
      },
    });
    this.world.start();
  }

  togglePause() {
    if (this.state === 'playing') {
      this.state = 'paused';
      this.input.releaseAll();
      this.touch.releaseAll();
      this.audio.setPaused(true);
      play(this.audio, 'pause');
      this.menus.pause(this.pauseActions());
    } else if (this.state === 'paused') {
      this.state = 'playing';
      this.audio.setPaused(false);
      this.menus.hide();
    }
  }

  pauseActions() {
    return {
      resume: () => this.togglePause(),
      restart: () => { if (!this.curtain.active) this.startCurtain(() => this.startLevel(this.world.def.id), null); },
      settings: () => {
        this.settingsReturn = 'pause';
        this.menus.settings(this.save, this.menuActions());
      },
      main: () => { if (!this.curtain.active) this.startCurtain(() => this.showMenu(), null); },
    };
  }

  onDeath() {
    this.state = 'death';
    this.touch.syncVisibility(false);
    this.audio.setPaused(true);
    setTimeout(() => {
      if (this.state === 'death') {
        this.menus.death(this.world.def, {
          retry: () => {
            this.audio.setPaused(false);
            this.state = 'playing';
            this.menus.hide();
            this.touch.syncVisibility(true);
            this.world.respawnFromCheckpoint();
          },
          main: () => { this.audio.setPaused(false); this.startCurtain(() => this.showMenu(), null); },
        });
      }
    }, 900);
  }

  onLevelComplete(world) {
    const id = world.def.id;
    this.save.completeLevel(id, world.player.stars, world.player.score);
    this.state = 'levelComplete';
    this.touch.syncVisibility(false);
    this.hud.show(false);

    if (id === 10) {
      // Tras el jefe final: secuencia cinematográfica (sin pantalla de victoria)
      this.startEndingCinematic();
      return;
    }

    this.audio.playTrack(MUSIC.ending);
    this.menus.levelComplete(world, {
      next: () => {
        if (this.curtain.active) return;
        this.startCurtain(() => this.startLevel(id + 1), null);
      },
      main: () => { if (!this.curtain.active) this.startCurtain(() => this.showMenu(), null); },
    });
  }

  // --- Secreto oculto: solo nivel 1, secuencia B 6 1 2 ---
  _onSecretChar(ch) {
    if (this.state !== 'playing' || !this.world || this.world.def.id !== 1) {
      this.secret.i = 0; this.secret.timer = 0; return;
    }
    if (this.curtain.active) return;
    const now = performance.now();
    if (now - this.secret.timer > 1800) this.secret.i = 0;
    this.secret.timer = now;
    const expected = this.secret.seq[this.secret.i];
    if (ch === expected) {
      this.secret.i++;
      if (this.secret.i >= this.secret.seq.length) {
        this.secret.i = 0;
        this.secret.timer = 0;
        // Saltar directamente a la escena final, como si todo estuviera completado
        for (let i = 1; i <= 10; i++) this.save.completeLevel(i, this.save.getStars(i), 0);
        this.save.setLastLevel(10);
        this.triggerSecretEnding();
      }
    } else {
      this.secret.i = (ch === this.secret.seq[0]) ? 1 : 0;
    }
  }

  triggerSecretEnding() {
    if (this.curtain.active) return;
    this.input.releaseAll();
    this.touch.releaseAll();
    this.touch.syncVisibility(false);
    this.hud.show(false);
    this.state = 'levelComplete';
    this.startCurtain(() => {
      this.prepareEndingScene();
    }, null);
  }

  // --- Secuencia final cinematográfica ---
  startEndingCinematic() {
    // El portal no aparece en nivel 10: la escena llega tras derrotar al jefe
    this.startCurtain(() => {
      this.prepareEndingScene();
    }, null);
  }

  prepareEndingScene() {
    this.state = 'endingScene';
    this.world = null;
    this.menus.hide();
    this.hud.show(false);
    this.touch.syncVisibility(false);
    this.input.releaseAll();
    this.camera.setBounds({ x: 0, y: -100, w: 800, h: 400 });
    this.camera.x = 0; this.camera.y = 0;
    this.background.reset();
    this.audio.playTrack(MUSIC.ending);
    const cx = Math.round(this.camera.w * 0.5);
    const groundY = Math.round(this.camera.h * 0.62) + 20;
    this.ending = {
      phase: 'walk', // walk | dialog | together | fade
      time: 0,
      dialogIndex: -1,
      dialogTimer: 0.8,
      charShown: 0,
      hold: 0,
      finished: false,
      princeX: -26,
      princeTarget: cx - 52,
      princeY: groundY - 20,
      groundY,
      cx,
      fade: 0,
      promptAlpha: 0,
    };
  }

  updateEnding(dt) {
    const e = this.ending;
    if (!e) return;
    e.time += dt;
    this.background.update(dt, this.camera.w, this.camera.h);
    this.particles.update(dt);
    if (Math.random() < dt * 1.5) this.particles.sparkle(
      this.camera.w * (0.2 + Math.random() * 0.6), this.camera.h * (0.15 + Math.random() * 0.45), '#ffe58a');

    if (e.phase === 'walk') {
      const speed = 18;
      if (e.princeX < e.princeTarget) {
        e.princeX = Math.min(e.princeTarget, e.princeX + speed * dt);
      } else {
        e.hold += dt;
        if (e.hold > 1.1) { e.phase = 'dialog'; e.dialogIndex = 0; e.charShown = 0; e.dialogTimer = 0; e.hold = 0; }
      }
      return;
    }

    if (e.phase === 'dialog') {
      const line = ENDING_DIALOG[e.dialogIndex];
      if (!line) { e.phase = 'together'; e.hold = 0; return; }
      e.dialogTimer += dt;
      const speed = 26; // caracteres por segundo
      const full = line.text.length;
      const before = e.charShown;
      e.charShown = Math.min(full, e.charShown + speed * dt);
      if (Math.floor(e.charShown) > Math.floor(before) && e.charShown < full && Math.random() < 0.25) {
        // pequeño brillo sonoro sutil al aparecer texto (reutiliza SFX suave existente)
      }
      const done = e.charShown >= full;
      const tapped = this.input.consumeJump() || this.input.consumeAttack();
      if (done) e.hold += dt;
      // Avanzar: toque/clic o pausa natural
      if (tapped || (done && e.hold > 2.6)) {
        if (tapped && !done) { e.charShown = full; e.hold = 0; }
        else { e.dialogIndex++; e.charShown = 0; e.hold = 0; e.dialogTimer = 0; }
      }
      return;
    }

    if (e.phase === 'together') {
      e.hold += dt;
      e.promptAlpha = Math.min(1, e.hold / 1.5);
      if (e.hold > 2.0 && (this.input.consumeJump() || this.input.consumeAttack())) {
        e.finished = true;
      }
      // También permite finalizar suavemente tras un rato
      if (e.hold > 10) e.finished = true;
      if (e.finished) this.showEndingMenu();
    }
  }

  showEndingMenu() {
    if (this.state !== 'endingScene') return;
    this.state = 'endingMenu';
    this.menus.ending(this.save, {
      replay: () => { if (!this.curtain.active) this.startCurtain(() => this.startLevel(1), null); },
      main: () => { if (!this.curtain.active) this.startCurtain(() => this.showMenu(), null); },
    });
  }

  // --- Bucle principal ---
  loop(now) {
    const dt = Math.min(0.05, Math.max(0, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.animTime += dt;

    // Actualización por estado (la transición de cortinas se actualiza siempre)
    if (this.state === 'playing' && this.world) {
      this.world.update(dt);
      this.hud.update(this.world, dt);
    } else if (this.state === 'intro') {
      this.updateIntro(dt);
    } else if (this.state === 'endingScene') {
      this.updateEnding(dt);
    } else if (this.state === 'menu' || this.state === 'endingMenu') {
      this.camera.x += dt * 12;
      this.camera.y = 0;
      this.background.update(dt, this.camera.w, this.camera.h);
      this.particles.update(dt);
      if (Math.random() < dt * 4) this.particles.sparkle(
        this.camera.w * (0.2 + Math.random() * 0.6), this.camera.h * (0.2 + Math.random() * 0.5), '#ffe58a');
    } else if (this.state === 'levelComplete' && this.world) {
      // mantener fondo/partículas vivos bajo el panel
      this.background.update(dt, this.camera.w, this.camera.h);
      this.particles.update(dt);
    } else if (this.state === 'paused' && this.world) {
      // sin avance de juego, pero sí parpadeo suave de fondo
    }

    this.updateCurtain(dt);
    this.render();
    this.input.clearEdges();
    requestAnimationFrame((t) => this.loop(t));
  }

  updateIntro(dt) {
    this.intro.elapsed += dt;
    this.camera.x += dt * 6;
    this.camera.y = 0;
    this.background.update(dt, this.camera.w, this.camera.h);
    this.particles.update(dt);
    if (Math.random() < dt * 2.5) this.particles.sparkle(
      this.camera.w * (0.15 + Math.random() * 0.7), this.camera.h * (0.15 + Math.random() * 0.5), '#ffe58a');
    const tapped = this.input.consumeJump() || this.input.consumeAttack();
    if (tapped || this.intro.elapsed >= this.intro.duration) this.finishIntro();
  }

  render() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.imageSmoothingEnabled = false;

    if (this.world && (this.state === 'playing' || this.state === 'paused' || this.state === 'death' || this.state === 'levelComplete')) {
      this.world.draw(ctx);
    } else if (this.state === 'intro') {
      this.drawIntro(ctx, w, h);
    } else if (this.state === 'endingScene' || this.state === 'endingMenu') {
      this.drawEndingScene(ctx, w, h);
    } else {
      const pal = getPalette(1);
      this.background.draw(ctx, this.camera, pal, 1, w, h);
      this.drawMenuScene(ctx, w, h);
      this.particles.draw(ctx, this.camera);
    }

    this.drawCurtains(ctx, w, h);
  }

  // --- Introducción narrativa ---
  drawIntro(ctx, w, h) {
    const pal = getPalette(1);
    this.background.draw(ctx, this.camera, pal, 1, w, h, { hideRosePlanet: true });
    this.particles.draw(ctx, this.camera);

    // Velo oscuro para legibilidad
    ctx.fillStyle = 'rgba(5, 6, 20, 0.45)';
    ctx.fillRect(0, 0, w, h);

    const t = this.intro.elapsed;
    const lines = this.intro.lines;
    const lineDur = (this.intro.duration - 3) / lines.length;
    const margin = Math.max(18, w * 0.12);
    const maxW = w - margin * 2;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Título sutil
    const titleSize = Math.max(7, Math.min(12, Math.floor(w * 0.02)));
    ctx.globalAlpha = clamp(t / 1.2, 0, 1) * 0.9;
    ctx.fillStyle = '#ffe9a8';
    ctx.font = `${titleSize}px "PressStart2P", monospace`;
    ctx.fillText('UN VIAJE ENTRE ESTRELLAS', Math.round(w / 2), Math.round(h * 0.18));

    // Líneas narrativas con aparición progresiva
    const baseY = h * 0.36;
    const lineH = Math.max(20, Math.floor(h * 0.12));
    const introSize = Math.max(6, Math.min(10, Math.floor(w * 0.015)));
    const introLineH = Math.max(11, Math.round(introSize * 1.7));
    ctx.font = `${introSize}px "PressStart2P", monospace`;
    for (let i = 0; i < lines.length; i++) {
      const local = (t - 1.0 - i * lineDur);
      const alpha = clamp(local / 1.1, 0, 1) * clamp((this.intro.duration - 0.8 - t + i * 0.2) / 1.2, 0, 1);
      if (alpha <= 0) continue;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#f6f1df';
      this.drawWrappedText(ctx, lines[i], Math.round(w / 2), Math.round(baseY + i * lineH), maxW, introLineH);
    }

    // Indicación discreta
    const hintA = 0.35 + 0.35 * Math.sin(this.animTime * 3);
    ctx.globalAlpha = clamp((t - 2.5) / 1, 0, 1) * hintA;
    ctx.fillStyle = '#c9c7ef';
    ctx.font = `${Math.max(6, Math.floor(w * 0.014))}px "PressStart2P", monospace`;
    ctx.fillText('TOCA O PULSA PARA CONTINUAR', Math.round(w / 2), Math.round(h * 0.86));
    ctx.globalAlpha = 1;
  }

  drawWrappedText(ctx, text, cx, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    const lines = [];
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else line = test;
    }
    if (line) lines.push(line);
    const startY = y - ((lines.length - 1) * lineHeight) / 2;
    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], cx, Math.round(startY + i * lineHeight));
    }
  }

  // --- Escena animada del menú ---
  drawMenuScene(ctx, w, h) {
    const cx = Math.round(w * 0.5);
    const cy = Math.round(h * 0.64);
    const bob = Math.sin(this.animTime * 1.4) * 2;

    ctx.fillStyle = '#4b3b3a';
    ctx.fillRect(cx - 36, cy + 14, 72, 12);
    ctx.fillStyle = '#7b9c56';
    ctx.fillRect(cx - 32, cy + 12, 64, 3);
    ctx.fillStyle = '#5c4a3a';
    ctx.fillRect(cx - 26, cy + 22, 52, 6);
    ctx.fillRect(cx - 16, cy + 28, 32, 4);
    ctx.fillStyle = '#8a6b52';
    ctx.fillRect(cx - 20, cy + 18, 7, 3);
    ctx.fillRect(cx + 10, cy + 24, 6, 2);

    const frame = Math.floor(this.animTime * 2.2) % 2;
    const hero = getHeroFrame('idle', frame, 1, false);
    ctx.drawImage(hero, cx - 10, Math.round(cy - 10 + bob));

    ctx.fillStyle = '#3f8a4c';
    ctx.fillRect(cx + 20, cy + 5, 1, 7);
    ctx.fillStyle = '#c92d4f';
    ctx.fillRect(cx + 18, cy + 2, 5, 4);
    ctx.fillStyle = '#ff8ba3';
    ctx.fillRect(cx + 19, cy + 1, 3, 1);
  }

  // --- Escena final cinematográfica ---
  drawEndingScene(ctx, w, h) {
    const pal = getPalette(1);
    this.background.draw(ctx, this.camera, pal, 1, w, h, { hideRosePlanet: true });
    this.particles.draw(ctx, this.camera);

    const e = this.ending;
    const cx = e ? e.cx : Math.round(w * 0.5);
    const cy = e ? e.groundY : Math.round(h * 0.72);
    const t = this.animTime;

    // Suelo / planeta B-612 más cercano
    this.drawB612Planet(ctx, cx, cy, t);

    // Rosa bajo cúpula (ligeramente más angosta y alta)
    this.drawRoseDome(ctx, cx + 36, cy - 6, t);

    // Principito
    const px = e ? Math.round(e.princeX) : cx - 52;
    const py = Math.round(cy - 20);
    let pose = 'idle';
    let frame = Math.floor(t * 2.2) % 2;
    let facing = 1;
    if (e) {
      if (e.phase === 'walk') { pose = 'walk'; frame = Math.floor(t * 8) % 4; }
      else if (e.phase === 'dialog') { pose = 'idle'; frame = Math.floor(t * 1.8) % 2; }
      else { pose = 'victory'; frame = Math.floor(t * 2.5) % 2; }
    }
    const hero = getHeroFrame(pose, frame, facing, false);
    ctx.drawImage(hero, px, py);

    // Zorro compañero (presente también en la escena final)
    const foxPose = (e && e.phase === 'walk') ? 'walk' : (e && e.phase === 'together' ? 'rest' : 'idle');
    const foxFrame = Math.floor(t * (foxPose === 'walk' ? 8 : 2.2)) % (foxPose === 'walk' ? 4 : 2);
    const foxX = px - 22;
    const foxY = Math.round(cy - 10);
    const foxImg = getFoxFrame(foxPose, foxFrame, 1);
    ctx.drawImage(foxImg, foxX, foxY);

    // Caja de diálogo
    if (e && e.phase === 'dialog') this.drawDialogBox(ctx, w, h, e);
    if (e && e.phase === 'together') {
      ctx.globalAlpha = 0.65 + 0.25 * Math.sin(t * 2);
      ctx.fillStyle = '#fff3c4';
      ctx.textAlign = 'center';
      ctx.font = `${Math.max(7, Math.floor(w * 0.018))}px "PressStart2P", monospace`;
      ctx.fillText('Juntos, bajo el mismo cielo.', Math.round(w / 2), Math.round(h * 0.2));
      ctx.globalAlpha = clamp((e.hold - 1.5) / 1, 0, 1) * (0.4 + 0.3 * Math.sin(t * 3));
      ctx.fillStyle = '#c9c7ef';
      ctx.font = `${Math.max(6, Math.floor(w * 0.013))}px "PressStart2P", monospace`;
      ctx.fillText('TOCA O PULSA PARA CONTINUAR', Math.round(w / 2), Math.round(h * 0.86));
      ctx.globalAlpha = 1;
    }
  }

  drawB612Planet(ctx, cx, cy, t) {
    // Halo cálido
    ctx.globalAlpha = 0.14 + 0.04 * Math.sin(t * 1.6);
    for (let r = 92; r > 24; r -= 10) {
      ctx.fillStyle = '#ffe0a8';
      ctx.beginPath();
      ctx.arc(cx, cy + 6, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Asteroide B-612 con forma circular y volumen planetario
    const topY = cy - 12;
    const rx = 132;
    const ry = 114;
    const planetCy = topY - 4 + ry;

    // Cuerpo casi esférico pixelado con sombreado volumétrico
    for (let dy = -ry; dy <= ry; dy += 2) {
      const normY = dy / ry;
      const halfW = Math.floor(rx * Math.sqrt(Math.max(0, 1 - normY * normY)));
      if (halfW <= 0) continue;
      const py = planetCy + dy;

      // Sombra base y terminador inferior-derecho
      ctx.fillStyle = normY > 0.62 ? '#4d372a' : normY > 0.3 ? '#624837' : normY > -0.1 ? '#7a5b45' : '#8a6b52';
      ctx.fillRect(cx - halfW, py, halfW * 2, 2);

      // Iluminación lateral izquierda-superior para dar volumen 3D
      if (normY < 0.55) {
        const lightRatio = Math.max(0, 0.88 - (normY + 1) * 0.32);
        const lightW = Math.floor(halfW * lightRatio);
        if (lightW > 4) {
          ctx.fillStyle = normY < -0.55 ? '#c49872' : normY < -0.15 ? '#ad8360' : '#946f52';
          ctx.fillRect(cx - halfW + 4, py, lightW, 2);
        }
      }

      // Franja de hierba curva siguiendo el casquete superior
      if (dy <= -ry + 14) {
        const grassW = Math.max(0, halfW - 3);
        ctx.fillStyle = dy <= -ry + 4 ? '#8fd07f' : dy <= -ry + 9 ? '#76ba70' : '#5a9b5c';
        ctx.fillRect(cx - grassW, py, grassW * 2, 2);
      }
    }

    // Pequeñas elevaciones y montículos en la superficie curva
    ctx.fillStyle = '#76ba70';
    ctx.fillRect(cx - 86, topY - 4, 24, 3);
    ctx.fillRect(cx + 54, topY - 3, 26, 3);
    ctx.fillStyle = '#8fd07f';
    ctx.fillRect(cx - 82, topY - 5, 14, 2);
    ctx.fillRect(cx + 58, topY - 4, 14, 2);

    // Cráteres distribuidos en la esfera con borde iluminado
    const craters = [
      { x: cx - 76, y: topY + 22, w: 22, h: 7 },
      { x: cx + 42, y: topY + 30, w: 24, h: 8 },
      { x: cx - 20, y: topY + 46, w: 20, h: 6 },
      { x: cx + 12, y: topY + 16, w: 14, h: 5 },
      { x: cx - 54, y: topY + 68, w: 26, h: 8 },
      { x: cx + 26, y: topY + 76, w: 20, h: 7 },
      { x: cx - 10, y: topY + 96, w: 18, h: 6 },
    ];
    for (const c of craters) {
      ctx.fillStyle = '#5a4233';
      ctx.fillRect(c.x, c.y, c.w, c.h);
      ctx.fillStyle = '#422f24';
      ctx.fillRect(c.x + 2, c.y + 1, c.w - 4, c.h - 2);
      ctx.fillStyle = '#b8926b';
      ctx.fillRect(c.x + 2, c.y + c.h, c.w - 4, 1);
    }

    // Pequeños volcanes (detalle B-612)
    ctx.fillStyle = '#8a6b52';
    ctx.fillRect(cx - 94, topY - 8, 12, 8);
    ctx.fillRect(cx - 91, topY - 12, 6, 4);
    ctx.fillStyle = '#ff8a5b';
    ctx.fillRect(cx - 89, topY - 14, 2, 2);

    ctx.fillStyle = '#8a6b52';
    ctx.fillRect(cx + 80, topY - 6, 12, 7);
    ctx.fillRect(cx + 83, topY - 10, 6, 4);
    ctx.fillStyle = '#b8926b';
    ctx.fillRect(cx + 84, topY - 10, 3, 1);

    // Rocas y detalles de relieve
    ctx.fillStyle = '#6e5644';
    ctx.fillRect(cx - 44, topY + 12, 8, 4);
    ctx.fillRect(cx + 26, topY + 14, 7, 4);
    ctx.fillRect(cx - 8, topY + 28, 6, 4);
    ctx.fillRect(cx - 96, topY + 46, 9, 5);
    ctx.fillRect(cx + 82, topY + 48, 8, 5);
    ctx.fillRect(cx - 32, topY + 84, 7, 4);
    ctx.fillStyle = '#a57c5a';
    ctx.fillRect(cx - 43, topY + 12, 4, 1);
    ctx.fillRect(cx + 27, topY + 14, 4, 1);
    ctx.fillRect(cx - 95, topY + 46, 5, 1);
  }

  drawRoseDome(ctx, domeX, domeY, t) {
    // Cúpula más pequeña y ajustada a la rosa
    for (let y = -42; y <= 0; y++) {
      for (let x = -14; x <= 14; x++) {
        const d = (x * x) / (11 * 11) + (y * y) / (42 * 42);
        if (d > 0.9 && d < 1.08 && y <= 0) {
          ctx.globalAlpha = 0.72;
          ctx.fillStyle = '#b8ecff';
          ctx.fillRect(domeX + x, domeY + y, 1, 1);
        }
      }
    }
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#e8fbff';
    ctx.fillRect(domeX - 6, domeY - 28, 1, 6);
    ctx.fillRect(domeX - 5, domeY - 33, 1, 4);
    ctx.fillRect(domeX + 7, domeY - 22, 1, 6);
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(184,236,255,0.55)';
    ctx.fillRect(domeX - 11, domeY, 22, 1);

    // Rosa roja de jardín en pixel art 8-bit detallado
    const pulse = Math.sin(t * 2.2) * 0.5 + 0.5;
    // Tallo orgánico con sombra y luz
    ctx.fillStyle = '#1f542d';
    ctx.fillRect(domeX, domeY - 22, 2, 8);
    ctx.fillRect(domeX - 1, domeY - 14, 2, 8);
    ctx.fillRect(domeX, domeY - 6, 2, 6);
    ctx.fillStyle = '#3d9150';
    ctx.fillRect(domeX + 1, domeY - 21, 1, 7);
    ctx.fillRect(domeX, domeY - 13, 1, 6);
    ctx.fillRect(domeX + 1, domeY - 6, 1, 5);

    // Sépalos verdes abiertos bajo la flor
    ctx.fillStyle = '#1f542d';
    ctx.fillRect(domeX - 4, domeY - 23, 9, 2);
    ctx.fillStyle = '#4ea85e';
    ctx.fillRect(domeX - 5, domeY - 24, 2, 1);
    ctx.fillRect(domeX + 4, domeY - 24, 2, 1);
    ctx.fillRect(domeX, domeY - 23, 1, 2);

    // Hojas detalladas con nervaduras visibles
    ctx.fillStyle = '#1f542d';
    ctx.fillRect(domeX - 8, domeY - 11, 7, 2);
    ctx.fillRect(domeX + 2, domeY - 15, 7, 2);
    ctx.fillStyle = '#348246';
    ctx.fillRect(domeX - 8, domeY - 12, 6, 2);
    ctx.fillRect(domeX - 9, domeY - 11, 2, 1);
    ctx.fillRect(domeX + 2, domeY - 16, 6, 2);
    ctx.fillRect(domeX + 7, domeY - 15, 2, 1);
    ctx.fillStyle = '#74d684';
    ctx.fillRect(domeX - 7, domeY - 12, 4, 1);
    ctx.fillRect(domeX + 3, domeY - 16, 4, 1);

    // Espinas
    ctx.fillStyle = '#7ad07a';
    ctx.fillRect(domeX - 2, domeY - 8, 1, 1);
    ctx.fillRect(domeX + 2, domeY - 13, 1, 1);

    // Flor de rosa florecida en perspectiva (pétalos abiertos, capas y centro)
    const rosePalette = {
      k: '#4a0412',
      d: '#820c26',
      m: '#be1b3e',
      r: '#e6375b',
      l: '#ff6e8e',
      p: '#ffa6ba',
      w: '#ffe3ea',
    };
    const roseRows = [
      '...lll....ll....lll..',
      '..lrrrk..lrrl..krrrl.',
      '.lrmmmrk.rmmr.krmmmrl',
      '.kmrrdkrlrmmrlrkdrrmk',
      'llmrdkrlrpwprlrlkdrml',
      'lrmdkrmrkpwpkrmrkdmrl',
      'kdmrkrmrkrrrkrmrkrmdk',
      '.kdmkdmrkkkkkrmdkmdk.',
      '..kkddmrrmmmrrmddkk..',
      '..lrmddmmrrrmmddmrl..',
      '.kdmrrmddmmmddmrrmdk.',
      '..kddmmrddddrmmmddk..',
      '...kkdddddddddddkk...',
      '.....kkkkdkdkkkkk....',
    ];
    const startX = domeX - 10;
    const startY = domeY - 37;
    for (let ry = 0; ry < roseRows.length; ry++) {
      const row = roseRows[ry];
      for (let rx = 0; rx < row.length; rx++) {
        const ch = row[rx];
        if (ch === '.') continue;
        ctx.fillStyle = rosePalette[ch];
        ctx.fillRect(startX + rx, startY + ry, 1, 1);
      }
    }

    // Brillo suave
    ctx.globalAlpha = 0.25 + pulse * 0.35;
    ctx.fillStyle = '#fff6c8';
    ctx.fillRect(domeX - 2, domeY - 36, 3, 2);
    ctx.globalAlpha = 1;
  }

  drawDialogBox(ctx, w, h, e) {
    const line = ENDING_DIALOG[e.dialogIndex];
    if (!line) return;
    const boxW = Math.min(w - 16, Math.floor(w * 0.88));
    const padX = Math.max(10, Math.min(16, Math.floor(w * 0.03)));
    const padTop = Math.max(8, Math.min(12, Math.floor(h * 0.035)));
    const padBottom = Math.max(12, Math.min(16, Math.floor(h * 0.045)));

    const speakerSize = Math.max(6, Math.min(10, Math.floor(w * 0.015)));
    const bodySize = Math.max(6, Math.min(9, Math.floor(w * 0.0135)));
    const speakerGap = Math.max(5, Math.round(speakerSize * 0.65));
    const lineHeight = Math.max(11, Math.round(bodySize * 1.65));
    const textMaxW = boxW - padX * 2;

    ctx.font = `${bodySize}px "PressStart2P", monospace`;
    const wrappedLines = this.wrapTextLines(ctx, line.text, textMaxW);
    const neededH = padTop + speakerSize + speakerGap + wrappedLines.length * lineHeight + padBottom;
    const boxH = Math.max(Math.floor(h * 0.22), Math.min(Math.floor(h * 0.48), neededH));
    const x = Math.round((w - boxW) / 2);
    const y = Math.round(h - boxH - 10);
    const speaker = line.who === 'rosa' ? 'LA ROSA' : 'EL PRINCIPITO';
    const accent = line.who === 'rosa' ? '#ff9eb6' : '#ffd76e';

    // Marco pixelado
    ctx.fillStyle = 'rgba(10, 12, 38, 0.94)';
    ctx.fillRect(x, y, boxW, boxH);
    ctx.strokeStyle = '#7d7fc0';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, boxW - 2, boxH - 2);
    ctx.strokeStyle = accent;
    ctx.strokeRect(x + 4, y + 4, boxW - 8, boxH - 8);
    // Esquinas pixel
    ctx.fillStyle = accent;
    for (const [cxp, cyp] of [[x+2,y+2],[x+boxW-5,y+2],[x+2,y+boxH-5],[x+boxW-5,y+boxH-5]]) ctx.fillRect(cxp, cyp, 3, 3);

    // Nombre
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = `${speakerSize}px "PressStart2P", monospace`;
    ctx.fillStyle = accent;
    ctx.fillText(speaker, x + padX, y + padTop);

    // Texto con aparición progresiva (sin saltos de línea al escribir)
    ctx.fillStyle = '#f6f1df';
    ctx.font = `${bodySize}px "PressStart2P", monospace`;
    let remaining = Math.floor(e.charShown);
    let yy = y + padTop + speakerSize + speakerGap;
    for (const wLine of wrappedLines) {
      if (remaining <= 0) break;
      const slice = wLine.slice(0, remaining);
      ctx.fillText(slice, x + padX, yy);
      remaining -= wLine.length + 1;
      yy += lineHeight;
    }

    // Indicador de continuación
    if (e.charShown >= line.text.length) {
      ctx.globalAlpha = 0.4 + 0.5 * Math.abs(Math.sin(this.animTime * 5));
      ctx.fillStyle = '#ffe9a8';
      ctx.fillRect(x + boxW - 18, y + boxH - 12, 4, 4);
      ctx.fillRect(x + boxW - 12, y + boxH - 12, 4, 4);
      ctx.globalAlpha = 1;
    }
  }

  wrapTextLines(ctx, text, maxWidth) {
    const words = text.split(' ');
    const lines = [];
    let line = '';
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }

  drawWrappedTextLeft(ctx, text, x, y, maxWidth, lineHeight) {
    const lines = this.wrapTextLines(ctx, text, maxWidth);
    let yy = y;
    for (const line of lines) {
      ctx.fillText(line, x, yy);
      yy += lineHeight;
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__PRINCIPITO_GAME__ = new Game();
});
