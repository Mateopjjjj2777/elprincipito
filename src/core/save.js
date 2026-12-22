const KEY = 'principito_save_v1';

const DEFAULT = {
  unlocked: 1,          // nivel máximo desbloqueado (1..10)
  completed: [],        // ids de niveles completados
  stars: {},            // { [nivel]: mejores estrellas }
  bestScore: 0,
  lastLevel: 1,
  settings: {
    musicVolume: 0.55,
    sfxVolume: 0.7,
    musicMuted: false,
    sfxMuted: false,
    touchControls: 'auto', // 'auto' | 'always' | 'never'
  },
};

function safeParse(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export class SaveData {
  constructor() {
    this.data = this.load();
  }

  load() {
    try {
      const raw = globalThis.localStorage?.getItem(KEY);
      if (!raw) return structuredClone(DEFAULT);
      const parsed = safeParse(raw);
      if (!parsed || typeof parsed !== 'object') return structuredClone(DEFAULT);
      return {
        ...structuredClone(DEFAULT),
        ...parsed,
        settings: { ...DEFAULT.settings, ...(parsed.settings || {}) },
        stars: { ...(parsed.stars || {}) },
        completed: Array.isArray(parsed.completed) ? parsed.completed : [],
      };
    } catch {
      return structuredClone(DEFAULT);
    }
  }

  persist() {
    try {
      globalThis.localStorage?.setItem(KEY, JSON.stringify(this.data));
    } catch {
      // Modo privado o almacenamiento deshabilitado: el juego sigue funcionando
    }
  }

  get settings() {
    return this.data.settings;
  }

  updateSettings(patch) {
    Object.assign(this.data.settings, patch);
    this.persist();
  }

  get unlocked() {
    return Math.max(1, Math.min(10, this.data.unlocked | 0));
  }

  isUnlocked(levelId) {
    return levelId >= 1 && levelId <= this.unlocked;
  }

  setLastLevel(id) {
    this.data.lastLevel = Math.max(1, Math.min(10, id | 0));
    this.persist();
  }

  completeLevel(id, stars, score) {
    if (!this.data.completed.includes(id)) this.data.completed.push(id);
    this.data.stars[id] = Math.max(this.data.stars[id] || 0, stars | 0);
    this.data.unlocked = Math.max(this.unlocked, Math.min(10, id + 1));
    this.data.bestScore = Math.max(this.data.bestScore, score | 0);
    this.data.lastLevel = Math.min(10, id + 1);
    this.persist();
  }

  get totalStars() {
    return Object.values(this.data.stars).reduce((a, b) => a + (b | 0), 0);
  }

  getStars(id) {
    return this.data.stars[id] || 0;
  }

  reset() {
    this.data = structuredClone(DEFAULT);
    this.persist();
  }
}
