import { FLAGS } from '../data/secrets.js';

export class Flags {
  constructor(eventBus, values = {}) {
    this.eventBus = eventBus;
    this.values = {};
    this.load(values);
  }

  load(values) {
    this.values = {};
    for (const [id, value] of Object.entries(values)) {
      if (FLAGS[id]?.includes(value)) this.values[id] = value;
    }
  }

  choose(id, value) {
    if (!FLAGS[id]?.includes(value)) throw new Error(`Decisión desconocida: ${id}=${value}`);
    this.values[id] = value;
    this.eventBus.emit('flag:cambio', { id, value });
  }

  get(id) {
    return this.values[id] ?? null;
  }

  reset() {
    this.values = {};
  }
}
