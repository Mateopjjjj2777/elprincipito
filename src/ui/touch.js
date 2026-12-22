// Controles táctiles siempre anclados abajo, con múltiples punteros simultáneos
const ICONS = {
  left: '<svg viewBox="0 0 16 16"><rect x="11" y="3" width="3" height="10" fill="currentColor"/><rect x="8" y="4" width="3" height="8" fill="currentColor"/><rect x="5" y="5" width="3" height="6" fill="currentColor"/><rect x="2" y="7" width="3" height="2" fill="currentColor"/></svg>',
  right: '<svg viewBox="0 0 16 16"><rect x="2" y="3" width="3" height="10" fill="currentColor"/><rect x="5" y="4" width="3" height="8" fill="currentColor"/><rect x="8" y="5" width="3" height="6" fill="currentColor"/><rect x="11" y="7" width="3" height="2" fill="currentColor"/></svg>',
  jump: '<svg viewBox="0 0 16 16"><rect x="7" y="2" width="2" height="2" fill="currentColor"/><rect x="6" y="4" width="4" height="2" fill="currentColor"/><rect x="5" y="6" width="6" height="2" fill="currentColor"/><rect x="2" y="8" width="12" height="2" fill="currentColor"/><rect x="5" y="11" width="6" height="2" fill="currentColor"/></svg>',
  attack: '<svg viewBox="0 0 16 16"><rect x="7" y="1" width="2" height="14" fill="currentColor"/><rect x="1" y="7" width="14" height="2" fill="currentColor"/><rect x="4" y="4" width="8" height="8" fill="currentColor"/><rect x="6" y="6" width="4" height="4" fill="#fff8df"/></svg>',
};

export class TouchControls {
  constructor(root, input, settings) {
    this.root = root;
    this.input = input;
    this.settings = settings;
    this.visible = false;
    this.activePointers = new Map(); // pointerId -> action
    this.root.innerHTML = `
      <div id="touch-controls" class="hidden">
        <div class="touch-cluster">
          <button class="touch-btn" data-action="left" aria-label="Mover izquierda">${ICONS.left}</button>
          <button class="touch-btn" data-action="right" aria-label="Mover derecha">${ICONS.right}</button>
        </div>
        <div class="touch-cluster">
          <button class="touch-btn attack" data-action="attack" aria-label="Lanzar estrella">${ICONS.attack}</button>
          <button class="touch-btn jump" data-action="jump" aria-label="Saltar">${ICONS.jump}</button>
        </div>
      </div>`;
    this.container = this.root.querySelector('#touch-controls');
    this.buttons = new Map();
    for (const btn of this.container.querySelectorAll('.touch-btn')) {
      const action = btn.dataset.action;
      this.buttons.set(action, btn);
      btn.addEventListener('pointerdown', (e) => this._down(e, btn, action));
      btn.addEventListener('pointerup', (e) => this._up(e, btn, action));
      btn.addEventListener('pointercancel', (e) => this._up(e, btn, action));
      btn.addEventListener('lostpointercapture', (e) => this._up(e, btn, action));
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    // Evitar gestos de zoom / scroll sobre la zona táctil
    for (const ev of ['touchstart', 'touchmove']) {
      this.container.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
    }
  }

  _isTouchDevice() {
    return (typeof window !== 'undefined') &&
      (window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window || navigator.maxTouchPoints > 0);
  }

  syncVisibility(playing) {
    const mode = this.settings.touchControls;
    this.visible = playing && (mode === 'always' || (mode === 'auto' && this._isTouchDevice()));
    this.container.classList.toggle('hidden', !this.visible);
    if (!this.visible) this.releaseAll();
  }

  _down(e, btn, action) {
    e.preventDefault();
    try { btn.setPointerCapture(e.pointerId); } catch { /* ignorar */ }
    this.activePointers.set(e.pointerId, action);
    this.input.pressPointer(e.pointerId, action);
    this._updateButtonState(action);
  }

  _up(e, btn, action) {
    e.preventDefault();
    this.activePointers.delete(e.pointerId);
    this.input.releasePointer(e.pointerId);
    this._updateButtonState(action);
  }

  _updateButtonState(action) {
    const btn = this.buttons.get(action);
    if (!btn) return;
    const held = [...this.activePointers.values()].includes(action) || this.input.touch[action];
    btn.classList.toggle('pressed', held);
  }

  releaseAll() {
    for (const [id] of this.activePointers) this.input.releasePointer(id);
    this.activePointers.clear();
    for (const btn of this.buttons.values()) btn.classList.remove('pressed');
  }
}
