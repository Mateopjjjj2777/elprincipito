import { drawHeart } from '../art/heroSprites.js';

const HEART_SVG = `<svg viewBox="0 0 8 6" shape-rendering="crispEdges">
  <rect x="1" y="0" width="2" height="1" fill="currentColor"/>
  <rect x="5" y="0" width="2" height="1" fill="currentColor"/>
  <rect x="0" y="1" width="8" height="2" fill="currentColor"/>
  <rect x="1" y="3" width="6" height="1" fill="currentColor"/>
  <rect x="2" y="4" width="4" height="1" fill="currentColor"/>
  <rect x="3" y="5" width="2" height="1" fill="currentColor"/>
</svg>`;

export class HUD {
  constructor(root, onPause) {
    this.root = root;
    this.el = document.createElement('div');
    this.el.id = 'hud';
    this.el.innerHTML = `
      <div class="hud-top">
        <div class="hud-left">
          <div class="hearts" id="hud-hearts"></div>
          <div class="hud-stat" id="hud-stars">★ 0</div>
        </div>
        <div class="hud-level" id="hud-level"></div>
        <button class="pix-btn small" id="pause-btn" aria-label="Pausar">❚❚</button>
      </div>
      <div class="boss-bar-wrap" id="boss-bar-wrap">
        <div class="boss-name" id="boss-name"></div>
        <div class="boss-bar"><div class="boss-fill" id="boss-fill"></div></div>
        <div class="boss-hp-text" id="boss-hp"></div>
      </div>
      <div class="toast" id="hud-toast"></div>`;
    root.appendChild(this.el);
    this.hearts = this.el.querySelector('#hud-hearts');
    this.stars = this.el.querySelector('#hud-stars');
    this.levelLabel = this.el.querySelector('#hud-level');
    this.bossWrap = this.el.querySelector('#boss-bar-wrap');
    this.bossName = this.el.querySelector('#boss-name');
    this.bossFill = this.el.querySelector('#boss-fill');
    this.bossHp = this.el.querySelector('#boss-hp');
    this.toast = this.el.querySelector('#hud-toast');
    this.toastTimer = 0;
    this.el.querySelector('#pause-btn').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      onPause?.();
    });
    this.lastHearts = -1;
  }

  show(visible) {
    this.el.style.display = visible ? 'block' : 'none';
  }

  say(text, duration = 3.8) {
    this.toast.textContent = text;
    this.toast.classList.add('visible');
    this.toastTimer = duration;
  }

  update(world, dt) {
    if (!world) return;
    const p = world.player;
    if (p.hearts !== this.lastHearts) {
      this.lastHearts = p.hearts;
      this.hearts.innerHTML = Array.from({ length: 5 }, (_, i) =>
        `<span style="color:${i < p.hearts ? '#ee5f73' : '#4a3b5c'}">${HEART_SVG}</span>`).join('');
    }
    const total = world.stars.length;
    this.stars.textContent = `★ ${p.stars}/${total}  ·  ${p.score}`;
    this.levelLabel.textContent = `NIVEL ${world.def.id}/10 · ${world.def.short}`;

    const boss = world.boss;
    if (boss && boss.active && !boss.defeated) {
      this.bossWrap.classList.add('visible');
      this.bossName.textContent = boss.name;
      this.bossFill.style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`;
      this.bossHp.textContent = boss.phase > 0 ? `FASE ${boss.phase + 1}/3` : '';
    } else {
      this.bossWrap.classList.remove('visible');
    }

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toast.classList.remove('visible');
    }
  }
}

export { drawHeart };
