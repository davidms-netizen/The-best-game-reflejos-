const STORAGE_KEY = 'los-reflejos-partida-v1';
const ARRAY_FIELDS = ['notes', 'chips', 'keys', 'eggs', 'exploredAreas', 'solvedPuzzles', 'openedGrates', 'extras', 'finalControls'];

export function createInitialProgress(settings = {}) {
  return {
    version: 1,
    checkpoint: { x: 0, z: 0, yaw: 0, pitch: 0 },
    questId: null,
    act: 1,
    batteryCharge: 100,
    gateOpenHeight: 0,
    finalGateOpenHeight: 0,
    finalControls: [],
    finalPanelActivated: false,
    finalEncounter: false,
    finalStage: 0,
    generatorRoomUnlocked: false,
    generatorOverloaded: false,
    notes: [],
    chips: [],
    keys: [],
    eggs: [],
    exploredAreas: ['campamento'],
    solvedPuzzles: [],
    puzzleProgress: {},
    openedGrates: [],
    flags: {},
    extras: [],
    statistics: { elapsedSeconds: 0, dissolvedReflectionIds: [] },
    flashlightColor: 'default',
    settings: { ...settings },
  };
}

export class SaveSystem {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.lastError = null;
    this.progress = this.read();
  }

  get hasSave() {
    return this.progress !== null;
  }

  read() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return null;
      const parsed = JSON.parse(saved);
      if (!parsed || parsed.version !== 1 || typeof parsed.checkpoint !== 'object') {
        throw new Error('El archivo de guardado tiene un formato incompatible.');
      }
      const progress = createInitialProgress(parsed.settings);
      for (const field of ARRAY_FIELDS) {
        if (Array.isArray(parsed[field])) progress[field] = [...new Set(parsed[field].filter((value) => typeof value === 'string'))];
      }
      progress.checkpoint = {
        x: this.finite(parsed.checkpoint.x, 0),
        z: this.finite(parsed.checkpoint.z, 0),
        yaw: this.finite(parsed.checkpoint.yaw, 0),
        pitch: this.finite(parsed.checkpoint.pitch, 0),
      };
      progress.questId = typeof parsed.questId === 'string' ? parsed.questId : null;
      progress.act = [1, 2, 3].includes(parsed.act) ? parsed.act : 1;
      progress.batteryCharge = Math.max(0, Math.min(100, this.finite(parsed.batteryCharge, 100)));
      progress.gateOpenHeight = Math.max(0, Math.min(4.6, this.finite(parsed.gateOpenHeight, 0)));
      progress.finalGateOpenHeight = Math.max(0, Math.min(6, this.finite(parsed.finalGateOpenHeight, 0)));
      progress.finalPanelActivated = parsed.finalPanelActivated === true;
      progress.finalEncounter = parsed.finalEncounter === true;
      progress.finalStage = Math.max(0, Math.min(4, Math.floor(this.finite(parsed.finalStage, 0))));
      progress.generatorRoomUnlocked = parsed.generatorRoomUnlocked === true;
      progress.generatorOverloaded = parsed.generatorOverloaded === true;
      progress.statistics = {
        elapsedSeconds: Math.max(0, this.finite(parsed.statistics?.elapsedSeconds, 0)),
        dissolvedReflectionIds: Array.isArray(parsed.statistics?.dissolvedReflectionIds)
          ? [...new Set(parsed.statistics.dissolvedReflectionIds.filter((value) => typeof value === 'string'))]
          : [],
      };
      progress.puzzleProgress = parsed.puzzleProgress && typeof parsed.puzzleProgress === 'object'
        ? { ...parsed.puzzleProgress }
        : {};
      progress.flags = parsed.flags && typeof parsed.flags === 'object' ? { ...parsed.flags } : {};
      if (['default', 'cyan', 'amber', 'rose'].includes(parsed.flashlightColor)) {
        progress.flashlightColor = parsed.flashlightColor;
      }
      return progress;
    } catch (error) {
      this.reportError('No se pudo leer la partida guardada.', error);
      return null;
    }
  }

  finite(value, fallback) {
    return Number.isFinite(value) ? value : fallback;
  }

  save(progress, settings = progress.settings) {
    const snapshot = JSON.parse(JSON.stringify(progress));
    snapshot.settings = { ...settings };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
      this.progress = snapshot;
      this.lastError = null;
      return true;
    } catch (error) {
      this.reportError('No se pudo guardar la partida en este navegador.', error);
      return false;
    }
  }

  clear() {
    try {
      localStorage.removeItem(STORAGE_KEY);
      this.progress = null;
      this.lastError = null;
    } catch (error) {
      this.reportError('No se pudo borrar la partida guardada.', error);
    }
  }

  reportError(message, error) {
    this.lastError = message;
    console.error(message, error);
    this.eventBus.emit('save:error', message);
  }
}
