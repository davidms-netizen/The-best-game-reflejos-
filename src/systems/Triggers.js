import * as THREE from 'three';

export class Triggers {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.entries = new Map();
  }

  addSphere({ id, position, radius, eventName, once = true }) {
    this.add({
      id,
      eventName,
      once,
      contains: (point) => point.distanceToSquared(position) <= radius * radius,
    });
  }

  addBox({ id, min, max, eventName, once = true }) {
    const bounds = new THREE.Box3(min.clone(), max.clone());
    this.add({
      id,
      eventName,
      once,
      contains: (point) => bounds.containsPoint(point),
    });
  }

  add(trigger) {
    if (!trigger.id || !trigger.eventName || typeof trigger.contains !== 'function') {
      throw new Error('Un trigger necesita id, eventName y una forma de detección.');
    }
    if (this.entries.has(trigger.id)) throw new Error(`El trigger "${trigger.id}" ya está registrado.`);
    this.entries.set(trigger.id, { ...trigger, active: true });
  }

  remove(id) {
    return this.entries.delete(id);
  }

  deactivate(id) {
    const trigger = this.entries.get(id);
    if (!trigger) return false;
    trigger.active = false;
    return true;
  }

  reset() {
    for (const trigger of this.entries.values()) trigger.active = true;
  }

  update(position) {
    for (const trigger of this.entries.values()) {
      if (!trigger.active || !trigger.contains(position)) continue;
      this.eventBus.emit(trigger.eventName, { id: trigger.id, position: position.clone() });
      if (trigger.once) trigger.active = false;
    }
  }
}
