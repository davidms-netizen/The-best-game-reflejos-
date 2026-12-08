import * as THREE from 'three';

export class Reflejo {
  constructor({ id, scene, mesh, eventBus, colliders, act, triggerZ }) {
    this.id = id;
    this.scene = scene;
    this.mesh = mesh;
    this.eventBus = eventBus;
    this.colliders = colliders;
    this.act = act;
    this.triggerZ = triggerZ;
    this.active = false;
    this.startPosition = mesh.position.clone();
    this.health = 100;
    this.discovered = false;
    this.gone = false;
    this.dissolving = false;
    this.dissolveTime = 0;
    this.damageMaterial = mesh.children[0].material;
    this.raycaster = new THREE.Raycaster();
    this.blockPoint = new THREE.Vector3();
  }

  update(delta, camera, focused, lightOn) {
    if (!this.active || this.gone) return Infinity;
    if (this.dissolving) {
      this.dissolveTime = Math.max(0, this.dissolveTime - delta);
      const remaining = this.dissolveTime / 1.5;
      this.mesh.scale.set(0.65 + remaining * 0.35, Math.max(0.02, remaining), 0.7 + remaining * 0.3);
      this.damageMaterial.opacity = remaining;
      if (this.dissolveTime === 0) {
        this.gone = true;
        this.scene.remove(this.mesh);
        this.eventBus.emit('reflejo:disuelto', this.id);
      }
      return this.cameraDistance(camera);
    }
    this.mesh.position.y = Math.sin(performance.now() * 0.0014) * 0.07;
    this.mesh.rotation.y = Math.sin(performance.now() * 0.0007) * 0.08;
    const distance = camera.position.distanceTo(this.mesh.position);
    if (!focused || !lightOn || distance > 29) return distance;

    this.raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
    const hits = this.raycaster.intersectObject(this.mesh, true);
    if (hits.length === 0 || this.isBlocked(hits[0].distance)) return distance;

    if (!this.discovered) {
      this.discovered = true;
      this.eventBus.emit('reflejo:descubierto');
    }
    this.health = Math.max(0, this.health - delta * 34);
    const remaining = this.health / 100;
    this.mesh.scale.set(0.65 + remaining * 0.35, Math.max(0.02, remaining), 0.7 + remaining * 0.3);
    this.damageMaterial.opacity = Math.max(0, remaining);
    if (this.health === 0) {
      this.dissolve();
    }
    return distance;
  }

  reset() {
    this.active = false;
    this.health = 100;
    this.discovered = false;
    this.gone = false;
    this.dissolving = false;
    this.dissolveTime = 0;
    this.mesh.scale.setScalar(1);
    this.mesh.position.copy(this.startPosition);
    this.damageMaterial.opacity = 1;
    this.mesh.visible = false;
    if (!this.mesh.parent) this.scene.add(this.mesh);
  }

  activate() {
    if (this.active && !this.gone) return;
    this.active = true;
    this.gone = false;
    this.dissolving = false;
    this.dissolveTime = 0;
    this.health = 100;
    this.discovered = false;
    this.mesh.visible = true;
    this.mesh.scale.setScalar(1);
    this.mesh.position.copy(this.startPosition);
    this.damageMaterial.opacity = 1;
    if (!this.mesh.parent) this.scene.add(this.mesh);
  }

  dissolve() {
    if (!this.active || this.gone || this.dissolving) return;
    this.dissolving = true;
    this.dissolveTime = 1.5;
  }

  cameraDistance(camera) {
    return camera.position.distanceTo(this.mesh.position);
  }

  isBlocked(hitDistance) {
    for (const collider of this.colliders) {
      const intersection = this.raycaster.ray.intersectBox(collider, this.blockPoint);
      if (intersection && this.raycaster.ray.origin.distanceTo(intersection) + 0.05 < hitDistance) return true;
    }
    return false;
  }
}
