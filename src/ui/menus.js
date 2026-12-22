import { LEVELS } from '../game/levels.js';

const STAR = '★';

export class Menus {
  constructor(root, sfx) {
    this.root = root;
    this.sfx = sfx;
    this.current = null;
  }

  hide() {
    this.root.innerHTML = '';
    this.current = null;
  }

  _panel(html, extraClass = '') {
    this.root.innerHTML = `<div class="overlay ${extraClass}"><div class="panel">${html}</div></div>`;
    this.sfx?.('select');
    return this.root.querySelector('.panel');
  }

  _btn(panel, selector, fn) {
    const el = panel.querySelector(selector);
    if (el) el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.sfx?.('select');
      fn();
    });
    return el;
  }

  mainMenu(save, actions) {
    this.hide();
    const cont = save.unlocked > 1 || save.data.lastLevel > 1;
    this.root.innerHTML = `
      <div class="overlay" id="main-menu">
        <div class="title-block">
          <h1 class="title-main">EL PRINCIPITO</h1>
          <p class="title-sub">Un viaje entre estrellas</p>
        </div>
        <div class="menu-buttons">
          <button class="pix-btn primary" id="m-play">✦ Jugar</button>
          <button class="pix-btn" id="m-continue" ${cont ? '' : 'disabled'}>Continuar · Nivel ${save.data.lastLevel}</button>
          <button class="pix-btn" id="m-levels">Seleccionar nivel</button>
          <button class="pix-btn" id="m-settings">Configuración</button>
          <button class="pix-btn" id="m-credits">Créditos</button>
        </div>
        <div class="menu-footer">★★★ ${save.totalStars} / ${LEVELS.length * 30} ESTRELLAS · MEJOR PUNTUACIÓN ${save.data.bestScore}</div>
      </div>`;
    const root = this.root;
    const click = (sel, fn) => root.querySelector(sel)?.addEventListener('pointerdown', (e) => {
      e.preventDefault(); this.sfx?.('select'); fn();
    });
    click('#m-play', () => actions.play(1));
    click('#m-continue', () => actions.play(save.data.lastLevel));
    click('#m-levels', () => this.levelSelect(save, actions));
    click('#m-settings', () => this.settings(save, actions));
    click('#m-credits', () => this.credits(actions));
  }

  levelSelect(save, actions) {
    const cards = LEVELS.map(l => {
      const locked = !save.isUnlocked(l.id);
      const s = save.getStars(l.id);
      const starStr = Array.from({ length: 5 }, (_, i) => i < Math.ceil(s / 6) ? STAR : '☆').join('');
      return `<button class="level-card" data-level="${l.id}" ${locked ? 'disabled' : ''}>
        <span class="num">${locked ? '🔒 ' : ''}NIVEL ${String(l.id).padStart(2, '0')}</span>
        <span class="lname">${l.name}</span>
        <span class="lstars">${starStr} ${s}</span>
      </button>`;
    }).join('');
    const panel = this._panel(`
      <h2>Seleccionar nivel</h2>
      <p class="hint">Diez mundos · diez criaturas · una rosa que proteger</p>
      <div class="level-grid">${cards}</div>
      <div class="btn-row"><button class="pix-btn small" id="back">← Volver</button></div>`);
    panel.querySelectorAll('.level-card:not(:disabled)').forEach(btn => {
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault(); this.sfx?.('select');
        actions.play(Number(btn.dataset.level));
      });
    });
    this._btn(panel, '#back', () => this.mainMenu(save, actions));
  }

  settings(save, actions) {
    const s = save.settings;
    const panel = this._panel(`
      <h2>Configuración</h2>
      <div class="setting-row"><span>♪ Música</span><input type="range" id="mv" min="0" max="1" step="0.05" value="${s.musicVolume}"></div>
      <div class="setting-row"><span>✦ Efectos</span><input type="range" id="sv" min="0" max="1" step="0.05" value="${s.sfxVolume}"></div>
      <div class="setting-row"><span>Música</span><button class="pix-btn toggle-btn" id="mm">${s.musicMuted ? 'SILENCIADA' : 'ACTIVA'}</button></div>
      <div class="setting-row"><span>Efectos</span><button class="pix-btn toggle-btn" id="sm">${s.sfxMuted ? 'SILENCIADOS' : 'ACTIVOS'}</button></div>
      <div class="setting-row"><span>Controles táctiles</span>
        <select id="tc">
          <option value="auto" ${s.touchControls === 'auto' ? 'selected' : ''}>Automático</option>
          <option value="always" ${s.touchControls === 'always' ? 'selected' : ''}>Siempre visibles</option>
          <option value="never" ${s.touchControls === 'never' ? 'selected' : ''}>Ocultos</option>
        </select>
      </div>
      <p class="hint">Teclado: A/D o ←/→ mover · Espacio/W/↑ saltar · X/J atacar · P/Esc pausa</p>
      <div class="btn-row">
        <button class="pix-btn small danger" id="reset">Borrar progreso</button>
        <button class="pix-btn small" id="back">← Volver</button>
      </div>`);
    panel.querySelector('#mv').addEventListener('input', (e) => actions.updateSettings({ musicVolume: Number(e.target.value) }));
    panel.querySelector('#sv').addEventListener('input', (e) => actions.updateSettings({ sfxVolume: Number(e.target.value) }));
    this._btn(panel, '#mm', () => {
      const muted = !save.settings.musicMuted;
      actions.updateSettings({ musicMuted: muted });
      panel.querySelector('#mm').textContent = muted ? 'SILENCIADA' : 'ACTIVA';
    });
    this._btn(panel, '#sm', () => {
      const muted = !save.settings.sfxMuted;
      actions.updateSettings({ sfxMuted: muted });
      panel.querySelector('#sm').textContent = muted ? 'SILENCIADOS' : 'ACTIVOS';
    });
    panel.querySelector('#tc').addEventListener('change', (e) => actions.updateSettings({ touchControls: e.target.value }));
    this._btn(panel, '#reset', () => {
      if (window.confirm('¿Borrar todo el progreso guardado?')) {
        save.reset();
        actions.updateSettings({});
        this.settings(save, actions);
      }
    });
    this._btn(panel, '#back', () => actions.backFromSettings());
  }

  credits(actions) {
    const panel = this._panel(`
      <h2>Créditos</h2>
      <p class="quote credits-quote">«De el amor de tu vida, para mi rosa»</p>
      <div class="btn-row"><button class="pix-btn small" id="back">← Volver</button></div>`);
    this._btn(panel, '#back', () => actions.backFromSettings());
  }

  pause(actions) {
    const panel = this._panel(`
      <h2>Pausa</h2>
      <p>El universo espera un instante…</p>
      <div class="btn-col">
        <button class="pix-btn primary" id="resume">Continuar</button>
        <button class="pix-btn" id="restart">Reiniciar nivel</button>
        <button class="pix-btn" id="settings">Configuración</button>
        <button class="pix-btn" id="main">Menú principal</button>
      </div>`);
    this._btn(panel, '#resume', actions.resume);
    this._btn(panel, '#restart', actions.restart);
    this._btn(panel, '#settings', actions.settings);
    this._btn(panel, '#main', actions.main);
  }

  death(level, actions) {
    const panel = this._panel(`
      <h2>Una estrella se apagó…</h2>
      <p>Pero el Principito siempre puede volver a intentarlo.</p>
      <p class="quote">«Nadie puede ser fuerte sin ser tierno.»</p>
      <div class="btn-col">
        <button class="pix-btn primary" id="retry">Reintentar desde el farol</button>
        <button class="pix-btn" id="main">Menú principal</button>
      </div>`);
    this._btn(panel, '#retry', actions.retry);
    this._btn(panel, '#main', actions.main);
  }

  levelComplete(world, actions) {
    const def = world.def;
    const stars = world.player.stars;
    const total = world.stars.length;
    const isLast = def.id === 10;
    const panel = this._panel(`
      <h2>✦ ${def.name} ✦</h2>
      <p><strong>${def.bossName}</strong> ha sido vencido.</p>
      <div class="stats-box"><span>${STAR} ${stars}/${total} estrellas</span><span>Puntos ${world.player.score}</span></div>
      <p class="quote">${def.quote}</p>
      ${isLast ? '<p>El último destello del universo aguarda…</p>' : `<p class="hint">Siguiente: ${LEVELS[def.id].name}</p>`}
      <div class="btn-col">
        <button class="pix-btn primary" id="next">${isLast ? 'Ver el final ✦' : 'Continuar el viaje →'}</button>
        <button class="pix-btn" id="main">Menú principal</button>
      </div>`);
    this._btn(panel, '#next', actions.next);
    this._btn(panel, '#main', actions.main);
  }

  ending(save, actions) {
    // La escena final se representa como secuencia cinematográfica en el canvas.
    // Este método queda disponible como respaldo, pero no se usa en el flujo final.
    const panel = this._panel(`
      <h2>Fin del viaje</h2>
      <div class="stats-box"><span>${STAR} ${save.totalStars} estrellas</span><span>Mejor ${save.data.bestScore} pts</span></div>
      <div class="btn-col">
        <button class="pix-btn primary" id="replay">Volver a jugar</button>
        <button class="pix-btn" id="main">Menú principal</button>
      </div>`);
    this._btn(panel, '#replay', actions.replay);
    this._btn(panel, '#main', actions.main);
  }
}
