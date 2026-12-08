export class Director {
  constructor(reflections, eventBus) {
    this.reflections = reflections;
    this.eventBus = eventBus;
    this.act = 0;
    this.lastDanger = 0;
    this.radioAttractionUntil = 0;
    this.safeZones = [];
    this.eventBus.on('acto:cambio', (act) => {
      this.act = act;
      this.eventBus.emit('director:acto', act);
    });
  }

  update(position, camera) {
    const safe = this.safeZones.some((zone) => zone.contains(position));
    if (this.radioAttractionUntil > performance.now()) {
      const reflection = this.reflections.find((entry) => (
        entry.act <= this.act && !entry.active && !entry.gone
      ));
      if (reflection) {
        reflection.activate();
        this.eventBus.emit('director:amenaza', { act: reflection.act, motivo: 'radio' });
        this.radioAttractionUntil = 0;
      }
    }
    for (const reflection of this.reflections) {
      if (!safe && !reflection.active && this.act >= reflection.act && position.z <= reflection.triggerZ) {
        reflection.activate();
        this.eventBus.emit('director:amenaza', { act: reflection.act });
      }
    }
    let danger = 0;
    if (safe) return 0;
    for (const reflection of this.reflections) {
      if (!reflection.active || reflection.gone) continue;
      const distance = camera.position.distanceTo(reflection.mesh.position);
      danger = Math.max(danger, Math.max(0, 1 - distance / 16));
    }
    if (Math.abs(danger - this.lastDanger) >= 0.08) {
      this.lastDanger = danger;
      this.eventBus.emit('director:peligro', danger);
    }
    return danger;
  }

  reset() {
    this.act = 0;
    this.lastDanger = 0;
    this.radioAttractionUntil = 0;
    for (const reflection of this.reflections) reflection.reset();
  }

  setSafeZones(zones) {
    this.safeZones = zones;
  }
}
