// Entrada unificada: teclado + controles táctiles multi-puntero
const KEY_MAP = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  Space: 'jump',
  KeyW: 'jump',
  ArrowUp: 'jump',
  KeyX: 'attack',
  KeyJ: 'attack',
  Escape: 'pause',
  KeyP: 'pause',
};

const SECRET_KEYS = new Set(['KeyB', 'Digit6', 'Digit1', 'Digit2', 'Numpad6', 'Numpad1', 'Numpad2']);

export class Input {
  constructor() {
    this.keys = { left: false, right: false, jump: false, attack: false };
    this.touch = { left: false, right: false, jump: false, attack: false };
    this.pointerButtons = new Map(); // pointerId -> action
    this.pressed = { jump: false, attack: false, pause: false };
    this.onPause = null;
    this.onAnyInteraction = null;
    this.onSecretChar = null;

    this._onKeyDown = (e) => {
      const action = KEY_MAP[e.code];
      if (!action) {
        // Secreto oculto: solo reporta teclas relevantes, sin efecto visible
        if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && SECRET_KEYS.has(e.code)) {
          const ch = e.code.startsWith('Digit') ? e.code.slice(5)
            : e.code.startsWith('Numpad') ? e.code.slice(6)
            : e.code === 'KeyB' ? 'B' : '';
          if (ch) this.onSecretChar?.(ch);
        }
        return;
      }
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      this.onAnyInteraction?.();
      if (action === 'pause') {
        if (!e.repeat) {
          this.pressed.pause = true;
          this.onPause?.();
        }
        return;
      }
      if (!this.keys[action] && !e.repeat) {
        if (action === 'jump') this.pressed.jump = true;
        if (action === 'attack') this.pressed.attack = true;
      }
      this.keys[action] = true;
    };

    this._onKeyUp = (e) => {
      const action = KEY_MAP[e.code];
      if (action && action !== 'pause') this.keys[action] = false;
    };

    this._onBlur = () => this.releaseAll();

    window.addEventListener('keydown', this._onKeyDown, { passive: false });
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.releaseAll();
    });
  }

  // Llamado por los botones táctiles (Pointer Events)
  pressPointer(pointerId, action) {
    this.onAnyInteraction?.();
    if (action === 'pause') {
      this.pressed.pause = true;
      this.onPause?.();
      return;
    }
    const previous = this.pointerButtons.get(pointerId);
    if (previous && previous !== action) this.releasePointer(pointerId);
    this.pointerButtons.set(pointerId, action);
    const wasActive = this.touch[action];
    this.touch[action] = true;
    if (!wasActive) {
      if (action === 'jump') this.pressed.jump = true;
      if (action === 'attack') this.pressed.attack = true;
    }
  }

  releasePointer(pointerId) {
    const action = this.pointerButtons.get(pointerId);
    if (!action) return;
    this.pointerButtons.delete(pointerId);
    // Solo desactivar si ningún otro puntero mantiene esa acción
    this.touch[action] = [...this.pointerButtons.values()].includes(action);
  }

  releaseAll() {
    this.keys = { left: false, right: false, jump: false, attack: false };
    this.touch = { left: false, right: false, jump: false, attack: false };
    this.pointerButtons.clear();
  }

  get left() { return this.keys.left || this.touch.left; }
  get right() { return this.keys.right || this.touch.right; }
  get jumpHeld() { return this.keys.jump || this.touch.jump; }
  get attackHeld() { return this.keys.attack || this.touch.attack; }
  get moveX() { return (this.right ? 1 : 0) - (this.left ? 1 : 0); }

  consumeJump() {
    const v = this.pressed.jump;
    this.pressed.jump = false;
    return v;
  }

  consumeAttack() {
    const v = this.pressed.attack;
    this.pressed.attack = false;
    return v;
  }

  consumePause() {
    const v = this.pressed.pause;
    this.pressed.pause = false;
    return v;
  }

  clearEdges() {
    this.pressed.jump = false;
    this.pressed.attack = false;
    this.pressed.pause = false;
  }
}
