import * as THREE from 'three';

export class WaterLevel {
  constructor(zones, eventBus) {
    this.zones = zones;
    this.eventBus = eventBus;
    this.act = 1;
    this.WATER_LEVEL = 0;
    this.currentZone = null;
    this.eventBus.on('acto:cambio', (act) => this.setAct(act));
  }

  setAct(act) {
    if (act !== 1 && act !== 2 && act !== 3) throw new Error(`Acto de agua desconocido: ${act}`);
    this.act = act;
    for (const zone of this.zones) zone.targetLevel = zone.levels[act];
    this.eventBus.emit('agua:subida', { acto: act });
  }

  reset() {
    this.act = 1;
    this.WATER_LEVEL = 0;
    this.currentZone = null;
    for (const zone of this.zones) {
      zone.level = zone.baseLevel;
      zone.targetLevel = zone.baseLevel;
      for (const mesh of zone.meshes) mesh.position.y = zone.baseLevel;
    }
  }

  update(delta, position) {
    for (const zone of this.zones) {
      zone.level += (zone.targetLevel - zone.level) * (1 - Math.exp(-0.45 * delta));
      for (const mesh of zone.meshes) mesh.position.y = zone.level;
    }
    const zone = this.zones.find((entry) => (
      position.x >= entry.bounds.minX
      && position.x <= entry.bounds.maxX
      && position.z >= entry.bounds.minZ
      && position.z <= entry.bounds.maxZ
    ));
    this.currentZone = zone ?? null;
    this.WATER_LEVEL = zone?.level ?? 0;
    return this.sample(position);
  }

  sample(position) {
    const zone = this.zones.find((entry) => (
      position.x >= entry.bounds.minX
      && position.x <= entry.bounds.maxX
      && position.z >= entry.bounds.minZ
      && position.z <= entry.bounds.maxZ
    ));
    if (!zone) return { zone: 'seca', level: 0, depth: 0, current: new THREE.Vector3() };
    return {
      zone: zone.id,
      level: zone.level,
      depth: Math.max(0, zone.level),
      current: zone.current,
    };
  }
}
